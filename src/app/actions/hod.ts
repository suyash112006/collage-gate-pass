'use server'

import crypto from 'node:crypto'
import { createClient, getAuthUser } from '@/lib/supabase/server'
import { dbQuery } from '@/lib/neon/pool'
import { revalidatePath } from 'next/cache'

const PENDING_HOD_STATUSES = new Set(['TG_APPROVED', 'PENDING_HOD'])
const APPROVED_HOD_STATUSES = new Set([
  'approved',
  'HOD_APPROVED',
  'QR_GENERATED',
  'ENTRY_APPROVED',
  'OUTSIDE_CAMPUS',
  'RETURN_APPROVED',
  'COMPLETED',
])
const REJECTED_HOD_STATUSES = new Set(['declined', 'TG_REJECTED', 'HOD_REJECTED', 'EXPIRED'])

async function requireHodContext() {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()
  if (authError || !authData.user) {
    return { error: 'Unauthorized' as const }
  }

  const [{ data: profile, error: profileError }, { data: hodRecord, error: hodError }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('role, full_name, email, phone')
        .eq('id', authData.user.id)
        .single(),
      supabase
        .from('hods')
        .select('id, hod_id, department')
        .eq('user_id', authData.user.id)
        .single(),
    ])

  if (profileError || !profile || profile.role !== 'hod') {
    return { error: 'Unauthorized: HOD access required.' as const }
  }

  if (hodError || !hodRecord) {
    return { error: 'HOD profile not found.' as const }
  }

  return { supabase, user: authData.user, profile, hod: hodRecord }
}

export async function getHodDashboardStats() {
  const { data: authData, error: authError } = await getAuthUser()
  if (authError || !authData.user) {
    return { error: 'Unauthorized' as const }
  }

  // Run HOD context + single-JOIN gate passes query in parallel (1 RTT total!)
  const [ctxRes, passRes] = await Promise.all([
    dbQuery<{
      role: string
      full_name: string | null
      email: string | null
      phone: string | null
      hod_row_id: string | null
      hod_code: string | null
      hod_dept: string | null
    }>(
      `SELECT p.role, p.full_name, p.email, p.phone,
              h.id AS hod_row_id, h.hod_id AS hod_code, h.department AS hod_dept
       FROM public.profiles p
       LEFT JOIN public.hods h ON h.user_id = p.id
       WHERE p.id = $1 LIMIT 1`,
      [authData.user.id]
    ),
    dbQuery<Record<string, unknown>>(
      `SELECT gp.id, gp.reason, gp.destination, gp.pass_date, gp.return_date,
              gp.leaving_time, gp.expected_return_time, gp.status,
              gp.tg_remark, gp.hod_remark, gp.created_at,
              s.id AS stu_id, s.student_id AS stu_code, s.roll_no AS stu_roll,
              s.department AS stu_dept, s.year AS stu_year, s.division AS stu_div,
              sp.full_name AS stu_name, sp.phone AS stu_phone,
              t.teacher_id AS tg_code, t.department AS tg_dept,
              tp.full_name AS tg_name
       FROM public.gate_passes gp
       LEFT JOIN public.students s ON s.id = gp.student_id
       LEFT JOIN public.profiles sp ON sp.id = s.user_id
       LEFT JOIN public.tgs t ON t.id = gp.tg_id
       LEFT JOIN public.profiles tp ON tp.id = t.user_id
       ORDER BY gp.created_at DESC`
    ),
  ])

  const ctxRow = ctxRes.rows[0]
  if (!ctxRow || ctxRow.role !== 'hod') {
    return { error: 'Unauthorized: HOD access required.' as const }
  }
  if (!ctxRow.hod_row_id) {
    return { error: 'HOD profile not found.' as const }
  }

  const allDeptPasses = passRes.rows.map((r) => ({
    id: String(r.id),
    reason: String(r.reason ?? ''),
    destination: String(r.destination ?? ''),
    pass_date: String(r.pass_date ?? '').slice(0, 10),
    return_date: String(r.return_date ?? '').slice(0, 10),
    leaving_time: String(r.leaving_time ?? ''),
    expected_return_time: String(r.expected_return_time ?? ''),
    status: String(r.status ?? ''),
    tg_remark: r.tg_remark ? String(r.tg_remark) : null,
    hod_remark: r.hod_remark ? String(r.hod_remark) : null,
    created_at: String(r.created_at ?? ''),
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
    tgs: r.tg_code
      ? {
          teacher_id: String(r.tg_code),
          department: String(r.tg_dept ?? ''),
          profiles: { full_name: String(r.tg_name ?? '') },
        }
      : null,
  }))
  const deptPasses = ctxRow.hod_dept
    ? allDeptPasses.filter((p) => p.students?.department === ctxRow.hod_dept)
    : allDeptPasses

  const todayIso = new Date().toISOString().slice(0, 10)
  const pendingList = deptPasses.filter((p) => PENDING_HOD_STATUSES.has(p.status))
  const approvedList = deptPasses.filter((p) => APPROVED_HOD_STATUSES.has(p.status))
  const rejectedList = deptPasses.filter((p) => REJECTED_HOD_STATUSES.has(p.status))
  const todayList = deptPasses.filter(
    (p) => p.pass_date === todayIso || (p.created_at || '').startsWith(todayIso)
  )

  return {
    success: true,
    data: {
      hod: {
        fullName: ctxRow.full_name || 'Head of Department',
        firstName: (ctxRow.full_name || 'HOD').split(' ')[0],
        hodId: ctxRow.hod_code || '',
        department: ctxRow.hod_dept || '',
      },
      department: ctxRow.hod_dept || '',
      total_applications: deptPasses.length,
      pending_hod_count: pendingList.length,
      approved_count: approvedList.length,
      rejected_count: rejectedList.length,
      today_count: todayList.length,
      recent_pending: pendingList.slice(0, 8),
      recent_all: deptPasses.slice(0, 8),
      all_passes: deptPasses,
    },
  }
}

export async function getHodGatePasses(filter: 'all' | 'pending' | 'approved' | 'rejected' = 'all') {
  const { data: authData, error: authError } = await getAuthUser()
  if (authError || !authData.user) {
    return { error: 'Unauthorized' as const }
  }

  // 1 single parallel RTT: verify HOD + fetch joined passes
  const [roleRes, passRes] = await Promise.all([
    dbQuery<{ role: string; hod_row_id: string | null; hod_dept: string | null }>(
      `SELECT p.role, h.id AS hod_row_id, h.department AS hod_dept
       FROM public.profiles p
       LEFT JOIN public.hods h ON h.user_id = p.id
       WHERE p.id = $1 LIMIT 1`,
      [authData.user.id]
    ),
    dbQuery<Record<string, unknown>>(
      `SELECT gp.id, gp.reason, gp.destination, gp.pass_date, gp.return_date,
              gp.leaving_time, gp.expected_return_time, gp.additional_info,
              gp.status, gp.tg_remark, gp.hod_remark, gp.created_at,
              s.id AS stu_id, s.student_id AS stu_code, s.roll_no AS stu_roll,
              s.department AS stu_dept, s.year AS stu_year, s.division AS stu_div,
              sp.full_name AS stu_name, sp.phone AS stu_phone,
              t.teacher_id AS tg_code, t.department AS tg_dept,
              tp.full_name AS tg_name
       FROM public.gate_passes gp
       LEFT JOIN public.students s ON s.id = gp.student_id
       LEFT JOIN public.profiles sp ON sp.id = s.user_id
       LEFT JOIN public.tgs t ON t.id = gp.tg_id
       LEFT JOIN public.profiles tp ON tp.id = t.user_id
       ORDER BY gp.created_at DESC`
    ),
  ])

  const roleRow = roleRes.rows[0]
  if (!roleRow || roleRow.role !== 'hod') {
    return { error: 'Unauthorized: HOD access required.' as const }
  }
  if (!roleRow.hod_row_id) {
    return { error: 'HOD profile not found.' as const }
  }

  const deptPassesAll = passRes.rows.map((r) => ({
    id: String(r.id),
    reason: String(r.reason ?? ''),
    destination: String(r.destination ?? ''),
    pass_date: String(r.pass_date ?? '').slice(0, 10),
    return_date: String(r.return_date ?? '').slice(0, 10),
    leaving_time: String(r.leaving_time ?? ''),
    expected_return_time: String(r.expected_return_time ?? ''),
    additional_info: r.additional_info ? String(r.additional_info) : null,
    status: String(r.status ?? ''),
    tg_remark: r.tg_remark ? String(r.tg_remark) : null,
    hod_remark: r.hod_remark ? String(r.hod_remark) : null,
    created_at: String(r.created_at ?? ''),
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
    tgs: r.tg_code
      ? {
          teacher_id: String(r.tg_code),
          department: String(r.tg_dept ?? ''),
          profiles: { full_name: String(r.tg_name ?? '') },
        }
      : null,
  }))
  const deptPasses = roleRow.hod_dept
    ? deptPassesAll.filter((p) => p.students?.department === roleRow.hod_dept)
    : deptPassesAll

  const filtered = deptPasses.filter((p) => {
    if (filter === 'pending') return PENDING_HOD_STATUSES.has(p.status)
    if (filter === 'approved') return APPROVED_HOD_STATUSES.has(p.status)
    if (filter === 'rejected') return REJECTED_HOD_STATUSES.has(p.status)
    return true
  })

  return { success: true, data: filtered }
}

export async function getHodGatePassDetail(id: string) {
  const ctx = await requireHodContext()
  if ('error' in ctx) return { error: ctx.error }

  const { data: pass, error } = await ctx.supabase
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
      qr_generated_at,
      entry_at,
      return_at,
      created_at,
      student_id,
      students (
        id,
        student_id,
        roll_no,
        department,
        year,
        division,
        profiles ( full_name, phone )
      ),
      tgs (
        teacher_id,
        department,
        profiles ( full_name )
      )
    `)
    .eq('id', id)
    .single()

  if (error || !pass) {
    return { error: 'Gate pass not found.' }
  }

  const stu = Array.isArray(pass.students) ? pass.students[0] : pass.students
  if (ctx.hod.department && stu && (stu as { department?: string }).department !== ctx.hod.department) {
    return { error: 'Unauthorized: Gate pass belongs to another department.' }
  }

  return { success: true, data: pass }
}

export async function reviewHodGatePass(
  passId: string,
  decision: 'approve' | 'reject',
  remark?: string
) {
  const ctx = await requireHodContext()
  if ('error' in ctx) return { error: ctx.error }

  const { data: existing, error: fetchErr } = await ctx.supabase
    .from('gate_passes')
    .select('id, status, student_id, reason')
    .eq('id', passId)
    .single()

  if (fetchErr || !existing) {
    return { error: 'Gate pass not found.' }
  }

  if (!PENDING_HOD_STATUSES.has(existing.status)) {
    return {
      error: 'Strict workflow: This gate pass must be approved by the Teacher Guardian before HOD review.',
    }
  }

  const nowIso = new Date().toISOString()
  const sanitizedRemark = remark && remark.trim().length > 0 ? remark.trim() : null
  const qrToken =
    decision === 'approve'
      ? `GP-${crypto.randomBytes(16).toString('hex').toUpperCase()}`
      : null

  const updatePayload =
    decision === 'approve'
      ? {
          status: 'QR_GENERATED',
          hod_id: ctx.hod.id,
          hod_remark: sanitizedRemark,
          hod_reviewed_at: nowIso,
          qr_token: qrToken,
          qr_generated_at: nowIso,
          updated_at: nowIso,
        }
      : {
          status: 'HOD_REJECTED',
          hod_id: ctx.hod.id,
          hod_remark: sanitizedRemark,
          hod_reviewed_at: nowIso,
          qr_token: null,
          qr_generated_at: null,
          updated_at: nowIso,
        }

  // Verify student belongs to this HOD's department before updating
  const deptCheckRes = await dbQuery<{ department: string }>(
    'SELECT department FROM public.students WHERE id = $1 LIMIT 1',
    [existing.student_id]
  )
  const deptCheckRow = deptCheckRes.rows[0]
  if (!deptCheckRow || (ctx.hod.department && deptCheckRow.department !== ctx.hod.department)) {
    return { error: 'Unauthorized: You can only review gate passes for your own department.' }
  }

  // Atomic status transition: only update if still in a TG-approved pending-HOD state
  const { data: updatedRows, error: updateErr } = await ctx.supabase
    .from('gate_passes')
    .update(updatePayload)
    .eq('id', passId)
    .in('status', ['TG_APPROVED', 'PENDING_HOD'])
    .select('id')

  if (updateErr) {
    console.error('reviewHodGatePass update error:', updateErr)
    return { error: 'Failed to update gate pass status.' }
  }
  if (!updatedRows || updatedRows.length === 0) {
    return { error: 'This gate pass has already been reviewed or is not awaiting HOD approval.' }
  }

  // Notify student
  const { data: studentRow } = await ctx.supabase
    .from('students')
    .select('user_id')
    .eq('id', existing.student_id)
    .single()

  if (studentRow?.user_id) {
    const title =
      decision === 'approve'
        ? 'HOD Approved — QR Pass Ready'
        : 'Gate Pass Rejected by HOD'
    const message =
      decision === 'approve'
        ? `Your "${existing.reason}" gate pass received final HOD approval and your QR code is now active.`
        : `Your "${existing.reason}" gate pass was rejected by the HOD.${
            sanitizedRemark ? ` Remark: ${sanitizedRemark}` : ''
          }`

    await ctx.supabase.from('notifications').insert({
      user_id: studentRow.user_id,
      student_id: existing.student_id,
      gate_pass_id: passId,
      type: decision === 'approve' ? 'approved' : 'declined',
      title,
      message,
      is_read: false,
      created_at: nowIso,
    })

    try {
      const { sendPushNotificationToUser } = await import('@/lib/push/send-push')
      await sendPushNotificationToUser(studentRow.user_id, {
        title,
        body: message,
        url: `/student/passes/${passId}`,
      })
    } catch {
      // Non-fatal in local/offline mode
    }
  }

  revalidatePath('/hod/dashboard')
  revalidatePath('/hod/pending')
  revalidatePath('/hod/approved')
  revalidatePath('/hod/rejected')
  revalidatePath('/hod/passes')
  revalidatePath(`/hod/requests/${passId}`)
  revalidatePath('/student/dashboard')
  revalidatePath('/student/passes')

  return { success: true, qrToken }
}

export async function getHodDepartmentData() {
  const ctx = await requireHodContext()
  if ('error' in ctx) return { error: ctx.error }

  const [{ data: students }, { data: tgs }, { data: passes }] = await Promise.all([
    ctx.supabase
      .from('students')
      .select(`
        id,
        student_id,
        roll_no,
        department,
        year,
        division,
        status,
        created_at,
        profiles!user_id ( full_name, email, phone )
      `),
    ctx.supabase
      .from('tgs')
      .select(`
        id,
        teacher_id,
        department,
        profiles ( full_name, email )
      `),
    ctx.supabase
      .from('gate_passes')
      .select('id, status, pass_date, created_at, student_id'),
  ])

  const studentList = ((students || []) as Array<Record<string, unknown>>).filter(
    (s) => !ctx.hod.department || String(s.department || '') === ctx.hod.department
  )
  const tgList = ((tgs || []) as Array<Record<string, unknown>>).filter(
    (t) => !ctx.hod.department || String(t.department || '') === ctx.hod.department
  )
  const studentIds = new Set(studentList.map((s) => String(s.id)))
  const deptPasses = ((passes || []) as Array<{ id: string; status: string; created_at: string; student_id: string }>).filter(
    (p) => studentIds.has(p.student_id)
  )

  return {
    success: true,
    data: {
      hod: { ...ctx.hod, ...ctx.profile },
      students: studentList,
      tgs: tgList,
      passes: deptPasses,
    },
  }
}

export async function getHodTgRecord(tgId: string) {
  const ctx = await requireHodContext()
  if ('error' in ctx) return { error: ctx.error }

  const [{ data: tg, error: tgErr }, { data: students }, { data: passes }] = await Promise.all([
    ctx.supabase
      .from('tgs')
      .select('id, teacher_id, department, profiles ( full_name, email, phone )')
      .eq('id', tgId)
      .single(),
    ctx.supabase
      .from('students')
      .select('id, student_id, roll_no, department, year, division, status, profiles!user_id ( full_name, email )')
      .eq('tg_id', tgId),
    ctx.supabase
      .from('gate_passes')
      .select(`
        id,
        reason,
        destination,
        pass_date,
        leaving_time,
        expected_return_time,
        status,
        created_at,
        students (
          roll_no,
          department,
          profiles ( full_name )
        )
      `)
      .eq('tg_id', tgId)
      .order('created_at', { ascending: false }),
  ])

  if (tgErr || !tg) {
    return { error: 'Teacher Guardian record not found.' }
  }
  if (ctx.hod.department && (tg as { department?: string }).department !== ctx.hod.department) {
    return { error: 'Unauthorized: Teacher Guardian belongs to another department.' }
  }

  return {
    success: true,
    data: {
      tg,
      students: students || [],
      passes: passes || [],
    },
  }
}
