import { Pool, type QueryResult, type QueryResultRow } from 'pg'

declare global {
  var __neonPool: Pool | undefined
}

function getConnectionString(): string {
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not set')
  }
  return url
}

export function getPool(): Pool {
  if (!globalThis.__neonPool) {
    globalThis.__neonPool = new Pool({
      connectionString: getConnectionString(),
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    })
  }
  return globalThis.__neonPool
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
