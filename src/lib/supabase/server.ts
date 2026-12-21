import { cache } from 'react'
import { createNeonClient } from '@/lib/neon/client'

export async function createClient() {
  return createNeonClient()
}

export const getAuthUser = cache(async () => {
  const client = await createClient()
  return await client.auth.getUser()
})

export const getCurrentProfile = cache(async () => {
  const client = await createClient()
  const { data: authData } = await getAuthUser()
  if (!authData?.user) return null

  const { data } = await client
    .from('profiles')
    .select('id, role, full_name, email, phone')
    .eq('id', authData.user.id)
    .single()

  return data as {
    id: string
    role: 'student' | 'tg' | 'hod' | 'guard'
    full_name: string
    email: string
    phone: string | null
  } | null
})

export const getCurrentStudent = cache(async () => {
  const client = await createClient()
  const { data: authData } = await getAuthUser()
  if (!authData?.user) return null

  const { data } = await client
    .from('students')
    .select('id, student_id, roll_no, department, year, division, status')
    .eq('user_id', authData.user.id)
    .single()

  return data as {
    id: string
    student_id: string
    roll_no: string
    department: string
    year: string
    division: string
    status: string
  } | null
})
