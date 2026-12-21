import 'server-only'
import { createNeonAdminClient } from '@/lib/neon/client'

export function createAdminClient() {
  return createNeonAdminClient()
}
