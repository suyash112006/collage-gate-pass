'use server'

import { createClient, getAuthUser } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateHodProfile(formData: FormData) {
  const fullName = (formData.get('full_name') as string)?.trim()
  const phone = (formData.get('phone') as string)?.trim() || null
  const hodId = (formData.get('hod_id') as string)?.trim()
  const department = (formData.get('department') as string)?.trim()

  if (!fullName || !hodId || !department) {
    return { error: 'Full name, HOD ID, and department are required.' }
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

  const [{ error: profErr }, { error: hodErr }] = await Promise.all([
    supabase
      .from('profiles')
      .update({ full_name: fullName, phone })
      .eq('id', authData.user.id),
    supabase
      .from('hods')
      .update({ hod_id: hodId, department })
      .eq('user_id', authData.user.id),
  ])

  if (profErr || hodErr) {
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
  const guardId = (formData.get('guard_id') as string)?.trim()
  const gateName = (formData.get('gate_name') as string)?.trim()
  const shift = (formData.get('shift') as string)?.trim()

  if (!fullName || !guardId || !gateName || !shift) {
    return { error: 'Full name, Guard ID, gate name, and shift are required.' }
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

  const [{ error: profErr }, { error: guardErr }] = await Promise.all([
    supabase
      .from('profiles')
      .update({ full_name: fullName, phone })
      .eq('id', authData.user.id),
    supabase
      .from('guards')
      .update({ guard_id: guardId, gate_name: gateName, shift })
      .eq('user_id', authData.user.id),
  ])

  if (profErr || guardErr) {
    return { error: 'Failed to update Gate Guard profile.' }
  }

  revalidatePath('/guard/profile')
  revalidatePath('/guard/dashboard')
  return { success: true }
}
