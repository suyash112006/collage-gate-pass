import { Pool, type QueryResult, type QueryResultRow } from 'pg'
import { SUPABASE_ROOT_CA_PEM } from './supabase-ca'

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

  // Configure verified TLS for Supabase Pooler connections using the pinned
  // Supabase Root 2021 CA (overridable via SUPABASE_DB_CA_CERT env var).
  if (isSupabasePooler) {
    const u = new URL(rawUrl)
    const caCert = process.env.SUPABASE_DB_CA_CERT
      ? process.env.SUPABASE_DB_CA_CERT.replace(/\\n/g, '\n')
      : SUPABASE_ROOT_CA_PEM
    u.searchParams.delete('sslmode')
    return {
      connectionString: u.toString(),
      ssl: { ca: caCert, rejectUnauthorized: true },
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
