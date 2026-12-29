'use server'

import crypto from 'node:crypto'
import { createClient, getAuthUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dbQuery } from '@/lib/neon/pool'
import { hashInviteToken, validatePasswordStrength } from '@/lib/neon/auth'

const LOGIN_MAX_ATTEMPTS = 5
const LOGIN_WINDOW_MINUTES = 15
const LOGIN_LOCK_MINUTES = 15

function isDevTrace(): boolean {
  return process.env.NODE_ENV !== 'production'
}

async function checkAndConsumeLoginAttempt(rateKey: string): Promise<string | null> {
  try {
    const res = await dbQuery<{
      attempts: number
      window_start: string
      locked_until: string | null
    }>(
      'SELECT attempts, window_start, locked_until FROM public.auth_rate_limits WHERE key = $1 LIMIT 1',
      [rateKey]
    )
    const row = res.rows[0]
    if (!row) return null
    if (row.locked_until && new Date(row.locked_until).getTime() > Date.now()) {
      const mins = Math.max(1, Math.ceil((new Date(row.locked_until).getTime() - Date.now()) / 60000))
      return `Too many failed login attempts. Please try again in ${mins} minute(s).`
    }
    return null
  } catch {
    return null
  }
}

async function recordFailedLogin(rateKey: string): Promise<void> {
  try {
    const res = await dbQuery<{ attempts: number; window_start: string }>(
      `INSERT INTO public.auth_rate_limits (key, attempts, window_start, locked_until)
       VALUES ($1, 1, now(), NULL)
       ON CONFLICT (key) DO UPDATE SET
         attempts = CASE
           WHEN auth_rate_limits.window_start < now() - ($2 || ' minutes')::interval THEN 1
           ELSE auth_rate_limits.attempts + 1
         END,
         window_start = CASE
           WHEN auth_rate_limits.window_start < now() - ($2 || ' minutes')::interval THEN now()
           ELSE auth_rate_limits.window_start
         END
       RETURNING attempts, window_start`,
      [rateKey, String(LOGIN_WINDOW_MINUTES)]
    )
    const attempts = Number(res.rows[0]?.attempts ?? 0)
    if (attempts >= LOGIN_MAX_ATTEMPTS) {
      await dbQuery(
        `UPDATE public.auth_rate_limits
         SET locked_until = now() + ($2 || ' minutes')::interval
         WHERE key = $1`,
        [rateKey, String(LOGIN_LOCK_MINUTES)]
      )
    }
  } catch {
    // Non-fatal if rate limit table is temporarily unreachable
  }
}

async function clearFailedLogins(rateKey: string): Promise<void> {
  try {
    await dbQuery('DELETE FROM public.auth_rate_limits WHERE key = $1', [rateKey])
  } catch {
    // Non-fatal
  }
}

async function consumeStaffInvitation(
  rawToken: string | null | undefined,
  expectedRole: 'tg' | 'hod' | 'guard',
  email: string
): Promise<{ id: string; department: string | null } | { error: string }> {
  const token = (rawToken || '').trim()
  if (!token) {
    return {
      error: `A valid single-use ${expectedRole.toUpperCase()} invitation token is required to register.`,
    }
  }

  const tokenHash = hashInviteToken(token)
  const res = await dbQuery<{ id: string; department: string | null; email: string | null }>(
    `UPDATE public.staff_invitations
     SET used_at = now()
     WHERE token_hash = $1
       AND role = $2
       AND used_at IS NULL
       AND expires_at > now()
       AND (email IS NULL OR LOWER(email) = LOWER($3))
     RETURNING id, department, email`,
    [tokenHash, expectedRole, email]
  )

  const invite = res.rows[0]
  if (!invite) {
    return {
      error: 'Invalid, expired, or already-used invitation token for this role.',
    }
  }

  return { id: invite.id, department: invite.department }
}

async function finalizeStaffInvitation(inviteId: string, userId: string): Promise<void> {
  try {
    await dbQuery('UPDATE public.staff_invitations SET used_by = $1 WHERE id = $2', [userId, inviteId])
  } catch {
    // Non-fatal
  }
}

async function releaseStaffInvitation(inviteId: string): Promise<void> {
  try {
    await dbQuery(
      'UPDATE public.staff_invitations SET used_at = NULL, used_by = NULL WHERE id = $1',
      [inviteId]
    )
  } catch {
    // Non-fatal
  }
}

export async function createStaffInvitation(formData: FormData) {
  const role = String(formData.get('role') || '').trim().toLowerCase() as 'tg' | 'hod' | 'guard'
  const department = (formData.get('department') as string)?.trim() || null
  const email = (formData.get('email') as string)?.trim().toLowerCase() || null
  const expiresHoursRaw = Number(formData.get('expiresHours') || 48)
  const expiresHours = Number.isFinite(expiresHoursRaw) ? Math.min(Math.max(1, expiresHoursRaw), 168) : 48

  if (!['tg', 'hod', 'guard'].includes(role)) {
    return { error: 'Invalid staff role.' }
  }

  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()
  if (authError || !authData.user) {
    return { error: 'Unauthorized: Administrator sign-in required.' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .single()

  if (!profile || profile.role !== 'hod') {
    return { error: 'Unauthorized: Only HOD administrators can generate staff invitations.' }
  }

  // Creating new HOD invitations additionally requires ADMIN_INVITE_SECRET if configured
  if (role === 'hod' && process.env.ADMIN_INVITE_SECRET) {
    const supplied = String(formData.get('adminSecret') || '')
    const a = Buffer.from(supplied, 'utf8')
    const b = Buffer.from(process.env.ADMIN_INVITE_SECRET, 'utf8')
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { error: 'Unauthorized: Invalid administrator secret for HOD invitation.' }
    }
  }

  const { data: hodRow } = await supabase
    .from('hods')
    .select('department')
    .eq('user_id', authData.user.id)
    .single()

  const scopedDept = role === 'guard' ? department : (hodRow?.department || department)
  const rawToken = crypto.randomBytes(24).toString('base64url')
  const tokenHash = hashInviteToken(rawToken)

  await dbQuery(
    `INSERT INTO public.staff_invitations (token_hash, role, department, email, created_by, expires_at)
     VALUES ($1, $2, $3, $4, $5, now() + ($6 || ' hours')::interval)`,
    [tokenHash, role, scopedDept, email, authData.user.id, String(expiresHours)]
  )

  return { success: true, token: rawToken, role, department: scopedDept, expiresHours }
}

export async function login(formData: FormData, expectedRole?: 'student' | 'tg' | 'hod' | 'guard') {
  const emailInput = formData.get('email') as string
  const password = formData.get('password') as string

  if (!emailInput || !password) {
    return { error: 'Email and password are required' }
  }

  const email = emailInput.trim().toLowerCase()
  const rateKey = `login:${email}`
  const lockedMessage = await checkAndConsumeLoginAttempt(rateKey)
  if (lockedMessage) {
    return { error: lockedMessage }
  }

  if (isDevTrace()) {
    console.log('[AUTH_TRACE] login attempt')
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    await recordFailedLogin(rateKey)
    return { error: error.message }
  }

  if (!data.session) {
    await recordFailedLogin(rateKey)
    return { error: 'Authentication failed. No session created.' }
  }

  await clearFailedLogins(rateKey)

  // Check role
  if (expectedRole) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single()

    if (profile && profile.role !== expectedRole) {
      await supabase.auth.signOut()
      return { roleMismatch: true, actualRole: profile.role }
    }
  }

  return { success: true }
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
}

export async function resetPassword(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const emailInput = formData.get('email') as string

  if (!emailInput || !emailInput.includes('@')) {
    return { error: 'Please enter a valid email address.' }
  }

  return {
    error:
      'Self-service email password reset is not enabled on this deployment. Please ask your Teacher Guardian or HOD administrator to reset your password.',
  }
}

export async function studentSignUp(formData: FormData) {
  const emailInput = formData.get('email') as string
  const password = formData.get('password') as string
  const fullName = formData.get('name') as string
  const phone = formData.get('phone') as string
  const studentId = formData.get('studentId') as string
  const rollNo = formData.get('roll') as string
  const department = formData.get('department') as string
  const year = formData.get('year') as string
  const division = formData.get('division') as string
  const tgId = formData.get('tgId') as string

  if (!emailInput || !password || !fullName || !studentId || !rollNo || !department || !year || !division || !tgId) {
    return { error: 'Missing required fields, including Teacher Guardian selection' }
  }

  const passwordErr = validatePasswordStrength(password)
  if (passwordErr) return { error: passwordErr }

  const email = emailInput.trim().toLowerCase()
  const supabase = await createClient()

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName.trim(), role: 'student' } },
  })

  if (authError) {
    return { error: authError.message }
  }

  if (!authData.user) {
    return { error: 'Failed to create student account.' }
  }

  const adminClient = createAdminClient()

  const { error: profileError } = await adminClient.from('profiles').insert({
    id: authData.user.id,
    role: 'student',
    full_name: fullName.trim(),
    email: email,
    phone: phone || null,
  })

  if (profileError) {
    await adminClient.auth.admin.deleteUser(authData.user.id)
    return { error: 'Failed to create student profile. Please try again or contact support.' }
  }

  const { data: studentData, error: studentError } = await adminClient.from('students').insert({
    user_id: authData.user.id,
    student_id: studentId.trim(),
    roll_no: rollNo.trim(),
    department: department.trim(),
    year: year.trim(),
    division: division.trim(),
    tg_id: tgId
  }).select().single()

  if (studentError) {
    await adminClient.auth.admin.deleteUser(authData.user.id)
    if (studentError.code === '23505') {
      return { error: 'A student with this Student ID already exists.' }
    }
    return { error: 'Failed to complete student registration. Please contact support.' }
  }

  // Create Notifications
  try {
    const { data: tgRecord } = await adminClient.from('tgs').select('user_id').eq('id', tgId).single();
    if (tgRecord && studentData) {
      await adminClient.from('notifications').insert({
        user_id: tgRecord.user_id,
        student_id: studentData.id,
        type: 'new_student_request',
        title: 'New Student Request',
        message: `${fullName.trim()} has requested to join your students.`
      });
    }

    if (studentData) {
      await adminClient.from('notifications').insert({
        user_id: authData.user.id,
        student_id: studentData.id,
        type: 'account_under_review',
        title: 'Account Under Review',
        message: 'Your account has been submitted to your Teacher Guardian for approval.'
      });
    }
  } catch {
    // Non-fatal if notifications fail
  }

  // Sign out newly created user so they are forced to log in manually and face UNDER_REVIEW check
  await supabase.auth.signOut();

  return { success: true }
}

export async function tgSignUp(formData: FormData) {
  const emailInput = formData.get('email') as string
  const password = formData.get('password') as string
  const fullName = formData.get('name') as string
  const teacherId = formData.get('teacherId') as string
  const department = formData.get('department') as string
  const inviteToken = formData.get('inviteToken') as string

  if (!emailInput || !password || !fullName || !teacherId || !department) {
    return { error: 'Missing required fields' }
  }

  const passwordErr = validatePasswordStrength(password)
  if (passwordErr) return { error: passwordErr }

  const email = emailInput.trim().toLowerCase()
  const invite = await consumeStaffInvitation(inviteToken, 'tg', email)
  if ('error' in invite) return { error: invite.error }

  const finalDept = invite.department || department.trim()
  const supabase = await createClient()

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName.trim(), role: 'tg' } },
  })

  if (authError || !authData.user) {
    await releaseStaffInvitation(invite.id)
    return { error: authError?.message || 'Failed to create TG account.' }
  }

  const adminClient = createAdminClient()
  const { error: profileError } = await adminClient.from('profiles').insert({
    id: authData.user.id,
    role: 'tg',
    full_name: fullName.trim(),
    email: email,
    phone: null,
  })

  if (profileError) {
    await adminClient.auth.admin.deleteUser(authData.user.id)
    await releaseStaffInvitation(invite.id)
    return { error: 'Failed to create TG profile. Please contact support.' }
  }

  const { error: tgError } = await adminClient.from('tgs').insert({
    user_id: authData.user.id,
    teacher_id: teacherId.trim(),
    department: finalDept
  })

  if (tgError) {
    await adminClient.auth.admin.deleteUser(authData.user.id)
    await releaseStaffInvitation(invite.id)
    if (tgError.code === '23505') {
      return { error: 'A Teacher with this Teacher ID already exists.' }
    }
    return { error: 'Failed to complete TG registration. Please contact support.' }
  }

  await finalizeStaffInvitation(invite.id, authData.user.id)
  await supabase.auth.signOut()

  return { success: true }
}

export async function fetchAvailableTGs() {
  try {
    // Public signup helper: returns ONLY minimal non-PII fields (no email/phone)
    const res = await dbQuery<{ tg_id: string; full_name: string; department: string }>(
      `SELECT t.id AS tg_id, p.full_name, t.department
       FROM public.tgs t
       INNER JOIN public.profiles p ON p.id = t.user_id
       ORDER BY p.full_name ASC`
    )
    return { data: res.rows }
  } catch (error) {
    console.error('Error fetching available TGs:', error)
    return { error: 'Failed to load Teacher Guardians' }
  }
}

export async function hodSignUp(formData: FormData) {
  const fullName = formData.get('fullName') as string
  const hodId = formData.get('hodId') as string
  const department = formData.get('department') as string
  const emailInput = formData.get('email') as string
  const password = formData.get('password') as string
  const phone = (formData.get('phone') as string) || null
  const inviteToken = formData.get('inviteToken') as string

  if (!fullName || !hodId || !department || !emailInput || !password) {
    return { error: 'All fields are required' }
  }

  const passwordErr = validatePasswordStrength(password)
  if (passwordErr) return { error: passwordErr }

  const email = emailInput.trim().toLowerCase()
  const invite = await consumeStaffInvitation(inviteToken, 'hod', email)
  if ('error' in invite) return { error: invite.error }

  const finalDept = invite.department || department.trim()
  const supabase = await createClient()

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName.trim(), role: 'hod' } },
  })

  if (authError || !authData.user) {
    await releaseStaffInvitation(invite.id)
    return { error: authError?.message || 'Failed to create HOD account.' }
  }

  const adminClient = createAdminClient()
  const { error: profileError } = await adminClient.from('profiles').insert({
    id: authData.user.id,
    role: 'hod',
    full_name: fullName.trim(),
    email,
    phone,
  })
  if (profileError) {
    await adminClient.auth.admin.deleteUser(authData.user.id)
    await releaseStaffInvitation(invite.id)
    return { error: 'Failed to create HOD profile.' }
  }

  const { error: hodError } = await adminClient.from('hods').insert({
    user_id: authData.user.id,
    hod_id: hodId.trim(),
    department: finalDept,
    created_at: new Date().toISOString(),
  })
  if (hodError) {
    await adminClient.auth.admin.deleteUser(authData.user.id)
    await releaseStaffInvitation(invite.id)
    return { error: 'Failed to complete HOD registration.' }
  }

  await finalizeStaffInvitation(invite.id, authData.user.id)
  await supabase.auth.signOut()
  return { success: true }
}

export async function guardSignUp(formData: FormData) {
  const fullName = formData.get('fullName') as string
  const guardId = formData.get('guardId') as string
  const gateName = (formData.get('gateName') as string) || 'Main Campus Gate'
  const shift = (formData.get('shift') as string) || 'Day Shift (07:00 - 19:00)'
  const emailInput = formData.get('email') as string
  const password = formData.get('password') as string
  const phone = (formData.get('phone') as string) || null
  const inviteToken = formData.get('inviteToken') as string

  if (!fullName || !guardId || !emailInput || !password) {
    return { error: 'All fields are required' }
  }

  const passwordErr = validatePasswordStrength(password)
  if (passwordErr) return { error: passwordErr }

  const email = emailInput.trim().toLowerCase()
  const invite = await consumeStaffInvitation(inviteToken, 'guard', email)
  if ('error' in invite) return { error: invite.error }

  const supabase = await createClient()

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName.trim(), role: 'guard' } },
  })

  if (authError || !authData.user) {
    await releaseStaffInvitation(invite.id)
    return { error: authError?.message || 'Failed to create Guard account.' }
  }

  const adminClient = createAdminClient()
  const { error: profileError } = await adminClient.from('profiles').insert({
    id: authData.user.id,
    role: 'guard',
    full_name: fullName.trim(),
    email,
    phone,
  })
  if (profileError) {
    await adminClient.auth.admin.deleteUser(authData.user.id)
    await releaseStaffInvitation(invite.id)
    return { error: 'Failed to create Guard profile.' }
  }

  const { error: guardError } = await adminClient.from('guards').insert({
    user_id: authData.user.id,
    guard_id: guardId.trim(),
    gate_name: gateName.trim(),
    shift: shift.trim(),
    created_at: new Date().toISOString(),
  })
  if (guardError) {
    await adminClient.auth.admin.deleteUser(authData.user.id)
    await releaseStaffInvitation(invite.id)
    return { error: 'Failed to complete Guard registration.' }
  }

  await finalizeStaffInvitation(invite.id, authData.user.id)
  await supabase.auth.signOut()
  return { success: true }
}
