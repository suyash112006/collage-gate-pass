'use server'

import crypto from 'node:crypto'
import { createClient, getAuthUser } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export type VerificationResultCode =
  | 'VALID'
  | 'PENDING'
  | 'REJECTED'
  | 'EXPIRED'
  | 'ALREADY_USED'

async function requireGuardContext() {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()
  if (authError || !authData.user) {
    return { error: 'Unauthorized' as const }
  }

  const [{ data: profile, error: profileError }, { data: guardRecord, error: guardError }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('role, full_name, email, phone')
        .eq('id', authData.user.id)
        .single(),
      supabase
        .from('guards')
        .select('id, guard_id, gate_name, shift')
        .eq('user_id', authData.user.id)
        .single(),
    ])

  if (profileError || !profile || profile.role !== 'guard') {
    return { error: 'Unauthorized: Gate Guard access required.' as const }
  }

  if (guardError || !guardRecord) {
    return { error: 'Gate Guard profile not found.' as const }
  }

  return { supabase, user: authData.user, profile, guard: guardRecord }
}

function extractLookupToken(rawInput: string): string {
  const trimmed = rawInput.trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('GUARDIAN:')) {
    const body = trimmed.slice('GUARDIAN:'.length)
    const firstPart = body.split('|')[0]?.trim()
    if (firstPart) return firstPart
  }
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>
      const candidate =
        parsed.qrToken || parsed.qr_token || parsed.passId || parsed.id || parsed.code
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim()
      }
    } catch {
      // Fall through to raw string
    }
  }
  return trimmed
}

type PassRecord = {
  id: string
  student_id: string
  reason: string
  destination: string
  pass_date: string
  return_date: string
  leaving_time: string
  expected_return_time: string
  status: string
  qr_token?: string | null
  entry_at?: string | null
  return_at?: string | null
  students?: {
    id: string
    user_id: string
    student_id: string
    roll_no: string
    department: string
    year: string
    division: string
    profiles?: { full_name?: string; phone?: string | null } | Array<{ full_name?: string; phone?: string | null }> | null
  } | Array<{
    id: string
    user_id: string
    student_id: string
    roll_no: string
    department: string
    year: string
    division: string
    profiles?: { full_name?: string; phone?: string | null } | Array<{ full_name?: string; phone?: string | null }> | null
  }> | null
}

function evaluatePassVerification(pass: PassRecord): {
  result: VerificationResultCode
  canApproveEntry: boolean
  canDeclineEntry: boolean
  canApproveReturn: boolean
} {
  const upper = (pass.status || '').trim().toUpperCase()
  const todayIso = new Date().toISOString().slice(0, 10)

  if (upper === 'TG_REJECTED' || upper === 'HOD_REJECTED' || upper === 'DECLINED') {
    return { result: 'REJECTED', canApproveEntry: false, canDeclineEntry: false, canApproveReturn: false }
  }
  if (
    upper === 'PENDING_TG' ||
    upper === 'PENDING' ||
    upper === 'TG_APPROVED' ||
    upper === 'PENDING_HOD'
  ) {
    return { result: 'PENDING', canApproveEntry: false, canDeclineEntry: false, canApproveReturn: false }
  }
  if (
    upper === 'COMPLETED' ||
    upper === 'RETURN_APPROVED' ||
    upper === 'OUTSIDE_CAMPUS' ||
    upper === 'ENTRY_APPROVED'
  ) {
    return { result: 'ALREADY_USED', canApproveEntry: false, canDeclineEntry: false, canApproveReturn: false }
  }
  if (upper === 'EXPIRED') {
    return { result: 'EXPIRED', canApproveEntry: false, canDeclineEntry: false, canApproveReturn: false }
  }

  // Expiry check for passes not yet exited whose return_date has already passed
  const effectiveReturnDate = pass.return_date || pass.pass_date
  if (effectiveReturnDate && effectiveReturnDate < todayIso) {
    return { result: 'EXPIRED', canApproveEntry: false, canDeclineEntry: false, canApproveReturn: false }
  }

  // QR_GENERATED, HOD_APPROVED, or legacy APPROVED
  return { result: 'VALID', canApproveEntry: true, canDeclineEntry: true, canApproveReturn: false }
}

export async function verifyGatePassQr(rawInput: string) {
  const ctx = await requireGuardContext()
  if ('error' in ctx) return { error: ctx.error }

  const token = extractLookupToken(rawInput)
  if (!token) {
    return { error: 'Please scan a QR code or enter a valid Pass ID / token.' }
  }

  const { data: allPasses, error } = await ctx.supabase
    .from('gate_passes')
    .select(`
      id,
      student_id,
      reason,
      destination,
      pass_date,
      return_date,
      leaving_time,
      expected_return_time,
      status,
      qr_token,
      entry_at,
      return_at,
      students (
        id,
        user_id,
        student_id,
        roll_no,
        department,
        year,
        division,
        profiles ( full_name, phone )
      )
    `)

  if (error) {
    console.error('verifyGatePassQr error:', error)
    return { error: 'Failed to query gate pass records.' }
  }

  const list = (allPasses || []) as unknown as PassRecord[]
  const lowerToken = token.toLowerCase()
  const cleanPassCode = lowerToken.startsWith('gp_') ? lowerToken.slice(3) : lowerToken
  const matched = list.find(
    (p) =>
      p.id.toLowerCase() === lowerToken ||
      p.id.slice(0, 8).toLowerCase() === lowerToken ||
      p.id.slice(-6).toLowerCase() === cleanPassCode ||
      (p.qr_token && p.qr_token.toLowerCase() === lowerToken)
  )

  if (!matched) {
    return { error: `No gate pass found matching "${token}".` }
  }

  const evaluation = evaluatePassVerification(matched)
  const stu = Array.isArray(matched.students) ? matched.students[0] : matched.students
  const prof = stu
    ? Array.isArray(stu.profiles)
      ? stu.profiles[0]
      : stu.profiles
    : null

  // Log scan check in gate_logs
  await ctx.supabase.from('gate_logs').insert({
    id: crypto.randomUUID(),
    gate_pass_id: matched.id,
    student_id: matched.student_id,
    guard_id: ctx.guard.id,
    action: 'SCAN_CHECK',
    verification_result: evaluation.result,
    remarks: null,
    scanned_at: new Date().toISOString(),
  })

  revalidatePath('/guard/dashboard')
  revalidatePath('/guard/history')

  return {
    success: true,
    data: {
      verificationResult: evaluation.result,
      canApproveEntry: evaluation.canApproveEntry,
      canDeclineEntry: evaluation.canDeclineEntry,
      canApproveReturn: evaluation.canApproveReturn,
      pass: {
        id: matched.id,
        passCode: matched.id.slice(0, 8).toUpperCase(),
        reason: matched.reason,
        destination: matched.destination,
        passDate: matched.pass_date,
        returnDate: matched.return_date,
        leavingTime: matched.leaving_time,
        expectedReturnTime: matched.expected_return_time,
        status: matched.status,
        qrToken: matched.qr_token,
        entryAt: matched.entry_at,
        returnAt: matched.return_at,
        student: {
          id: stu?.id || matched.student_id,
          name: prof?.full_name || 'Unknown Student',
          studentId: stu?.student_id || 'N/A',
          rollNo: stu?.roll_no || 'N/A',
          department: stu?.department || 'N/A',
          year: stu?.year || '',
          division: stu?.division || '',
          phone: prof?.phone || null,
        },
      },
    },
  }
}

export async function recordGuardAction(
  passId: string,
  action: 'ENTRY_APPROVED' | 'ENTRY_DECLINED' | 'RETURN_APPROVED',
  remarks?: string
) {
  const ctx = await requireGuardContext()
  if ('error' in ctx) return { error: ctx.error }

  const { data: passRow, error: fetchErr } = await ctx.supabase
    .from('gate_passes')
    .select('id, student_id, status, reason, pass_date, return_date')
    .eq('id', passId)
    .single()

  if (fetchErr || !passRow) {
    return { error: 'Gate pass not found.' }
  }

  const upper = (passRow.status || '').toUpperCase()
  const nowIso = new Date().toISOString()

  if (action === 'ENTRY_APPROVED') {
    if (!['QR_GENERATED', 'HOD_APPROVED', 'APPROVED'].includes(upper)) {
      return {
        error: 'Duplicate or invalid exit blocked: pass is not in an active QR-ready state.',
      }
    }
    const { error: updErr } = await ctx.supabase
      .from('gate_passes')
      .update({
        status: 'OUTSIDE_CAMPUS',
        entry_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', passId)

    if (updErr) return { error: 'Failed to record campus exit.' }
  } else if (action === 'RETURN_APPROVED') {
    if (!['OUTSIDE_CAMPUS', 'ENTRY_APPROVED'].includes(upper)) {
      return {
        error: 'Duplicate or invalid return blocked: student has not exited campus on this pass.',
      }
    }
    const { error: updErr } = await ctx.supabase
      .from('gate_passes')
      .update({
        status: 'COMPLETED',
        return_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', passId)

    if (updErr) return { error: 'Failed to record campus return.' }
  } else if (action === 'ENTRY_DECLINED') {
    if (['COMPLETED', 'RETURN_APPROVED'].includes(upper)) {
      return { error: 'Pass is already completed.' }
    }
    await ctx.supabase
      .from('gate_passes')
      .update({
        status: 'EXPIRED',
        updated_at: nowIso,
      })
      .eq('id', passId)
  }

  await ctx.supabase.from('gate_logs').insert({
    id: crypto.randomUUID(),
    gate_pass_id: passId,
    student_id: passRow.student_id,
    guard_id: ctx.guard.id,
    action,
    verification_result: action === 'ENTRY_DECLINED' ? 'REJECTED' : 'VALID',
    remarks: remarks?.trim() || null,
    scanned_at: nowIso,
  })

  // Notify student
  const { data: studentRow } = await ctx.supabase
    .from('students')
    .select('user_id')
    .eq('id', passRow.student_id)
    .single()

  if (studentRow?.user_id) {
    const title =
      action === 'ENTRY_APPROVED'
        ? 'Campus Exit Logged'
        : action === 'RETURN_APPROVED'
        ? 'Campus Return Completed'
        : 'Gate Exit Declined'
    const message =
      action === 'ENTRY_APPROVED'
        ? `Gate Guard verified your "${passRow.reason}" pass at exit.`
        : action === 'RETURN_APPROVED'
        ? `Welcome back! Your "${passRow.reason}" pass is now marked Completed.`
        : `Gate Guard declined exit for "${passRow.reason}".${
            remarks ? ` Note: ${remarks}` : ''
          }`

    await ctx.supabase.from('notifications').insert({
      user_id: studentRow.user_id,
      student_id: passRow.student_id,
      gate_pass_id: passId,
      type: action === 'ENTRY_DECLINED' ? 'declined' : 'approved',
      title,
      message,
      is_read: false,
      created_at: nowIso,
    })
  }

  revalidatePath('/guard/dashboard')
  revalidatePath('/guard/scan')
  revalidatePath('/guard/entries')
  revalidatePath('/guard/exits')
  revalidatePath('/guard/history')
  revalidatePath('/student/dashboard')
  revalidatePath('/student/passes')

  return { success: true }
}

export async function getGuardDashboardStats() {
  const ctx = await requireGuardContext()
  if ('error' in ctx) return { error: ctx.error }

  const [{ data: logs }, { data: passes }, { data: students }] = await Promise.all([
    ctx.supabase
      .from('gate_logs')
      .select('id, gate_pass_id, student_id, action, verification_result, remarks, scanned_at')
      .order('scanned_at', { ascending: false }),
    ctx.supabase
      .from('gate_passes')
      .select('id, student_id, reason, destination, status, entry_at, return_at, updated_at'),
    ctx.supabase
      .from('students')
      .select('id, roll_no, department, profiles!user_id ( full_name )'),
  ])

  const logList = (logs || []) as Array<{
    id: string
    gate_pass_id: string
    student_id: string
    action: string
    verification_result: string
    remarks: string | null
    scanned_at: string
  }>
  const passList = (passes || []) as Array<{
    id: string
    student_id?: string
    reason?: string
    destination?: string
    status: string
    entry_at?: string | null
    return_at?: string | null
    updated_at?: string | null
  }>
  const passMap = new Map(passList.map((p) => [p.id, p]))
  const stuMap = new Map(
    ((students || []) as Array<Record<string, unknown>>).map((s) => [String(s.id), s])
  )

  // Ensure passes with gate timestamps (entry_at / return_at) are represented even if gate_logs lacked an entry
  const loggedPassIds = new Set(logList.map((l) => l.gate_pass_id))
  const combinedLogs = [...logList]
  for (const p of passList) {
    if (loggedPassIds.has(p.id) || !p.student_id) continue
    const upper = (p.status || '').toUpperCase()
    if (upper === 'COMPLETED' || upper === 'RETURN_APPROVED') {
      combinedLogs.push({
        id: `derived-return-${p.id}`,
        gate_pass_id: p.id,
        student_id: p.student_id,
        action: 'RETURN_APPROVED',
        verification_result: 'VALID',
        remarks: null,
        scanned_at: p.return_at || p.updated_at || new Date().toISOString(),
      })
    } else if (upper === 'OUTSIDE_CAMPUS' || upper === 'ENTRY_APPROVED') {
      combinedLogs.push({
        id: `derived-entry-${p.id}`,
        gate_pass_id: p.id,
        student_id: p.student_id,
        action: 'ENTRY_APPROVED',
        verification_result: 'VALID',
        remarks: null,
        scanned_at: p.entry_at || p.updated_at || new Date().toISOString(),
      })
    }
  }
  combinedLogs.sort((a, b) => (b.scanned_at || '').localeCompare(a.scanned_at || ''))

  // Deduplicate by gate_pass_id so scanning the same pass multiple times only counts once in dashboard stats
  const seenPassIds = new Set<string>()
  const uniqueLogs: typeof combinedLogs = []
  for (const log of combinedLogs) {
    if (!seenPassIds.has(log.gate_pass_id)) {
      seenPassIds.add(log.gate_pass_id)
      uniqueLogs.push(log)
    }
  }

  const now = new Date()
  const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const toLocalDate = (ts: string) => {
    const d = new Date(ts)
    if (Number.isNaN(d.getTime())) return ts.slice(0, 10)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }

  const scansToday = uniqueLogs.filter((l) => toLocalDate(l.scanned_at) === todayLocal).length
  const approvedEntries = uniqueLogs.filter(
    (l) =>
      l.action === 'ENTRY_APPROVED' ||
      l.action === 'RETURN_APPROVED' ||
      (l.action === 'SCAN_CHECK' && l.verification_result === 'VALID')
  ).length
  const rejectedEntries = uniqueLogs.filter(
    (l) =>
      l.action === 'ENTRY_DECLINED' ||
      l.verification_result === 'REJECTED' ||
      l.verification_result === 'EXPIRED'
  ).length
  const currentlyOutside = passList.filter((p) =>
    ['OUTSIDE_CAMPUS', 'ENTRY_APPROVED'].includes((p.status || '').toUpperCase())
  ).length
  const completedReturns = passList.filter((p) =>
    ['COMPLETED', 'RETURN_APPROVED'].includes((p.status || '').toUpperCase())
  ).length
  const activeQrCount = passList.filter((p) =>
    ['QR_GENERATED', 'HOD_APPROVED', 'APPROVED'].includes((p.status || '').toUpperCase())
  ).length

  const enrichedLogs = uniqueLogs.slice(0, 50).map((l) => {
    const pass = passMap.get(l.gate_pass_id)
    const stu = stuMap.get(l.student_id)
    const prof = stu
      ? ((Array.isArray(stu.profiles) ? stu.profiles[0] : stu.profiles) as {
          full_name?: string
        } | null)
      : null
    return {
      ...l,
      passCode: `GP_${l.gate_pass_id.slice(-6).toUpperCase()}`,
      studentName: prof?.full_name || 'Student',
      rollNo: stu?.roll_no ? String(stu.roll_no) : '—',
      department: stu?.department ? String(stu.department) : '—',
      reason: pass?.reason || 'Gate Pass',
      destination: pass?.destination || '—',
    }
  })

  return {
    success: true,
    data: {
      guard: { ...ctx.guard, ...ctx.profile },
      total_scans_today: scansToday,
      total_logs: logList.length,
      approved_entries: approvedEntries,
      rejected_entries: rejectedEntries,
      currently_outside: currentlyOutside,
      completed_returns: completedReturns,
      active_qr_count: activeQrCount,
      recent_logs: enrichedLogs,
    },
  }
}

export async function getGuardLogs(filter: 'all' | 'entries' | 'exits' = 'all') {
  const ctx = await requireGuardContext()
  if ('error' in ctx) return { error: ctx.error }

  const [{ data: logs }, { data: passes }, { data: students }] = await Promise.all([
    ctx.supabase
      .from('gate_logs')
      .select('id, gate_pass_id, student_id, guard_id, action, verification_result, remarks, scanned_at')
      .order('scanned_at', { ascending: false }),
    ctx.supabase
      .from('gate_passes')
      .select('id, reason, destination, pass_date, leaving_time, expected_return_time, status'),
    ctx.supabase
      .from('students')
      .select('id, student_id, roll_no, department, profiles!user_id ( full_name )'),
  ])

  const passMap = new Map(
    ((passes || []) as Array<Record<string, unknown>>).map((p) => [String(p.id), p])
  )
  const stuMap = new Map(
    ((students || []) as Array<Record<string, unknown>>).map((s) => [String(s.id), s])
  )

  const enriched = ((logs || []) as Array<Record<string, unknown>>)
    .filter((log) => {
      if (filter === 'entries') return log.action === 'RETURN_APPROVED'
      if (filter === 'exits') {
        return log.action === 'ENTRY_APPROVED' || log.action === 'ENTRY_DECLINED'
      }
      return true
    })
    .map((log) => {
      const pass = passMap.get(String(log.gate_pass_id))
      const stu = stuMap.get(String(log.student_id))
      const prof = stu
        ? ((Array.isArray(stu.profiles) ? stu.profiles[0] : stu.profiles) as {
            full_name?: string
          } | null)
        : null

      return {
        id: String(log.id),
        gate_pass_id: String(log.gate_pass_id),
        passCode: String(log.gate_pass_id).slice(0, 8).toUpperCase(),
        action: String(log.action),
        verification_result: String(log.verification_result),
        remarks: log.remarks ? String(log.remarks) : null,
        scanned_at: String(log.scanned_at),
        studentName: prof?.full_name || 'Student',
        rollNo: stu?.roll_no ? String(stu.roll_no) : '—',
        department: stu?.department ? String(stu.department) : '—',
        reason: pass?.reason ? String(pass.reason) : 'Gate Pass',
        destination: pass?.destination ? String(pass.destination) : '—',
      }
    })

  return { success: true, data: enriched }
}
