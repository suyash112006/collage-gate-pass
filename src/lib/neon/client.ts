import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { dbQuery } from './pool'
import { ensureNeonSchemaAndSeed } from './schema-and-seed'
import {
  NEON_AUTH_COOKIE,
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './auth'

type Row = Record<string, unknown>

const ALLOWED_TABLES = new Set([
  'users',
  'profiles',
  'tgs',
  'hods',
  'guards',
  'students',
  'gate_passes',
  'gate_logs',
  'notifications',
  'push_subscriptions',
])

function assertIdentifier(name: string): string {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    throw new Error(`Invalid SQL identifier: ${name}`)
  }
  return `"${name}"`
}

function assertTable(table: string): string {
  if (!ALLOWED_TABLES.has(table)) {
    throw new Error(`Unsupported table: ${table}`)
  }
  return `public.${assertIdentifier(table)}`
}

interface FilterSpec {
  col: string
  op: 'eq' | 'neq' | 'in' | 'is' | 'gte' | 'lte'
  val: unknown
}

function splitTopLevelSelect(selectStr: string): {
  baseCols: string[]
  relations: Array<{ name: string; innerSelect: string }>
} {
  const parts: string[] = []
  let current = ''
  let depth = 0
  for (const ch of selectStr) {
    if (ch === '(') depth += 1
    if (ch === ')') depth = Math.max(0, depth - 1)
    if (ch === ',' && depth === 0) {
      parts.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  if (current.trim()) parts.push(current.trim())

  const baseCols: string[] = []
  const relations: Array<{ name: string; innerSelect: string }> = []

  for (const part of parts) {
    const match = part.match(/^([a-zA-Z_][a-zA-Z0-9_]*)(?:![a-zA-Z0-9_]+)?\s*\(([\s\S]*)\)$/)
    if (match) {
      relations.push({ name: match[1], innerSelect: match[2].trim() })
    } else if (part === '*') {
      baseCols.push('*')
    } else {
      // Strip optional alias or table prefix if any
      const clean = part.split(':')[0].trim()
      if (clean) baseCols.push(clean)
    }
  }

  return { baseCols, relations }
}

function buildInnerSelectSql(innerSelect: string, requiredCols: string[]): string {
  const { baseCols } = splitTopLevelSelect(innerSelect)
  if (baseCols.length === 0 || baseCols.includes('*')) return '*'
  const colSet = new Set<string>(requiredCols)
  for (const c of baseCols) {
    if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(c)) {
      colSet.add(c)
    } else {
      return '*'
    }
  }
  return Array.from(colSet).map(assertIdentifier).join(', ')
}

async function hydrateRelations(
  table: string,
  rows: Row[],
  selectStr: string
): Promise<Row[]> {
  if (rows.length === 0) return rows
  const { relations } = splitTopLevelSelect(selectStr)
  if (relations.length === 0) return rows

  const out = rows.map((r) => ({ ...r }))

  await Promise.all(relations.map(async (rel) => {
    const { name, innerSelect } = rel

    if (name === 'profiles') {
      const userIds = Array.from(
        new Set(out.map((r) => r.user_id).filter((v): v is string => typeof v === 'string'))
      )
      if (userIds.length > 0) {
        const colsSql = buildInnerSelectSql(innerSelect, ['id'])
        const res = await dbQuery<Row>(
          `SELECT ${colsSql} FROM public.profiles WHERE id = ANY($1::uuid[])`,
          [userIds]
        )
        const byId = new Map(res.rows.map((p: Row) => [p.id as string, p]))
        for (const r of out) {
          r.profiles = r.user_id ? byId.get(r.user_id as string) || null : null
        }
      } else {
        for (const r of out) r.profiles = null
      }
      return
    }

    if (name === 'students') {
      const studentIds = Array.from(
        new Set(out.map((r) => r.student_id).filter((v): v is string => typeof v === 'string'))
      )
      if (studentIds.length > 0) {
        const colsSql = buildInnerSelectSql(innerSelect, ['id', 'user_id', 'tg_id'])
        const res = await dbQuery<Row>(
          `SELECT ${colsSql} FROM public.students WHERE id = ANY($1::uuid[])`,
          [studentIds]
        )
        const hydratedStudents = await hydrateRelations('students', res.rows, innerSelect)
        const byId = new Map(hydratedStudents.map((s) => [s.id as string, s]))
        for (const r of out) {
          r.students = r.student_id ? byId.get(r.student_id as string) || null : null
        }
      } else {
        for (const r of out) r.students = null
      }
      return
    }

    if (name === 'tgs') {
      const tgIds = Array.from(
        new Set(out.map((r) => r.tg_id).filter((v): v is string => typeof v === 'string'))
      )
      if (tgIds.length > 0) {
        const colsSql = buildInnerSelectSql(innerSelect, ['id', 'user_id'])
        const res = await dbQuery<Row>(
          `SELECT ${colsSql} FROM public.tgs WHERE id = ANY($1::uuid[])`,
          [tgIds]
        )
        const hydratedTgs = await hydrateRelations('tgs', res.rows, innerSelect)
        const byId = new Map(hydratedTgs.map((t) => [t.id as string, t]))
        for (const r of out) {
          r.tgs = r.tg_id ? byId.get(r.tg_id as string) || null : null
        }
      } else {
        for (const r of out) r.tgs = null
      }
      return
    }

    if (name === 'hods') {
      const hodIds = Array.from(
        new Set(out.map((r) => r.hod_id).filter((v): v is string => typeof v === 'string'))
      )
      if (hodIds.length > 0) {
        const colsSql = buildInnerSelectSql(innerSelect, ['id', 'user_id'])
        const res = await dbQuery<Row>(
          `SELECT ${colsSql} FROM public.hods WHERE id = ANY($1::uuid[])`,
          [hodIds]
        )
        const hydratedHods = await hydrateRelations('hods', res.rows, innerSelect)
        const byId = new Map(hydratedHods.map((h) => [h.id as string, h]))
        for (const r of out) {
          r.hods = r.hod_id ? byId.get(r.hod_id as string) || null : null
        }
      } else {
        for (const r of out) r.hods = null
      }
      return
    }

    if (name === 'guards') {
      const guardIds = Array.from(
        new Set(out.map((r) => r.guard_id).filter((v): v is string => typeof v === 'string'))
      )
      if (guardIds.length > 0) {
        const colsSql = buildInnerSelectSql(innerSelect, ['id', 'user_id'])
        const res = await dbQuery<Row>(
          `SELECT ${colsSql} FROM public.guards WHERE id = ANY($1::uuid[])`,
          [guardIds]
        )
        const hydratedGuards = await hydrateRelations('guards', res.rows, innerSelect)
        const byId = new Map(hydratedGuards.map((g) => [g.id as string, g]))
        for (const r of out) {
          r.guards = r.guard_id ? byId.get(r.guard_id as string) || null : null
        }
      } else {
        for (const r of out) r.guards = null
      }
      return
    }

    if (name === 'gate_passes') {
      if (table === 'students') {
        const studentIds = out.map((r) => r.id).filter((v): v is string => typeof v === 'string')
        if (studentIds.length > 0) {
          const colsSql = buildInnerSelectSql(innerSelect, ['id', 'student_id'])
          const res = await dbQuery<Row>(
            `SELECT ${colsSql} FROM public.gate_passes WHERE student_id = ANY($1::uuid[])`,
            [studentIds]
          )
          const hydrated = await hydrateRelations('gate_passes', res.rows, innerSelect)
          const grouped = new Map<string, Row[]>()
          for (const gp of hydrated) {
            const sid = gp.student_id as string
            const list = grouped.get(sid) || []
            list.push(gp)
            grouped.set(sid, list)
          }
          for (const r of out) {
            r.gate_passes = grouped.get(r.id as string) || []
          }
        } else {
          for (const r of out) r.gate_passes = []
        }
      } else {
        const passIds = Array.from(
          new Set(out.map((r) => r.gate_pass_id).filter((v): v is string => typeof v === 'string'))
        )
        if (passIds.length > 0) {
          const colsSql = buildInnerSelectSql(innerSelect, ['id'])
          const res = await dbQuery<Row>(
            `SELECT ${colsSql} FROM public.gate_passes WHERE id = ANY($1::uuid[])`,
            [passIds]
          )
          const hydrated = await hydrateRelations('gate_passes', res.rows, innerSelect)
          const byId = new Map(hydrated.map((gp) => [gp.id as string, gp]))
          for (const r of out) {
            r.gate_passes = r.gate_pass_id ? byId.get(r.gate_pass_id as string) || null : null
          }
        } else {
          for (const r of out) r.gate_passes = null
        }
      }
    }
  }))

  return out
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type QueryResponse = { data: any; error: any; count?: number | null }

export class NeonQueryBuilder implements PromiseLike<QueryResponse> {
  private table: string
  private action: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select'
  private selectCols = '*'
  private wantCount = false
  private headOnly = false
  private filters: FilterSpec[] = []
  private orderBy: { col: string; ascending: boolean } | null = null
  private limitCount: number | null = null
  private mode: 'many' | 'single' | 'maybeSingle' = 'many'
  private payload: unknown = null
  private conflictCol: string | null = null
  private returnRowsAfterWrite = false

  constructor(table: string) {
    this.table = table
  }

  select(cols = '*', opts?: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean }) {
    if (this.action === 'insert' || this.action === 'update' || this.action === 'upsert') {
      this.returnRowsAfterWrite = true
      this.selectCols = cols
      return this
    }
    this.action = 'select'
    this.selectCols = cols
    if (opts?.count) this.wantCount = true
    if (opts?.head) this.headOnly = true
    return this
  }

  insert(payload: Row | Row[]) {
    this.action = 'insert'
    this.payload = payload
    return this
  }

  update(patch: Row) {
    this.action = 'update'
    this.payload = patch
    return this
  }

  upsert(payload: Row | Row[], opts?: { onConflict?: string }) {
    this.action = 'upsert'
    this.payload = payload
    this.conflictCol = opts?.onConflict || null
    return this
  }

  delete() {
    this.action = 'delete'
    return this
  }

  eq(col: string, val: unknown) {
    this.filters.push({ col, op: 'eq', val })
    return this
  }

  neq(col: string, val: unknown) {
    this.filters.push({ col, op: 'neq', val })
    return this
  }

  in(col: string, vals: unknown[]) {
    this.filters.push({ col, op: 'in', val: vals })
    return this
  }

  is(col: string, val: unknown) {
    this.filters.push({ col, op: 'is', val })
    return this
  }

  gte(col: string, val: unknown) {
    this.filters.push({ col, op: 'gte', val })
    return this
  }

  lte(col: string, val: unknown) {
    this.filters.push({ col, op: 'lte', val })
    return this
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderBy = { col, ascending: opts?.ascending !== false }
    return this
  }

  limit(n: number) {
    this.limitCount = n
    return this
  }

  single() {
    this.mode = 'single'
    return this
  }

  maybeSingle() {
    this.mode = 'maybeSingle'
    return this
  }

  then<TResult1 = QueryResponse, TResult2 = never>(
    onfulfilled?: ((value: QueryResponse) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected)
  }

  private buildWhere(startIndex = 1): { clause: string; params: unknown[] } {
    if (this.filters.length === 0) return { clause: '', params: [] }
    const parts: string[] = []
    const params: unknown[] = []
    let idx = startIndex

    for (const f of this.filters) {
      const colSql = assertIdentifier(f.col)
      if (f.op === 'eq') {
        if (f.val === null) {
          parts.push(`${colSql} IS NULL`)
        } else {
          parts.push(`${colSql} = $${idx++}`)
          params.push(f.val)
        }
      } else if (f.op === 'neq') {
        if (f.val === null) {
          parts.push(`${colSql} IS NOT NULL`)
        } else {
          parts.push(`${colSql} IS DISTINCT FROM $${idx++}`)
          params.push(f.val)
        }
      } else if (f.op === 'is') {
        if (f.val === null) parts.push(`${colSql} IS NULL`)
        else if (f.val === true) parts.push(`${colSql} IS TRUE`)
        else if (f.val === false) parts.push(`${colSql} IS FALSE`)
        else {
          parts.push(`${colSql} IS NOT DISTINCT FROM $${idx++}`)
          params.push(f.val)
        }
      } else if (f.op === 'in') {
        const arr = Array.isArray(f.val) ? f.val : []
        if (arr.length === 0) {
          parts.push('FALSE')
        } else {
          parts.push(`${colSql} = ANY($${idx++})`)
          params.push(arr)
        }
      } else if (f.op === 'gte') {
        parts.push(`${colSql} >= $${idx++}`)
        params.push(f.val)
      } else if (f.op === 'lte') {
        parts.push(`${colSql} <= $${idx++}`)
        params.push(f.val)
      }
    }

    return {
      clause: parts.length > 0 ? `WHERE ${parts.join(' AND ')}` : '',
      params,
    }
  }

  private async execute(): Promise<QueryResponse> {
    try {
      await ensureNeonSchemaAndSeed()
      const tableSql = assertTable(this.table)

      if (this.action === 'insert') {
        const items = (Array.isArray(this.payload) ? this.payload : [this.payload]) as Row[]
        const inserted: Row[] = []
        for (const item of items) {
          const entries = Object.entries(item).filter(([, v]) => v !== undefined)
          const cols = entries.map(([k]) => assertIdentifier(k))
          const placeholders = entries.map((_, i) => `$${i + 1}`)
          const vals = entries.map(([, v]) => v)
          const sql = `INSERT INTO ${tableSql} (${cols.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`
          const res = await dbQuery<Row>(sql, vals)
          if (res.rows[0]) inserted.push(res.rows[0])
        }
        const hydrated = this.returnRowsAfterWrite
          ? await hydrateRelations(this.table, inserted, this.selectCols)
          : inserted
        if (this.mode === 'single') return { data: hydrated[0] || null, error: null, count: hydrated.length }
        if (this.mode === 'maybeSingle') return { data: hydrated[0] || null, error: null, count: hydrated.length }
        return { data: hydrated, error: null, count: hydrated.length }
      }

      if (this.action === 'upsert') {
        const items = (Array.isArray(this.payload) ? this.payload : [this.payload]) as Row[]
        const conflictCols = (this.conflictCol || 'id')
          .split(',')
          .map((c) => assertIdentifier(c.trim()))
          .join(', ')
        const upserted: Row[] = []

        for (const item of items) {
          const entries = Object.entries(item).filter(([, v]) => v !== undefined)
          const cols = entries.map(([k]) => assertIdentifier(k))
          const placeholders = entries.map((_, i) => `$${i + 1}`)
          const vals = entries.map(([, v]) => v)
          const updates = entries
            .filter(([k]) => k !== 'id')
            .map(([k]) => `${assertIdentifier(k)} = EXCLUDED.${assertIdentifier(k)}`)
          const sql = `INSERT INTO ${tableSql} (${cols.join(', ')}) VALUES (${placeholders.join(', ')})
            ON CONFLICT (${conflictCols}) DO UPDATE SET ${updates.join(', ')} RETURNING *`
          const res = await dbQuery<Row>(sql, vals)
          if (res.rows[0]) upserted.push(res.rows[0])
        }
        if (this.mode === 'single') return { data: upserted[0] || null, error: null, count: upserted.length }
        return { data: upserted, error: null, count: upserted.length }
      }

      if (this.action === 'update') {
        const patch = { ...(this.payload as Row) }
        const entries = Object.entries(patch).filter(([, v]) => v !== undefined)
        const setParts = entries.map(([k], i) => `${assertIdentifier(k)} = $${i + 1}`)
        const setVals = entries.map(([, v]) => v)

        if (this.table !== 'notifications' && this.table !== 'gate_logs' && !('updated_at' in patch)) {
          setParts.push(`"updated_at" = now()`)
        }

        const { clause, params } = this.buildWhere(setVals.length + 1)
        const sql = `UPDATE ${tableSql} SET ${setParts.join(', ')} ${clause} RETURNING *`
        const res = await dbQuery<Row>(sql, [...setVals, ...params])
        const hydrated = this.returnRowsAfterWrite
          ? await hydrateRelations(this.table, res.rows, this.selectCols)
          : res.rows
        if (this.mode === 'single') return { data: hydrated[0] || null, error: null, count: hydrated.length }
        return { data: hydrated, error: null, count: hydrated.length }
      }

      if (this.action === 'delete') {
        const { clause, params } = this.buildWhere(1)
        const sql = `DELETE FROM ${tableSql} ${clause}`
        const res = await dbQuery(sql, params)
        return { data: null, error: null, count: res.rowCount ?? 0 }
      }

      // SELECT
      const { clause, params } = this.buildWhere(1)
      if (this.headOnly) {
        const countRes = await dbQuery<{ cnt: string }>(
          `SELECT COUNT(*)::text AS cnt FROM ${tableSql} ${clause}`,
          params
        )
        const total = Number(countRes.rows[0]?.cnt || '0')
        return { data: null, error: null, count: this.wantCount ? total : null }
      }

      let orderSql = ''
      if (this.orderBy) {
        orderSql = `ORDER BY ${assertIdentifier(this.orderBy.col)} ${this.orderBy.ascending ? 'ASC' : 'DESC'}`
      }
      let limitSql = ''
      const finalParams = [...params]
      if (this.limitCount !== null) {
        limitSql = `LIMIT $${finalParams.length + 1}`
        finalParams.push(this.limitCount)
      }

      const { baseCols, relations } = splitTopLevelSelect(this.selectCols)
      const colSet = new Set<string>()
      let useStar = baseCols.length === 0 || baseCols.includes('*')
      if (!useStar) {
        for (const c of baseCols) {
          if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(c)) {
            colSet.add(c)
          } else {
            useStar = true
            break
          }
        }
      }
      if (!useStar && relations.length > 0) {
        for (const rel of relations) {
          if (rel.name === 'profiles') colSet.add('user_id')
          else if (rel.name === 'students') colSet.add('student_id')
          else if (rel.name === 'tgs') colSet.add('tg_id')
          else if (rel.name === 'hods') colSet.add('hod_id')
          else if (rel.name === 'guards') colSet.add('guard_id')
          else if (rel.name === 'gate_passes') {
            if (this.table === 'students') colSet.add('id')
            else colSet.add('gate_pass_id')
          }
        }
      }
      const selectSql = useStar ? '*' : Array.from(colSet).map(assertIdentifier).join(', ')

      const sql = `SELECT ${selectSql} FROM ${tableSql} ${clause} ${orderSql} ${limitSql}`
      const res = await dbQuery<Row>(sql, finalParams)
      const hydrated = await hydrateRelations(this.table, res.rows, this.selectCols)

      let totalCount: number | null = null
      if (this.wantCount) {
        if (this.limitCount === null) {
          totalCount = hydrated.length
        } else {
          const countRes = await dbQuery<{ cnt: string }>(
            `SELECT COUNT(*)::text AS cnt FROM ${tableSql} ${clause}`,
            params
          )
          totalCount = Number(countRes.rows[0]?.cnt || '0')
        }
      }

      if (this.mode === 'single') {
        if (!hydrated[0]) {
          return { data: null, error: { message: 'Row not found', code: 'PGRST116' }, count: null }
        }
        return { data: hydrated[0], error: null, count: 1 }
      }

      if (this.mode === 'maybeSingle') {
        return { data: hydrated[0] || null, error: null, count: hydrated[0] ? 1 : 0 }
      }

      return { data: hydrated, error: null, count: totalCount }
    } catch (err) {
      const e = err as { message?: string; code?: string; detail?: string; hint?: string }
      return {
        data: null,
        error: {
          message: e?.message || 'Database error',
          code: e?.code,
          details: e?.detail,
          hint: e?.hint,
        },
        count: null,
      }
    }
  }
}

function toAuthUser(u: { id: string; email: string; full_name: string; role: string }) {
  return {
    id: u.id,
    email: u.email,
    email_confirmed_at: new Date().toISOString(),
    user_metadata: {
      full_name: u.full_name,
      role: u.role,
    },
    app_metadata: { provider: 'email' },
    aud: 'authenticated',
    role: 'authenticated',
  }
}

export async function createNeonClient() {
  const cookieStore = await cookies()

  return {
    from: (table: string) => new NeonQueryBuilder(table),
    auth: {
      getUser: async () => {
        const token = cookieStore.get(NEON_AUTH_COOKIE)?.value
        const session = verifySessionToken(token)
        if (!session) return { data: { user: null }, error: null }

        // Verify user still exists and token_version has not been revoked
        const res = await dbQuery<{
          id: string
          email: string
          full_name: string
          role: string
          token_version: number
        }>(
          'SELECT id, email, full_name, role, COALESCE(token_version, 0) AS token_version FROM public.users WHERE id = $1 LIMIT 1',
          [session.uid]
        )
        const user = res.rows[0]
        if (!user) return { data: { user: null }, error: null }
        if ((session.tv ?? 0) !== Number(user.token_version ?? 0)) {
          return { data: { user: null }, error: null }
        }
        return { data: { user: toAuthUser(user) }, error: null }
      },

      signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
        await ensureNeonSchemaAndSeed()
        const normalized = email.trim().toLowerCase()
        const res = await dbQuery<{
          id: string
          email: string
          password_hash: string
          full_name: string
          role: 'student' | 'tg' | 'hod' | 'guard'
          token_version: number
        }>(
          'SELECT id, email, password_hash, full_name, role, COALESCE(token_version, 0) AS token_version FROM public.users WHERE LOWER(email) = $1 LIMIT 1',
          [normalized]
        )
        const user = res.rows[0]
        if (!user || !verifyPassword(password, user.password_hash)) {
          return {
            data: { user: null, session: null },
            error: { message: 'Invalid login credentials' },
          }
        }

        const token = signSessionToken(
          user.id,
          user.role,
          user.email,
          user.full_name,
          60 * 60 * 24 * 7,
          Number(user.token_version ?? 0)
        )
        try {
          cookieStore.set(NEON_AUTH_COOKIE, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 7,
          })
        } catch {
          // ignore in non-mutable contexts
        }

        const authUser = toAuthUser(user)
        return {
          data: {
            user: authUser,
            session: { access_token: token, user: authUser },
          },
          error: null,
        }
      },

      signUp: async ({
        email,
        password,
        options,
      }: {
        email: string
        password: string
        options?: { data?: { full_name?: string; role?: 'student' | 'tg' | 'hod' | 'guard' } }
      }) => {
        await ensureNeonSchemaAndSeed()
        const normalized = email.trim().toLowerCase()
        const existing = await dbQuery<{ id: string }>(
          'SELECT id FROM public.users WHERE LOWER(email) = $1 LIMIT 1',
          [normalized]
        )
        if (existing.rows[0]) {
          return { data: { user: null, session: null }, error: { message: 'User already registered' } }
        }

        const id = crypto.randomUUID()
        const role = options?.data?.role || 'student'
        const fullName = options?.data?.full_name || 'CollegePass User'
        const passwordHash = hashPassword(password)

        await dbQuery(
          `INSERT INTO public.users (id, email, password_hash, role, full_name, token_version)
           VALUES ($1, $2, $3, $4, $5, 0)`,
          [id, normalized, passwordHash, role, fullName]
        )

        const token = signSessionToken(id, role, normalized, fullName, 60 * 60 * 24 * 7, 0)
        try {
          cookieStore.set(NEON_AUTH_COOKIE, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 7,
          })
        } catch {
          // ignore
        }

        const authUser = toAuthUser({ id, email: normalized, full_name: fullName, role })
        return {
          data: {
            user: authUser,
            session: { access_token: token, user: authUser },
          },
          error: null,
        }
      },

      signOut: async () => {
        try {
          const token = cookieStore.get(NEON_AUTH_COOKIE)?.value
          const session = verifySessionToken(token)
          if (session?.uid) {
            await dbQuery(
              'UPDATE public.users SET token_version = COALESCE(token_version, 0) + 1, updated_at = now() WHERE id = $1',
              [session.uid]
            )
          }
          cookieStore.delete(NEON_AUTH_COOKIE)
        } catch {
          // ignore
        }
        return { error: null }
      },

      resetPasswordForEmail: async (
        _email: string,
        _options?: { redirectTo?: string }
      ): Promise<{ data: Record<string, unknown>; error: { message: string } | null }> => {
        return {
          data: {},
          error: {
            message:
              'Email password reset is not configured on this server. Please contact your Teacher Guardian or HOD administrator.',
          },
        }
      },

      updateUser: async ({ password, email }: { password?: string; email?: string }) => {
        await ensureNeonSchemaAndSeed()
        const token = cookieStore.get(NEON_AUTH_COOKIE)?.value
        const session = verifySessionToken(token)
        if (!session) return { data: { user: null }, error: { message: 'Not authenticated' } }

        if (password) {
          await dbQuery(
            'UPDATE public.users SET password_hash = $1, token_version = COALESCE(token_version, 0) + 1, updated_at = now() WHERE id = $2',
            [hashPassword(password), session.uid]
          )
        }
        if (email) {
          await dbQuery(
            'UPDATE public.users SET email = $1, updated_at = now() WHERE id = $2',
            [email.trim().toLowerCase(), session.uid]
          )
        }
        const res = await dbQuery<{
          id: string
          email: string
          full_name: string
          role: string
        }>('SELECT id, email, full_name, role FROM public.users WHERE id = $1 LIMIT 1', [session.uid])
        return { data: { user: res.rows[0] ? toAuthUser(res.rows[0]) : null }, error: null }
      },
    },
  }
}

export function createNeonAdminClient() {
  return {
    from: (table: string) => new NeonQueryBuilder(table),
    auth: {
      admin: {
        createUser: async ({
          email,
          password,
          email_confirm: _emailConfirm,
          user_metadata,
        }: {
          email: string
          password: string
          email_confirm?: boolean
          user_metadata?: { full_name?: string; role?: 'student' | 'tg' | 'hod' | 'guard' }
        }) => {
          await ensureNeonSchemaAndSeed()
          const normalized = email.trim().toLowerCase()
          const existing = await dbQuery<{ id: string }>(
            'SELECT id FROM public.users WHERE LOWER(email) = $1 LIMIT 1',
            [normalized]
          )
          if (existing.rows[0]) {
            return { data: { user: null }, error: { message: 'User with this email already exists' } }
          }

          const id = crypto.randomUUID()
          const role = user_metadata?.role || 'student'
          const fullName = user_metadata?.full_name || 'CollegePass User'
          const passwordHash = hashPassword(password)

          await dbQuery(
            `INSERT INTO public.users (id, email, password_hash, role, full_name)
             VALUES ($1, $2, $3, $4, $5)`,
            [id, normalized, passwordHash, role, fullName]
          )

          return {
            data: { user: toAuthUser({ id, email: normalized, full_name: fullName, role }) },
            error: null,
          }
        },
        deleteUser: async (id: string) => {
          await ensureNeonSchemaAndSeed()
          await dbQuery('DELETE FROM public.users WHERE id = $1', [id])
          return { data: {}, error: null }
        },
        signOut: async (id?: string, _scope?: string) => {
          if (id) {
            await dbQuery(
              'UPDATE public.users SET token_version = COALESCE(token_version, 0) + 1, updated_at = now() WHERE id = $1',
              [id]
            )
          }
          return { data: {}, error: null }
        },
      },
    },
  }
}
