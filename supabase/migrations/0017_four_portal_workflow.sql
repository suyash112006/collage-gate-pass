-- 0017_four_portal_workflow.sql
-- Upgrades CollegePass from 2 roles (student, tg) to 4 roles (student, tg, hod, guard)
-- with 12 workflow statuses, HOD authorization, QR token issuance, and Gate Guard audit logs.

-- 1. Expand profiles.role constraint
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('student', 'tg', 'hod', 'guard'));

-- 2. Create HODs table
CREATE TABLE IF NOT EXISTS public.hods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  hod_id TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.hods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "HODs can view own record" ON public.hods
  FOR SELECT USING (auth.uid() = user_id);

-- 3. Create Guards table
CREATE TABLE IF NOT EXISTS public.guards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  guard_id TEXT NOT NULL UNIQUE,
  gate_name TEXT NOT NULL DEFAULT 'Main Campus Gate',
  shift TEXT NOT NULL DEFAULT 'Day Shift',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.guards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Guards can view own record" ON public.guards
  FOR SELECT USING (auth.uid() = user_id);

-- 4. Extend gate_passes columns and 12-status check constraint
ALTER TABLE public.gate_passes
  ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES public.hods(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS hod_remark TEXT,
  ADD COLUMN IF NOT EXISTS tg_reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS hod_reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS qr_token TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS qr_generated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS entry_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS return_at TIMESTAMPTZ;

ALTER TABLE public.gate_passes DROP CONSTRAINT IF EXISTS gate_passes_status_check;
ALTER TABLE public.gate_passes
  ADD CONSTRAINT gate_passes_status_check CHECK (
    status IN (
      'pending', 'approved', 'declined',
      'PENDING_TG', 'TG_APPROVED', 'TG_REJECTED',
      'PENDING_HOD', 'HOD_APPROVED', 'HOD_REJECTED',
      'QR_GENERATED', 'ENTRY_APPROVED', 'OUTSIDE_CAMPUS',
      'RETURN_APPROVED', 'COMPLETED', 'EXPIRED'
    )
  );

-- 5. Create Gate Guard verification & audit logs table
CREATE TABLE IF NOT EXISTS public.gate_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gate_pass_id UUID NOT NULL REFERENCES public.gate_passes(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('ENTRY_APPROVED', 'ENTRY_DECLINED', 'RETURN_APPROVED', 'SCAN_CHECK')),
  verification_result TEXT NOT NULL CHECK (verification_result IN ('VALID', 'PENDING', 'REJECTED', 'EXPIRED', 'ALREADY_USED')),
  remarks TEXT,
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.gate_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Guards can insert and view gate logs" ON public.gate_logs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'guard')
  );

CREATE POLICY "HODs and TGs can view gate logs" ON public.gate_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('hod', 'tg'))
  );

-- 6. RLS policies for HOD and Guard access to gate_passes & students
CREATE POLICY "HODs can view and update department gate passes" ON public.gate_passes
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'hod')
  );

CREATE POLICY "Guards can view and verify gate passes" ON public.gate_passes
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'guard')
  );

-- 7. Update insert/update protection triggers for multi-role workflow
CREATE OR REPLACE FUNCTION public.protect_gate_pass_insert()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status NOT IN ('pending', 'PENDING_TG') THEN
    RAISE EXCEPTION 'New gate passes must start in PENDING_TG status.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.protect_gate_pass_update()
RETURNS TRIGGER AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id = auth.uid();

  IF v_role = 'tg' THEN
    IF NEW.status NOT IN ('TG_APPROVED', 'PENDING_HOD', 'TG_REJECTED', 'approved', 'declined') THEN
      RAISE EXCEPTION 'Invalid status transition for Teacher Guardian.';
    END IF;
  ELSIF v_role = 'hod' THEN
    IF NEW.status NOT IN ('HOD_APPROVED', 'QR_GENERATED', 'HOD_REJECTED') THEN
      RAISE EXCEPTION 'Invalid status transition for HOD.';
    END IF;
  ELSIF v_role = 'guard' THEN
    IF NEW.status NOT IN ('ENTRY_APPROVED', 'OUTSIDE_CAMPUS', 'RETURN_APPROVED', 'COMPLETED', 'EXPIRED') THEN
      RAISE EXCEPTION 'Invalid status transition for Gate Guard.';
    END IF;
  ELSE
    RAISE EXCEPTION 'Unauthorized role for gate pass updates.';
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
