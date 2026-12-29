'use server'

import { createClient, getAuthUser } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function getTgPassLimits() {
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

  if (!profile || profile.role !== 'tg') {
    return { error: 'Unauthorized: Teacher Guardian access required.' as const }
  }

  const { data: tg, error } = await supabase
    .from('tgs')
    .select('id, monthly_pass_limit, semester_pass_limit')
    .eq('user_id', authData.user.id)
    .single()

  if (error || !tg) {
    return {
      success: true as const,
      data: { monthly_pass_limit: 5, semester_pass_limit: 20 },
    }
  }

  return {
    success: true as const,
    data: {
      monthly_pass_limit:
        typeof tg.monthly_pass_limit === 'number' ? tg.monthly_pass_limit : 5,
      semester_pass_limit:
        typeof tg.semester_pass_limit === 'number' ? tg.semester_pass_limit : 20,
    },
  }
}

export async function updateTgPassLimits(formData: FormData) {
  const monthlyRaw = Number(formData.get('monthly_pass_limit'))
  const semesterRaw = Number(formData.get('semester_pass_limit'))

  if (
    !Number.isInteger(monthlyRaw) ||
    monthlyRaw < 0 ||
    monthlyRaw > 100 ||
    !Number.isInteger(semesterRaw) ||
    semesterRaw < 0 ||
    semesterRaw > 500
  ) {
    return {
      error: 'Limits must be whole numbers (0 for unlimited, up to 100/month and 500/semester).',
    }
  }

  if (monthlyRaw > 0 && semesterRaw > 0 && semesterRaw < monthlyRaw) {
    return {
      error: 'Semester limit must be greater than or equal to the monthly limit.',
    }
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

  if (!profile || profile.role !== 'tg') {
    return { error: 'Only Teacher Guardians can configure student pass limits.' }
  }

  const { error: updateErr } = await supabase
    .from('tgs')
    .update({
      monthly_pass_limit: monthlyRaw,
      semester_pass_limit: semesterRaw,
    })
    .eq('user_id', authData.user.id)

  if (updateErr) {
    console.error('updateTgPassLimits error:', updateErr)
    return { error: 'Failed to save pass limits.' }
  }

  revalidatePath('/tg/settings')
  revalidatePath('/student/create-pass')
  revalidatePath('/student/dashboard')

  return {
    success: true,
    data: {
      monthly_pass_limit: monthlyRaw,
      semester_pass_limit: semesterRaw,
    },
  }
}
