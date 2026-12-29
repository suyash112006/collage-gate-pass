import { dbQuery } from './pool'
import { hashPassword } from './auth'
import { readLocalDb } from '@/lib/local-db/store'

declare global {
  var __neonSchemaReadyPromise: Promise<void> | undefined
}

const SCHEMA_SQL = `
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'tg', 'hod', 'guard')),
  full_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('student', 'tg', 'hod', 'guard')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tgs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  teacher_id TEXT UNIQUE NOT NULL,
  department TEXT NOT NULL,
  monthly_pass_limit INTEGER NOT NULL DEFAULT 5,
  semester_pass_limit INTEGER NOT NULL DEFAULT 20,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.hods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  hod_id TEXT UNIQUE NOT NULL,
  department TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.guards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  guard_id TEXT UNIQUE NOT NULL,
  gate_name TEXT NOT NULL,
  shift TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  tg_id UUID REFERENCES public.tgs(id) ON DELETE SET NULL,
  student_id TEXT UNIQUE NOT NULL,
  roll_no TEXT NOT NULL,
  department TEXT NOT NULL,
  year TEXT NOT NULL,
  division TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'UNDER_REVIEW',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gate_passes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  tg_id UUID NOT NULL REFERENCES public.tgs(id) ON DELETE CASCADE,
  hod_id UUID REFERENCES public.hods(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  destination TEXT NOT NULL,
  pass_date TEXT NOT NULL,
  return_date TEXT NOT NULL,
  leaving_time TEXT NOT NULL,
  expected_return_time TEXT NOT NULL,
  additional_info TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING_TG',
  tg_remark TEXT,
  hod_remark TEXT,
  tg_reviewed_at TIMESTAMPTZ,
  hod_reviewed_at TIMESTAMPTZ,
  qr_token TEXT,
  qr_generated_at TIMESTAMPTZ,
  entry_at TIMESTAMPTZ,
  return_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gate_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gate_pass_id UUID NOT NULL REFERENCES public.gate_passes(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  verification_result TEXT NOT NULL,
  remarks TEXT,
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  gate_pass_id UUID REFERENCES public.gate_passes(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_students_user_id ON public.students(user_id);
CREATE INDEX IF NOT EXISTS idx_students_tg_id ON public.students(tg_id);
CREATE INDEX IF NOT EXISTS idx_gate_passes_student_id ON public.gate_passes(student_id);
CREATE INDEX IF NOT EXISTS idx_gate_passes_tg_id ON public.gate_passes(tg_id);
CREATE INDEX IF NOT EXISTS idx_gate_passes_status ON public.gate_passes(status);
CREATE INDEX IF NOT EXISTS idx_gate_passes_qr_token ON public.gate_passes(qr_token);
CREATE INDEX IF NOT EXISTS idx_gate_passes_created_at_desc ON public.gate_passes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gate_passes_student_created ON public.gate_passes(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gate_passes_tg_status_created ON public.gate_passes(tg_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON public.notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gate_logs_gate_pass_id ON public.gate_logs(gate_pass_id);
`

async function initSchemaAndSeed(): Promise<void> {
  try {
    const fastCheck = await dbQuery<{ ok: number }>('SELECT 1 AS ok FROM public.users LIMIT 1')
    if (fastCheck.rows.length > 0) return
  } catch {
    // Table does not exist yet — run full schema & seed below
  }

  await dbQuery(SCHEMA_SQL)

  const countRes = await dbQuery<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM public.users')
  const count = Number(countRes.rows[0]?.cnt || '0')
  if (count > 0) return

  const seed = readLocalDb()

  for (const u of seed.users) {
    await dbQuery(
      `INSERT INTO public.users (id, email, password_hash, role, full_name)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO NOTHING`,
      [
        u.id,
        u.email.trim().toLowerCase(),
        hashPassword(u.password),
        u.user_metadata.role,
        u.user_metadata.full_name,
      ]
    )
  }

  for (const p of seed.profiles) {
    await dbQuery(
      `INSERT INTO public.profiles (id, email, full_name, phone, role)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO NOTHING`,
      [p.id, p.email.trim().toLowerCase(), p.full_name, p.phone ?? null, p.role]
    )
  }

  for (const tg of seed.tgs) {
    await dbQuery(
      `INSERT INTO public.tgs (id, user_id, teacher_id, department, monthly_pass_limit, semester_pass_limit, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO NOTHING`,
      [
        tg.id,
        tg.user_id,
        tg.teacher_id,
        tg.department,
        tg.monthly_pass_limit ?? 5,
        tg.semester_pass_limit ?? 20,
        tg.created_at,
      ]
    )
  }

  for (const hod of seed.hods) {
    await dbQuery(
      `INSERT INTO public.hods (id, user_id, hod_id, department, created_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO NOTHING`,
      [hod.id, hod.user_id, hod.hod_id, hod.department, hod.created_at]
    )
  }

  for (const guard of seed.guards) {
    await dbQuery(
      `INSERT INTO public.guards (id, user_id, guard_id, gate_name, shift, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO NOTHING`,
      [guard.id, guard.user_id, guard.guard_id, guard.gate_name, guard.shift, guard.created_at]
    )
  }

  for (const s of seed.students) {
    await dbQuery(
      `INSERT INTO public.students (id, user_id, tg_id, student_id, roll_no, department, year, division, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO NOTHING`,
      [
        s.id,
        s.user_id,
        s.tg_id,
        s.student_id,
        s.roll_no,
        s.department,
        s.year,
        s.division,
        s.status,
        s.created_at,
      ]
    )
  }

  for (const gp of seed.gate_passes) {
    await dbQuery(
      `INSERT INTO public.gate_passes (
         id, student_id, tg_id, hod_id, reason, destination, pass_date, return_date,
         leaving_time, expected_return_time, additional_info, status, tg_remark, hod_remark,
         tg_reviewed_at, hod_reviewed_at, qr_token, qr_generated_at, entry_at, return_at,
         created_at, updated_at
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
       ON CONFLICT (id) DO NOTHING`,
      [
        gp.id,
        gp.student_id,
        gp.tg_id,
        gp.hod_id ?? null,
        gp.reason,
        gp.destination,
        gp.pass_date,
        gp.return_date,
        gp.leaving_time,
        gp.expected_return_time,
        gp.additional_info ?? null,
        gp.status,
        gp.tg_remark ?? null,
        gp.hod_remark ?? null,
        gp.tg_reviewed_at ?? null,
        gp.hod_reviewed_at ?? null,
        gp.qr_token ?? null,
        gp.qr_generated_at ?? null,
        gp.entry_at ?? null,
        gp.return_at ?? null,
        gp.created_at,
        gp.updated_at,
      ]
    )
  }

  for (const gl of seed.gate_logs) {
    await dbQuery(
      `INSERT INTO public.gate_logs (id, gate_pass_id, student_id, guard_id, action, verification_result, remarks, scanned_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO NOTHING`,
      [gl.id, gl.gate_pass_id, gl.student_id, gl.guard_id, gl.action, gl.verification_result, gl.remarks ?? null, gl.scanned_at]
    )
  }

  for (const n of seed.notifications) {
    await dbQuery(
      `INSERT INTO public.notifications (id, user_id, student_id, gate_pass_id, type, title, message, is_read, read_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO NOTHING`,
      [
        n.id,
        n.user_id,
        n.student_id ?? null,
        n.gate_pass_id ?? null,
        n.type,
        n.title,
        n.message,
        n.is_read,
        n.read_at ?? null,
        n.created_at,
      ]
    )
  }
}

export async function ensureNeonSchemaAndSeed(): Promise<void> {
  if (!globalThis.__neonSchemaReadyPromise) {
    globalThis.__neonSchemaReadyPromise = initSchemaAndSeed().catch((err) => {
      globalThis.__neonSchemaReadyPromise = undefined
      throw err
    })
  }
  return globalThis.__neonSchemaReadyPromise
}
