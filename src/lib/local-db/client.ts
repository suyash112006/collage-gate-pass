import { cookies } from 'next/headers'
import {
  LOCAL_AUTH_COOKIE,
  newLocalId,
  readLocalDb,
  writeLocalDb,
  type LocalDatabase,
  type LocalRow,
} from './store'

type FilterFn = (row: LocalRow) => boolean

type QueryResult<T = unknown> = {
  data: T
  error: { message: string; code?: string } | null
  count: number | null
}

function hydrateRow(db: LocalDatabase, table: string, row: LocalRow, selectCols: string): LocalRow {
  const out: LocalRow = { ...row }

  if (table === 'students' && selectCols.includes('profiles')) {
    const profile = db.profiles.find((p) => p.id === row.user_id) || null
    out.profiles = profile
  }

  if (table === 'tgs' && selectCols.includes('profiles')) {
    const profile = db.profiles.find((p) => p.id === row.user_id) || null
    out.profiles = profile
  }

  if (table === 'gate_passes') {
    if (selectCols.includes('tgs')) {
      const tg = db.tgs.find((t) => t.id === row.tg_id) || null
      out.tgs = tg
        ? {
            ...tg,
            profiles: db.profiles.find((p) => p.id === tg.user_id) || null,
          }
        : null
    }
    if (selectCols.includes('students')) {
      const student = db.students.find((s) => s.id === row.student_id) || null
      out.students = student
        ? {
            ...student,
            profiles: db.profiles.find((p) => p.id === student.user_id) || null,
          }
        : null
    }
  }

  return out
}

function getTableRows(db: LocalDatabase, table: string): LocalRow[] {
  if (table === 'available_tgs') {
    return db.tgs.map((tg) => {
      const profile = db.profiles.find((p) => p.id === tg.user_id)
      return {
        id: tg.id,
        tg_id: tg.id,
        full_name: profile?.full_name || 'Teacher Guardian',
        department: tg.department,
      }
    })
  }
  const rows = db[table as keyof LocalDatabase]
  return Array.isArray(rows) ? (rows as LocalRow[]) : []
}

class LocalQueryBuilder {
  private table: string
  private action: 'select' | 'insert' | 'update' | 'delete' = 'select'
  private selectCols = '*'
  private wantCount = false
  private headOnly = false
  private payload: LocalRow | LocalRow[] | null = null
  private filters: FilterFn[] = []
  private orderBy: { col: string; ascending: boolean } | null = null
  private limitCount: number | null = null
  private mode: 'many' | 'single' | 'maybeSingle' = 'many'

  constructor(table: string) {
    this.table = table
  }

  select(cols = '*', opts?: { count?: 'exact'; head?: boolean }) {
    if (this.action === 'select') {
      this.selectCols = cols
    }
    if (opts?.count === 'exact') this.wantCount = true
    if (opts?.head) this.headOnly = true
    return this
  }

  insert(values: LocalRow | LocalRow[]) {
    this.action = 'insert'
    this.payload = values
    return this
  }

  upsert(values: LocalRow | LocalRow[]) {
    this.action = 'insert'
    this.payload = values
    return this
  }

  update(patch: LocalRow) {
    this.action = 'update'
    this.payload = patch
    return this
  }

  delete() {
    this.action = 'delete'
    return this
  }

  eq(col: string, val: unknown) {
    this.filters.push((row) => row[col] === val)
    return this
  }

  neq(col: string, val: unknown) {
    this.filters.push((row) => row[col] !== val)
    return this
  }

  in(col: string, vals: unknown[]) {
    this.filters.push((row) => vals.includes(row[col]))
    return this
  }

  gte(col: string, val: string | number) {
    this.filters.push((row) => {
      const rv = row[col]
      if (rv === null || rv === undefined) return false
      return String(rv) >= String(val)
    })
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
    return this.execute()
  }

  maybeSingle() {
    this.mode = 'maybeSingle'
    return this.execute()
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected)
  }

  private async execute(): Promise<QueryResult> {
    const db = readLocalDb()
    const tableArr = this.table === 'available_tgs' ? null : (db[this.table as keyof LocalDatabase] as LocalRow[] | undefined)

    if (this.action === 'insert') {
      if (!tableArr || !this.payload) {
        return { data: null, error: { message: `Table ${this.table} is read-only` }, count: null }
      }
      const items = Array.isArray(this.payload) ? this.payload : [this.payload]
      const nowIso = new Date().toISOString()
      const inserted = items.map((item) => {
        const rec: LocalRow = {
          id: (item.id as string) || newLocalId(),
          created_at: (item.created_at as string) || nowIso,
          ...item,
        }
        tableArr.push(rec)
        return rec
      })
      writeLocalDb(db)
      const data = Array.isArray(this.payload) || this.mode === 'many' ? inserted : inserted[0]
      return { data, error: null, count: inserted.length }
    }

    if (this.action === 'update') {
      if (!tableArr || !this.payload) {
        return { data: null, error: { message: `Cannot update table ${this.table}` }, count: null }
      }
      const patch = this.payload as LocalRow
      const updated: LocalRow[] = []
      for (const row of tableArr) {
        if (this.filters.every((fn) => fn(row))) {
          Object.assign(row, patch, { updated_at: new Date().toISOString() })
          updated.push(row)
        }
      }
      writeLocalDb(db)
      if (this.mode === 'single') {
        return { data: updated[0] || null, error: null, count: updated.length }
      }
      return { data: updated, error: null, count: updated.length }
    }

    if (this.action === 'delete') {
      if (!tableArr) {
        return { data: null, error: { message: `Cannot delete from ${this.table}` }, count: null }
      }
      const kept: LocalRow[] = []
      let removed = 0
      for (const row of tableArr) {
        if (this.filters.every((fn) => fn(row))) {
          removed += 1
        } else {
          kept.push(row)
        }
      }
      ;(db as unknown as Record<string, unknown>)[this.table] = kept
      writeLocalDb(db)
      return { data: null, error: null, count: removed }
    }

    // SELECT
    let rows = getTableRows(db, this.table).filter((row) => this.filters.every((fn) => fn(row)))
    const totalCount = rows.length

    if (this.orderBy) {
      const { col, ascending } = this.orderBy
      rows = [...rows].sort((a, b) => {
        const av = String(a[col] ?? '')
        const bv = String(b[col] ?? '')
        return ascending ? av.localeCompare(bv) : bv.localeCompare(av)
      })
    }

    if (this.limitCount !== null) {
      rows = rows.slice(0, this.limitCount)
    }

    if (this.headOnly) {
      return { data: null, error: null, count: this.wantCount ? totalCount : null }
    }

    const hydrated = rows.map((row) => hydrateRow(db, this.table, row, this.selectCols))

    if (this.mode === 'single') {
      if (!hydrated[0]) {
        return { data: null, error: { message: 'Row not found', code: 'PGRST116' }, count: null }
      }
      return { data: hydrated[0], error: null, count: 1 }
    }

    if (this.mode === 'maybeSingle') {
      return { data: hydrated[0] || null, error: null, count: hydrated[0] ? 1 : 0 }
    }

    return {
      data: hydrated,
      error: null,
      count: this.wantCount ? totalCount : null,
    }
  }
}

export async function createLocalSupabaseClient() {
  const cookieStore = await cookies()

  const toAuthUser = (u: LocalDatabase['users'][number]) => ({
    id: u.id,
    email: u.email,
    user_metadata: u.user_metadata,
    app_metadata: { provider: 'email' },
    aud: 'authenticated',
    role: 'authenticated',
  })

  return {
    from: (table: string) => new LocalQueryBuilder(table),
    auth: {
      getUser: async () => {
        const uid = cookieStore.get(LOCAL_AUTH_COOKIE)?.value
        if (!uid) return { data: { user: null }, error: null }
        const db = readLocalDb()
        const user = db.users.find((u) => u.id === uid)
        return { data: { user: user ? toAuthUser(user) : null }, error: null }
      },
      signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
        const db = readLocalDb()
        const normalized = email.trim().toLowerCase()
        const user = db.users.find((u) => u.email.toLowerCase() === normalized && u.password === password)
        if (!user) {
          return {
            data: { user: null, session: null },
            error: { message: 'Invalid login credentials' },
          }
        }
        try {
          cookieStore.set(LOCAL_AUTH_COOKIE, user.id, {
            httpOnly: true,
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 7,
          })
        } catch {
          // ignored in read-only Server Component context
        }
        const authUser = toAuthUser(user)
        return {
          data: {
            user: authUser,
            session: { access_token: 'local-demo', user: authUser },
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
        options?: { data?: { full_name?: string; role?: 'student' | 'tg' } }
      }) => {
        const db = readLocalDb()
        const normalized = email.trim().toLowerCase()
        if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
          return { data: { user: null, session: null }, error: { message: 'User already registered' } }
        }
        const user = {
          id: newLocalId(),
          email: normalized,
          password,
          user_metadata: {
            full_name: options?.data?.full_name || 'Demo User',
            role: options?.data?.role || 'student',
          },
        }
        db.users.push(user)
        writeLocalDb(db)
        const authUser = toAuthUser(user)
        return {
          data: { user: authUser, session: { access_token: 'local-demo', user: authUser } },
          error: null,
        }
      },
      signOut: async () => {
        try {
          cookieStore.delete(LOCAL_AUTH_COOKIE)
        } catch {
          // ignored in read-only context
        }
        return { error: null }
      },
      resetPasswordForEmail: async () => ({ data: {}, error: null }),
    },
  }
}

export function createLocalAdminClient() {
  return {
    from: (table: string) => new LocalQueryBuilder(table),
    auth: {
      admin: {
        createUser: async ({
          email,
          password,
          user_metadata,
        }: {
          email: string
          password: string
          user_metadata?: { full_name?: string; role?: 'student' | 'tg' }
        }) => {
          const db = readLocalDb()
          const user = {
            id: newLocalId(),
            email: email.trim().toLowerCase(),
            password,
            user_metadata: {
              full_name: user_metadata?.full_name || 'Demo User',
              role: user_metadata?.role || 'student',
            },
          }
          db.users.push(user)
          writeLocalDb(db)
          return { data: { user }, error: null }
        },
        deleteUser: async (id: string) => {
          const db = readLocalDb()
          db.users = db.users.filter((u) => u.id !== id)
          writeLocalDb(db)
          return { data: {}, error: null }
        },
        signOut: async (_id?: string, _scope?: string) => {
          return { data: {}, error: null }
        },
      },
    },
  }
}
