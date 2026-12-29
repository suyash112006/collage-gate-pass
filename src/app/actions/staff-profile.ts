'use server'

import { createClient, getAuthUser } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateHodProfile(formData: FormData) {
  const fullName = (formData.get('full_name') as string)?.trim()
  const phone = (formData.get('phone') as string)?.trim() || null

  if (!fullName) {
    return { error: 'Full name is required.' }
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

  if (!profile || profile.role !== 'hod') {
    return { error: 'Only HOD accounts can update this profile.' }
  }

  // Only allow HODs to update contact fields (full_name, phone).
  // Protected fields (hod_id, department) are immutable here to prevent cross-department escalation.
  const { error: profErr } = await supabase
    .from('profiles')
    .update({ full_name: fullName, phone })
    .eq('id', authData.user.id)

  if (profErr) {
    return { error: 'Failed to update HOD profile.' }
  }

  revalidatePath('/hod/profile')
  revalidatePath('/hod/dashboard')
  revalidatePath('/hod/department')
  return { success: true }
}

export async function updateGuardProfile(formData: FormData) {
  const fullName = (formData.get('full_name') as string)?.trim()
  const phone = (formData.get('phone') as string)?.trim() || null

  if (!fullName) {
    return { error: 'Full name is required.' }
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

  if (!profile || profile.role !== 'guard') {
    return { error: 'Only Gate Guard accounts can update this profile.' }
  }

  // Only allow Guards to update contact fields (full_name, phone).
  // Protected duty fields (guard_id, gate_name, shift) are administrator-managed.
  const { error: profErr } = await supabase
    .from('profiles')
    .update({ full_name: fullName, phone })
    .eq('id', authData.user.id)

  if (profErr) {
    return { error: 'Failed to update Gate Guard profile.' }
  }

  revalidatePath('/guard/profile')
  revalidatePath('/guard/dashboard')
  return { success: true }
}
