'use server'

import { createClient, getAuthUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dbQuery } from '@/lib/neon/pool'
import { revalidatePath } from 'next/cache'

const REJECTED_QUOTA_STATUSES = new Set(['declined', 'TG_REJECTED', 'HOD_REJECTED'])

function formatLocalYmd(year: number, monthIndex: number, day: number) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

async function computeStudentPassQuota(
  supabase: Awaited<ReturnType<typeof createClient>>,
  studentId: string,
  tgId: string
) {
  const [{ data: tgLimits }, { data: existingPasses }] = await Promise.all([
    supabase
      .from('tgs')
      .select('monthly_pass_limit, semester_pass_limit')
      .eq('id', tgId)
      .single(),
    supabase
      .from('gate_passes')
      .select('id, status, pass_date, created_at')
      .eq('student_id', studentId),
  ])

  const monthlyLimit =
    typeof tgLimits?.monthly_pass_limit === 'number' ? tgLimits.monthly_pass_limit : 5
  const semesterLimit =
    typeof tgLimits?.semester_pass_limit === 'number' ? tgLimits.semester_pass_limit : 20

  const now = new Date()
  const monthStart = formatLocalYmd(now.getFullYear(), now.getMonth(), 1)
  const nextMonthStart = formatLocalYmd(
    now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear(),
    (now.getMonth() + 1) % 12,
    1
  )

  const semesterStartMonth = now.getMonth() < 6 ? 0 : 6
  const semesterStart = formatLocalYmd(now.getFullYear(), semesterStartMonth, 1)
  const nextSemesterStart = formatLocalYmd(
    semesterStartMonth === 6 ? now.getFullYear() + 1 : now.getFullYear(),
    semesterStartMonth === 6 ? 0 : 6,
    1
  )

  const activePasses = ((existingPasses || []) as Array<{
    status: string
    pass_date?: string
    created_at?: string
  }>).filter((p) => !REJECTED_QUOTA_STATUSES.has(p.status))

  const monthlyUsed = activePasses.filter((p) => {
    const d = (p.pass_date || (p.created_at || '').slice(0, 10)).slice(0, 10)
    return d >= monthStart && d < nextMonthStart
  }).length

  const semesterUsed = activePasses.filter((p) => {
    const d = (p.pass_date || (p.created_at || '').slice(0, 10)).slice(0, 10)
    return d >= semesterStart && d < nextSemesterStart
  }).length

  return {
    monthlyUsed,
    monthlyLimit,
    semesterUsed,
    semesterLimit,
  }
}

export async function getMyPassQuota() {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()
  if (authError || !authData.user) {
    return { error: 'Unauthorized' as const }
  }

  const { data: studentData } = await supabase
    .from('students')
    .select('id, tg_id')
    .eq('user_id', authData.user.id)
    .single()

  if (!studentData?.tg_id) {
    return { error: 'No TG assigned' as const }
  }

  const quota = await computeStudentPassQuota(supabase, studentData.id, studentData.tg_id)
  return { success: true as const, data: quota }
}

export async function createGatePass(formData: FormData) {
  const reason = formData.get('reason') as string
  const destination = formData.get('destination') as string
  const passDate = formData.get('pass_date') as string
  const leavingTime = formData.get('leaving_time') as string
  const returnDate = formData.get('return_date') as string
  const expectedReturnTime = formData.get('expected_return_time') as string
  const additionalInfo = formData.get('additional_info') as string

  // 1. Validate required fields
  if (!reason || !reason.trim() || !destination || !destination.trim() || !passDate || !leavingTime || !returnDate || !expectedReturnTime) {
    return { error: 'Please fill in all required fields.' }
  }

  // 2. Validate time logic server-side
  if (returnDate < passDate) {
    return { error: 'Return date cannot be before the leaving date.' }
  }
  
  if (returnDate === passDate && expectedReturnTime <= leavingTime) {
    return { error: 'Expected return time must be later than leaving time on the same day.' }
  }

  // Basic regex validation to prevent malformed injections crashing the DB
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/
  if (!timeRegex.test(leavingTime) || !timeRegex.test(expectedReturnTime)) {
    return { error: 'Invalid time format.' }
  }
  
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/
  if (!dateRegex.test(passDate)) {
    return { error: 'Invalid date format.' }
  }

  // 3. Authenticate User
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()

  if (authError || !authData.user) {
    return { error: 'You must be logged in to create a gate pass.' }
  }

  // 4. Verify user is a Student
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .single()

  if (profileError || !profileData || profileData.role !== 'student') {
    return { error: 'Only students can create gate passes.' }
  }

  // 5. Look up authoritative student_id and tg_id from public.students
  const { data: studentData, error: studentError } = await supabase
    .from('students')
    .select('id, tg_id')
    .eq('user_id', authData.user.id)
    .single()

  if (studentError || !studentData) {
    return { error: 'Student profile not found. Please contact administration.' }
  }

  // 6. Check if TG is assigned
  if (!studentData.tg_id) {
    return { error: 'No Teacher Guardian is assigned to your account yet. Please contact your college administration.' }
  }

  // 6b. Enforce TG's per-month and per-semester student pass limits
  const { monthlyUsed, monthlyLimit, semesterUsed, semesterLimit } =
    await computeStudentPassQuota(supabase, studentData.id, studentData.tg_id)

  if (monthlyLimit > 0 && monthlyUsed >= monthlyLimit) {
    return {
      error: `Monthly gate pass limit reached (${monthlyUsed}/${monthlyLimit} used this month). Contact your Teacher Guardian.`,
    }
  }

  if (semesterLimit > 0 && semesterUsed >= semesterLimit) {
    return {
      error: `Semester gate pass limit reached (${semesterUsed}/${semesterLimit} used this semester). Contact your Teacher Guardian.`,
    }
  }

  // 7. Insert the gate pass securely using authenticated client (auth.uid() is respected)
  const { error: insertError } = await supabase.from('gate_passes').insert({
    student_id: studentData.id,
    tg_id: studentData.tg_id,
    reason: reason.trim(),
    destination: destination.trim(),
    pass_date: passDate,
    leaving_time: leavingTime,
    return_date: returnDate,
    expected_return_time: expectedReturnTime,
    additional_info: additionalInfo ? additionalInfo.trim() : null,
    status: process.env.NEXT_PUBLIC_USE_LOCAL_DB === 'true' ? 'PENDING_TG' : 'pending'
    // tg_remark is omitted, preserving NULL as required
  })

  if (insertError) {
    console.error('[CreateGatePass] Failed:', {
      message: insertError?.message,
      code: insertError?.code,
      details: insertError?.details,
      hint: insertError?.hint,
      payload: { student_id: studentData.id, reason, passDate, leavingTime, returnDate, expectedReturnTime },
    })
    return { error: 'An unexpected error occurred while submitting your request. Please try again.' }
  }

  // Phase 6B: Trigger Web Push for the TG post-transaction
  try {
    const { sendPushNotificationToUser } = await import('@/lib/push/send-push')
    const { data: actualTg } = await supabase.from('tgs').select('user_id').eq('id', studentData.tg_id).single()
    if (actualTg?.user_id) {
      await sendPushNotificationToUser(actualTg.user_id, {
        title: 'New Gate Pass Request',
        body: 'A student has submitted a new gate pass request.',
        url: '/tg/notifications'
      })
    }
  } catch (err) {
    console.error('Failed to send push notification:', err)
  }

  revalidatePath('/tg/dashboard')
  revalidatePath('/tg/pending')
  revalidatePath('/tg/requests')
  revalidatePath('/student/dashboard')
  revalidatePath('/student/passes')

  return { success: true }
}

export async function getStudentGatePasses() {
  const { data: authData, error: authError } = await getAuthUser()

  if (authError || !authData.user) {
    return { error: 'Unauthorized' }
  }

  try {
    // 1 single SQL JOIN round-trip instead of 3
    const [roleRes, passRes] = await Promise.all([
      dbQuery<{ role: string; stu_id: string | null }>(
        `SELECT p.role, s.id AS stu_id
         FROM public.profiles p
         LEFT JOIN public.students s ON s.user_id = p.id
         WHERE p.id = $1 LIMIT 1`,
        [authData.user.id]
      ),
      dbQuery<Record<string, unknown>>(
        `SELECT gp.id, gp.reason, gp.destination, gp.pass_date, gp.return_date,
                gp.leaving_time, gp.expected_return_time, gp.additional_info,
                gp.status, gp.tg_remark, gp.created_at
         FROM public.gate_passes gp
         INNER JOIN public.students s ON s.id = gp.student_id
         WHERE s.user_id = $1
         ORDER BY gp.created_at DESC`,
        [authData.user.id]
      ),
    ])

    const row = roleRes.rows[0]
    if (!row || row.role !== 'student') {
      return { error: 'Unauthorized: Only students can view their passes.' }
    }
    if (!row.stu_id) {
      return { error: 'Student profile not found.' }
    }

    const passes = passRes.rows.map((p) => ({
      ...p,
      pass_date: String(p.pass_date ?? '').slice(0, 10),
      return_date: String(p.return_date ?? '').slice(0, 10),
    }))
    return { success: true, data: passes }
  } catch (err) {
    console.error('Failed to fetch gate passes:', err)
    return { error: 'An unexpected error occurred while fetching your history.' }
  }
}

export async function getTgPendingRequests() {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()

  if (authError || !authData.user) {
    return { error: 'Unauthorized' }
  }

  const [{ data: profileData, error: profileError }, { data: tgData, error: tgError }] =
    await Promise.all([
      supabase.from('profiles').select('role').eq('id', authData.user.id).single(),
      supabase.from('tgs').select('id').eq('user_id', authData.user.id).single(),
    ])

  if (profileError || !profileData || profileData.role !== 'tg') {
    return { error: 'Unauthorized: Only Teacher Guardians can view assigned requests.' }
  }

  if (tgError || !tgData) {
    return { error: 'Teacher Guardian profile not found.' }
  }

  // Fetch pending gate passes securely restricted to this TG
  const { data: passes, error: passesError } = await supabase
    .from('gate_passes')
    .select(`
      id,
      reason,
      destination,
      pass_date,
      return_date,
      leaving_time,
      expected_return_time,
      additional_info,
      status,
      created_at,
      student_id,
      students (
        id,
        student_id,
        roll_no,
        department,
        year,
        division,
        profiles (
          full_name,
          phone
        )
      )
    `)
    .eq('tg_id', tgData.id)
    .in('status', ['pending', 'PENDING_TG'])
    .order('created_at', { ascending: false })

  if (passesError) {
    console.error('Failed to fetch pending requests:', passesError)
    return { error: 'An unexpected error occurred while fetching pending requests.' }
  }

  return { success: true, data: passes }
}

export async function getTgDashboardStats() {
  const { data: authData, error: authError } = await getAuthUser()

  if (authError || !authData.user) {
    return { error: 'Unauthorized' }
  }

  // Single-RTT parallel fetch: TG + profile AND joined gate_passes + students + student_profiles
  const [tgRes, passRes] = await Promise.all([
    dbQuery<{
      id: string
      teacher_id: string | null
      department: string | null
      full_name: string | null
      email: string | null
    }>(
      `SELECT t.id, t.teacher_id, t.department, p.full_name, p.email
       FROM public.tgs t
       LEFT JOIN public.profiles p ON p.id = t.user_id
       WHERE t.user_id = $1 LIMIT 1`,
      [authData.user.id]
    ),
    dbQuery<Record<string, unknown>>(
      `SELECT gp.id, gp.reason, gp.destination, gp.pass_date, gp.return_date,
              gp.leaving_time, gp.expected_return_time, gp.status, gp.created_at,
              s.student_id AS stu_code, s.roll_no AS stu_roll, s.department AS stu_dept,
              sp.full_name AS stu_name
       FROM public.gate_passes gp
       INNER JOIN public.tgs t ON t.id = gp.tg_id
       LEFT JOIN public.students s ON s.id = gp.student_id
       LEFT JOIN public.profiles sp ON sp.id = s.user_id
       WHERE t.user_id = $1
       ORDER BY gp.created_at DESC`,
      [authData.user.id]
    ),
  ])

  const tgData = tgRes.rows[0]
  if (!tgData) {
    return { error: 'Teacher Guardian profile not found.' }
  }

  const todayIso = new Date().toISOString().slice(0, 10)
  const list = passRes.rows.map((r) => ({
    id: String(r.id),
    reason: String(r.reason ?? ''),
    destination: String(r.destination ?? ''),
    pass_date: String(r.pass_date ?? '').slice(0, 10),
    return_date: String(r.return_date ?? '').slice(0, 10),
    leaving_time: String(r.leaving_time ?? ''),
    expected_return_time: String(r.expected_return_time ?? ''),
    status: String(r.status ?? ''),
    created_at: String(r.created_at ?? ''),
    students: {
      student_id: String(r.stu_code ?? ''),
      roll_no: String(r.stu_roll ?? ''),
      department: String(r.stu_dept ?? ''),
      profiles: { full_name: String(r.stu_name ?? '') },
    },
  }))

  const pendingStatuses = new Set(['pending', 'PENDING_TG'])
  const approvedStatuses = new Set([
    'approved',
    'TG_APPROVED',
    'PENDING_HOD',
    'HOD_APPROVED',
    'QR_GENERATED',
    'ENTRY_APPROVED',
    'OUTSIDE_CAMPUS',
    'RETURN_APPROVED',
    'COMPLETED',
  ])
  const rejectedStatuses = new Set(['declined', 'TG_REJECTED', 'HOD_REJECTED'])

  const pendingList = list.filter((p) => pendingStatuses.has(p.status))
  const approvedList = list.filter((p) => approvedStatuses.has(p.status))
  const declinedList = list.filter((p) => rejectedStatuses.has(p.status))
  const todayList = list.filter(
    (p) => p.pass_date === todayIso || (p.created_at || '').startsWith(todayIso)
  )

  return {
    success: true,
    data: {
      tg: {
        fullName: tgData.full_name || 'Teacher Guardian',
        firstName: (tgData.full_name || 'TG').split(' ')[0],
        email: tgData.email || authData.user.email || '',
        teacherId: tgData.teacher_id || 'TG-01',
        department: tgData.department || 'Department',
      },
      pending_count: pendingList.length,
      approved_count: approvedList.length,
      approved_this_month: approvedList.length,
      declined_count: declinedList.length,
      declined_this_month: declinedList.length,
      today_count: todayList.length,
      total_requests: list.length,
      recent_pending: pendingList.slice(0, 5),
      recent_all: list.slice(0, 8),
      all_passes: list,
    },
  }
}

export async function getTgAllRequests() {
  const { data: authData, error: authError } = await getAuthUser()

  if (authError || !authData.user) {
    return { error: 'Unauthorized' }
  }

  try {
    const [tgRes, passRes] = await Promise.all([
      dbQuery<{ id: string }>('SELECT id FROM public.tgs WHERE user_id = $1 LIMIT 1', [authData.user.id]),
      dbQuery<Record<string, unknown>>(
        `SELECT gp.id, gp.reason, gp.destination, gp.pass_date, gp.return_date,
                gp.leaving_time, gp.expected_return_time, gp.additional_info,
                gp.status, gp.created_at, gp.student_id,
                s.id AS stu_id, s.student_id AS stu_code, s.roll_no AS stu_roll,
                s.department AS stu_dept, s.year AS stu_year, s.division AS stu_div,
                sp.full_name AS stu_name, sp.phone AS stu_phone
         FROM public.gate_passes gp
         INNER JOIN public.tgs t ON t.id = gp.tg_id
         LEFT JOIN public.students s ON s.id = gp.student_id
         LEFT JOIN public.profiles sp ON sp.id = s.user_id
         WHERE t.user_id = $1
         ORDER BY gp.created_at DESC`,
        [authData.user.id]
      ),
    ])

    if (!tgRes.rows[0]) {
      return { error: 'Teacher Guardian profile not found.' }
    }

    const passes = passRes.rows.map((r) => ({
      id: String(r.id),
      reason: String(r.reason ?? ''),
      destination: String(r.destination ?? ''),
      pass_date: String(r.pass_date ?? '').slice(0, 10),
      return_date: String(r.return_date ?? '').slice(0, 10),
      leaving_time: String(r.leaving_time ?? ''),
      expected_return_time: String(r.expected_return_time ?? ''),
      additional_info: r.additional_info ? String(r.additional_info) : null,
      status: String(r.status ?? ''),
      created_at: String(r.created_at ?? ''),
      student_id: String(r.student_id ?? ''),
      students: r.stu_id
        ? {
            id: String(r.stu_id),
            student_id: String(r.stu_code ?? ''),
            roll_no: String(r.stu_roll ?? ''),
            department: String(r.stu_dept ?? ''),
            year: String(r.stu_year ?? ''),
            division: String(r.stu_div ?? ''),
            profiles: { full_name: String(r.stu_name ?? ''), phone: r.stu_phone ? String(r.stu_phone) : null },
          }
        : null,
    }))

    return { success: true, data: passes }
  } catch (err) {
    console.error('Failed to fetch all requests:', err)
    return { error: 'An unexpected error occurred while fetching requests.' }
  }
}

export async function getTgGatePassDetail(id: string) {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()

  if (authError || !authData.user) {
    return { error: 'Unauthorized' }
  }

  const [{ data: profileData, error: profileError }, { data: tgData, error: tgError }] =
    await Promise.all([
      supabase.from('profiles').select('role').eq('id', authData.user.id).single(),
      supabase.from('tgs').select('id').eq('user_id', authData.user.id).single(),
    ])

  if (profileError || !profileData || profileData.role !== 'tg') {
    return { error: 'Unauthorized: Only Teacher Guardians can view this.' }
  }

  if (tgError || !tgData) {
    return { error: 'Teacher Guardian profile not found.' }
  }

  const { data: pass, error: passError } = await supabase
    .from('gate_passes')
    .select(`
      id,
      reason,
      destination,
      pass_date,
      return_date,
      leaving_time,
      expected_return_time,
      additional_info,
      status,
      tg_remark,
      created_at,
      student_id,
      students (
        id,
        student_id,
        roll_no,
        department,
        year,
        division,
        profiles (
          full_name,
          phone
        )
      )
    `)
    .eq('id', id)
    .eq('tg_id', tgData.id) // explicitly enforce ownership at application level alongside RLS
    .single()

  if (passError || !pass) {
    // Return a generic error to avoid exposing DB internals for non-existent or unassigned passes
    return { error: 'Gate pass request not found or you are not authorized to view it.' }
  }

  return { success: true, data: pass }
}

export async function reviewGatePass(passId: string, status: 'approved' | 'declined', remark?: string) {
  if (!passId || (status !== 'approved' && status !== 'declined')) {
    return { error: 'Invalid review parameters.' }
  }

  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()

  if (authError || !authData.user) {
    return { error: 'Unauthorized' }
  }

  const [{ data: profileData, error: profileError }, { data: tgData, error: tgError }] =
    await Promise.all([
      supabase.from('profiles').select('role').eq('id', authData.user.id).single(),
      supabase.from('tgs').select('id').eq('user_id', authData.user.id).single(),
    ])

  if (profileError || !profileData || profileData.role !== 'tg') {
    return { error: 'Unauthorized: Only Teacher Guardians can review requests.' }
  }

  if (tgError || !tgData) {
    return { error: 'Teacher Guardian profile not found.' }
  }

  const sanitizedRemark = remark && remark.trim().length > 0 ? remark.trim() : null
  const nextStatus = status === 'approved' ? 'PENDING_HOD' : 'TG_REJECTED'

  // Atomic Update: Enforces that exactly this TG owns it AND it is still pending TG review.
  const { data: updateData, error: updateError } = await supabase
    .from('gate_passes')
    .update({ 
      status: nextStatus,
      tg_remark: sanitizedRemark,
      tg_reviewed_at: new Date().toISOString(),
    })
    .eq('id', passId)
    .eq('tg_id', tgData.id)
    .in('status', ['pending', 'PENDING_TG'])
    .select('id')

  if (updateError) {
    console.error('Failed to review gate pass:', updateError)
    return { error: 'An unexpected error occurred while saving your review.' }
  }

  // If the query succeeds but updates 0 rows, the array will be empty.
  if (!updateData || updateData.length === 0) {
    return { error: 'This gate pass has already been reviewed or is not assigned to you.' }
  }

  // INSERT NOTIFICATION (Server-side)
  const { data: passData, error: passError } = await supabase.from('gate_passes').select('student_id').eq('id', passId).single()
  
  if (passError || !passData?.student_id) {
    console.error('Failed to find student for gate pass:', passError)
    return { error: 'An unexpected error occurred while retrieving student information for the notification.' }
  }
  
  const { data: actualStudent, error: studentUserError } = await supabase.from('students').select('user_id').eq('id', passData.student_id).single()
  
  if (studentUserError || !actualStudent?.user_id) {
    console.error('Failed to find user ID for student:', studentUserError)
    return { error: 'An unexpected error occurred while locating the student user account.' }
  }

  const notificationTitle = status === 'approved' ? 'TG Approved — Forwarded to HOD' : 'Gate Pass Rejected by TG'
  let notificationMessage = status === 'approved' 
    ? 'Your Teacher Guardian approved your gate pass and forwarded it to the HOD for final QR authorization.' 
    : 'Your gate pass request was declined by your Teacher Guardian.'
    
  if (sanitizedRemark) {
    notificationMessage += ` Remark: ${sanitizedRemark}`
  }

  // The database trigger 'protect_gate_pass_update' automatically inserts the notification
  // into the 'notifications' table. We only need to trigger the web push here.
  // Phase 6B: Trigger Web Push for the Student post-transaction
  try {
    const { sendPushNotificationToUser } = await import('@/lib/push/send-push')
    await sendPushNotificationToUser(actualStudent.user_id, {
      title: notificationTitle,
      body: notificationMessage,
      url: '/student/notifications'
    })
  } catch (err) {
    console.error('Failed to send push notification:', err)
  }

  revalidatePath('/tg/dashboard')
  revalidatePath('/tg/pending')
  revalidatePath('/tg/requests')
  revalidatePath(`/tg/requests/${passId}`)
  revalidatePath('/hod/dashboard')
  revalidatePath('/hod/pending')
  revalidatePath('/student/dashboard')
  revalidatePath('/student/passes')

  return { success: true }
}

export async function getStudentGatePassDetail(id: string) {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()

  if (authError || !authData.user) {
    return { error: 'Unauthorized' }
  }

  const [profileRes, studentRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', authData.user.id).single(),
    supabase.from('students').select('id').eq('user_id', authData.user.id).single(),
  ])

  if (profileRes.error || !profileRes.data || profileRes.data.role !== 'student') {
    return { error: 'Unauthorized: Only students can view their passes.' }
  }

  if (studentRes.error || !studentRes.data) {
    return { error: 'Student profile not found.' }
  }

  const studentData = studentRes.data

  const { data: pass, error: passError } = await supabase
    .from('gate_passes')
    .select(`
      id,
      reason,
      destination,
      pass_date,
      return_date,
      leaving_time,
      expected_return_time,
      additional_info,
      status,
      tg_remark,
      hod_remark,
      tg_reviewed_at,
      hod_reviewed_at,
      qr_token,
      created_at,
      student_id,
      tgs (
        profiles (
          full_name
        )
      ),
      hods (
        profiles (
          full_name
        )
      )
    `)
    .eq('id', id)
    .eq('student_id', studentData.id) // Enforce ownership
    .single()

  if (passError || !pass) {
    return { error: 'Gate pass request not found.' }
  }

  return { success: true, data: pass }
}
