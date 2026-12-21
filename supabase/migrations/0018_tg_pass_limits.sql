-- 0018_tg_pass_limits.sql
-- Adds configurable per-month and per-semester student gate pass limits on public.tgs.

ALTER TABLE public.tgs
  ADD COLUMN IF NOT EXISTS monthly_pass_limit INTEGER NOT NULL DEFAULT 5 CHECK (monthly_pass_limit >= 0),
  ADD COLUMN IF NOT EXISTS semester_pass_limit INTEGER NOT NULL DEFAULT 20 CHECK (semester_pass_limit >= 0);
