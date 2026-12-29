'use server'

import { createClient, getAuthUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'

async function requireTgContext() {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()
  if (authError || !authData.user) {
    return { error: 'Unauthorized: Please sign in.' as const }
  }

  const [{ data: profile, error: profileError }, { data: tgRecord, error: tgError }] =
    await Promise.all([
      supabase.from('profiles').select('role').eq('id', authData.user.id).single(),
      supabase.from('tgs').select('id').eq('user_id', authData.user.id).single(),
    ])

  if (profileError || !profile || profile.role !== 'tg') {
    return { error: 'Unauthorized: Teacher Guardian access required.' as const }
  }

  if (tgError || !tgRecord) {
    return { error: 'Teacher Guardian profile not found.' as const }
  }

  return { supabase, user: authData.user, tg: tgRecord }
}

async function notifyStudent(studentId: string, type: string, title: string, message: string) {
  const adminClient = createAdminClient();
  const { data: student } = await adminClient.from('students').select('user_id').eq('id', studentId).single();
  if (student?.user_id) {
    await adminClient.from('notifications').insert({
      user_id: student.user_id,
      student_id: studentId,
      type: type,
      title: title,
      message: message
    });
    try {
      const { sendPushNotificationToUser } = await import('@/lib/push/send-push')
      await sendPushNotificationToUser(student.user_id, {
        title,
        body: message,
        url: '/student/dashboard',
      })
    } catch {
      // Non-fatal if push is unconfigured or user has no subscriptions
    }
  }
}

export async function approveStudent(studentId: string) {
  if (!studentId || typeof studentId !== 'string') {
    return { error: 'Invalid student ID.' }
  }

  const ctx = await requireTgContext()
  if ('error' in ctx) return { error: ctx.error }

  const { data: updated, error } = await ctx.supabase
    .from('students')
    .update({ status: 'APPROVED' })
    .eq('id', studentId)
    .eq('tg_id', ctx.tg.id)
    .select('id')

  if (error) {
    console.error('Error approving student:', error)
    return { error: 'Failed to approve student.' }
  }

  if (!updated || updated.length === 0) {
    return { error: 'Student not found or not assigned to you.' }
  }

  await notifyStudent(studentId, 'account_approved', 'Account Approved', 'Your Teacher Guardian has approved your account. You can now access the Student Portal.');

  revalidatePath('/tg/students')
  revalidatePath('/tg/dashboard')
  return { success: true }
}

export async function declineStudent(studentId: string) {
  if (!studentId || typeof studentId !== 'string') {
    return { error: 'Invalid student ID.' }
  }

  const ctx = await requireTgContext()
  if ('error' in ctx) return { error: ctx.error }

  const { data: updated, error } = await ctx.supabase
    .from('students')
    .update({ status: 'DECLINED' })
    .eq('id', studentId)
    .eq('tg_id', ctx.tg.id)
    .select('id')

  if (error) {
    console.error('Error declining student:', error)
    return { error: 'Failed to decline student.' }
  }

  if (!updated || updated.length === 0) {
    return { error: 'Student not found or not assigned to you.' }
  }

  await notifyStudent(studentId, 'account_declined', 'Request Declined', 'Your Teacher Guardian has declined your account request.');

  revalidatePath('/tg/students')
  revalidatePath('/tg/dashboard')
  return { success: true }
}

export async function blockStudent(studentId: string) {
  if (!studentId || typeof studentId !== 'string') {
    return { error: 'Invalid student ID.' }
  }

  const ctx = await requireTgContext()
  if ('error' in ctx) return { error: ctx.error }

  const { error, data: updatedRows } = await ctx.supabase
    .from('students')
    .update({ status: 'BLOCKED' })
    .eq('id', studentId)
    .eq('tg_id', ctx.tg.id)
    .select('user_id')

  if (error) {
    console.error('Error blocking student:', error)
    return { error: 'Failed to block student.' }
  }

  const studentData = updatedRows?.[0]
  if (!studentData) {
    return { error: 'Student not found or not assigned to you.' }
  }

  // Revoke all active sessions so the student is immediately blocked
  // and will be forced to log in again if later unblocked.
  if (studentData.user_id) {
    const adminClient = createAdminClient()
    if (typeof adminClient.auth?.admin?.signOut === 'function') {
      await adminClient.auth.admin.signOut(studentData.user_id, 'global')
    }
  }

  await notifyStudent(studentId, 'account_blocked', 'Account Blocked', 'Your student account has been blocked by your Teacher Guardian.');

  revalidatePath('/tg/students')
  revalidatePath('/tg/dashboard')
  return { success: true }
}

export async function unblockStudent(studentId: string) {
  if (!studentId || typeof studentId !== 'string') {
    return { error: 'Invalid student ID.' }
  }

  const ctx = await requireTgContext()
  if ('error' in ctx) return { error: ctx.error }

  const { data: updated, error } = await ctx.supabase
    .from('students')
    .update({ status: 'APPROVED' })
    .eq('id', studentId)
    .eq('tg_id', ctx.tg.id)
    .select('id')

  if (error) {
    console.error('Error unblocking student:', error)
    return { error: 'Failed to unblock student.' }
  }

  if (!updated || updated.length === 0) {
    return { error: 'Student not found or not assigned to you.' }
  }

  await notifyStudent(studentId, 'account_unblocked', 'Account Unblocked', 'Your student account has been unblocked. Please log in again to continue.');

  revalidatePath('/tg/students')
  revalidatePath('/tg/dashboard')
  return { success: true }
}
