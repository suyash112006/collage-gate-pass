'use server'

import crypto from 'node:crypto'
import { createClient, getAuthUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { validatePasswordStrength } from '@/lib/neon/auth'
import { revalidatePath } from 'next/cache'

export async function addStudentByStaff(formData: FormData) {
  const fullName = (formData.get('fullName') as string)?.trim()
  const studentId = (formData.get('studentId') as string)?.trim()
  const rollNo = (formData.get('rollNo') as string)?.trim()
  const department = (formData.get('department') as string)?.trim()
  const year = (formData.get('year') as string)?.trim() || '1'
  const division = (formData.get('division') as string)?.trim() || 'A'
  const phone = (formData.get('phone') as string)?.trim() || null
  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const suppliedPassword = (formData.get('password') as string)?.trim()
  const password = suppliedPassword || crypto.randomBytes(12).toString('base64url')

  if (suppliedPassword) {
    const pwdErr = validatePasswordStrength(suppliedPassword)
    if (pwdErr) return { error: pwdErr }
  }

  if (!fullName || !studentId || !rollNo || !department || !email || !email.includes('@')) {
    return { error: 'Please fill in all required student fields with a valid email.' }
  }

  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()
  if (authError || !authData.user) {
    return { error: 'Unauthorized' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .single()

  if (!profile || (profile.role !== 'tg' && profile.role !== 'hod')) {
    return { error: 'Only Teacher Guardians or HODs can add students.' }
  }

  // Determine TG assignment: current TG if caller is TG, otherwise first TG in DB
  let assignedTgId: string | null = null
  if (profile.role === 'tg') {
    const { data: tgRow } = await supabase
      .from('tgs')
      .select('id')
      .eq('user_id', authData.user.id)
      .single()
    assignedTgId = tgRow?.id || null
  } else {
    const { data: anyTg } = await supabase.from('tgs').select('id').limit(1).single()
    assignedTgId = anyTg?.id || null
  }

  const adminClient = createAdminClient()

  // Create auth user via admin client so current TG/HOD session is NOT replaced
  const { data: createdAuth, error: createUserErr } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role: 'student' },
  })

  if (createUserErr || !createdAuth?.user) {
    return { error: createUserErr?.message || 'Failed to create student user account.' }
  }

  const newUserId = createdAuth.user.id

  const { error: profErr } = await adminClient.from('profiles').insert({
    id: newUserId,
    role: 'student',
    full_name: fullName,
    email,
    phone,
  })

  if (profErr) {
    return { error: 'Failed to create student profile.' }
  }

  const { data: insertedStudent, error: stuErr } = await adminClient
    .from('students')
    .insert({
      user_id: newUserId,
      tg_id: assignedTgId,
      student_id: studentId,
      roll_no: rollNo,
      department,
      year,
      division,
      status: 'APPROVED',
      created_at: new Date().toISOString(),
    })
    .select('id, student_id, roll_no, department, year, division, status, created_at')
    .single()

  if (stuErr || !insertedStudent) {
    return { error: stuErr?.message || 'Failed to create student record.' }
  }

  revalidatePath('/tg/students')
  revalidatePath('/hod/students')
  revalidatePath('/hod/department')

  return {
    success: true,
    data: {
      id: insertedStudent.id,
      student_id: insertedStudent.student_id,
      roll_no: insertedStudent.roll_no,
      department: insertedStudent.department,
      year: insertedStudent.year,
      division: insertedStudent.division,
      status: insertedStudent.status,
      created_at: insertedStudent.created_at,
      full_name: fullName,
      email,
    },
  }
}

export async function getStaffStudentRecord(studentId: string) {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()
  if (authError || !authData.user) {
    return { error: 'Unauthorized' as const }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .single()

  if (!profile || (profile.role !== 'tg' && profile.role !== 'hod')) {
    return { error: 'Unauthorized: Staff access required.' as const }
  }

  let scopedTgId: string | null = null
  let scopedDept: string | null = null

  if (profile.role === 'tg') {
    const { data: tgRow } = await supabase
      .from('tgs')
      .select('id')
      .eq('user_id', authData.user.id)
      .single()
    if (!tgRow) return { error: 'Teacher Guardian profile not found.' as const }
    scopedTgId = tgRow.id
  } else {
    const { data: hodRow } = await supabase
      .from('hods')
      .select('department')
      .eq('user_id', authData.user.id)
      .single()
    if (!hodRow) return { error: 'HOD profile not found.' as const }
    scopedDept = hodRow.department
  }

  let studentQuery = supabase
    .from('students')
    .select(`
      id,
      tg_id,
      student_id,
      roll_no,
      department,
      year,
      division,
      status,
      created_at,
      profiles!user_id ( full_name, email, phone ),
      tgs ( teacher_id, department, profiles ( full_name ) )
    `)
    .eq('id', studentId)

  if (scopedTgId) {
    studentQuery = studentQuery.eq('tg_id', scopedTgId)
  } else if (scopedDept) {
    studentQuery = studentQuery.eq('department', scopedDept)
  }

  const [{ data: student, error: stuErr }, { data: passes, error: passErr }] = await Promise.all([
    studentQuery.single(),
    supabase
      .from('gate_passes')
      .select('id, reason, destination, pass_date, return_date, leaving_time, expected_return_time, status, created_at')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false }),
  ])

  if (stuErr || !student) {
    return { error: 'Student record not found or outside your authorized scope.' as const }
  }
  if (passErr) {
    return { error: 'Failed to load student gate passes.' as const }
  }

  return {
    success: true as const,
    data: {
      student,
      passes: passes || [],
    },
  }
}
