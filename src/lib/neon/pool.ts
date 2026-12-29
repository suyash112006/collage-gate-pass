import { Pool, type QueryResult, type QueryResultRow } from 'pg'

declare global {
  var __dbPool: Pool | undefined
}

function getConnectionConfig() {
  const rawUrl = process.env.DATABASE_URL
  if (!rawUrl) {
    throw new Error('DATABASE_URL environment variable is not set')
  }

  const isSupabasePooler =
    rawUrl.includes('pooler.supabase.com') || rawUrl.includes('supabase.co')

  // Strip sslmode from query string when supplying explicit pg ssl config
  // so Supabase Transaction Pooler certificates verify reliably on serverless.
  if (isSupabasePooler) {
    const u = new URL(rawUrl)
    u.searchParams.delete('sslmode')
    return {
      connectionString: u.toString(),
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    }
  }

  return {
    connectionString: rawUrl,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  }
}

export function getPool(): Pool {
  if (!globalThis.__dbPool) {
    globalThis.__dbPool = new Pool(getConnectionConfig())
  }
  return globalThis.__dbPool
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const pool = getPool()
  const res = await pool.query<T>(text, params)
  for (const row of res.rows) {
    for (const key of Object.keys(row)) {
      const val = row[key]
      if (val instanceof Date) {
        ;(row as Record<string, unknown>)[key] = val.toISOString()
      }
    }
  }
  return res
}
