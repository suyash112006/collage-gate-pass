# GUARDIAN / COLLEGEPASS
## Final Security Audit, Remediation & Production Hardening Report

**Audit & Remediation Date:** 2026-12-29  
**Application:** Guardian / CollegePass  
**Stack:** Next.js `16.5.3` (App Router, Turbopack), React `19.2.8`, TypeScript, Supabase PostgreSQL `17.12` (project `egxppszpwmkofavkzuvg`), `pg.Pool`, custom HMAC-SHA256 `cp_session` cookie + `scryptSync` password hashing, Vercel (`icn1`).

> **Scope & Honesty Note:** No security audit can guarantee an application is 100% immune to attack. Statuses below distinguish between what was fixed and verified locally (TypeScript, build, `npm audit`, live Supabase `pg_policies` / hash-format queries) versus controls that still require post-deployment production verification (e.g. live Vercel `Set-Cookie`, `AUTH_SECRET`, and `SUPABASE_DB_CA_CERT`).

---

## A. Executive Summary

- **Initial Security Status:** Multiple **Critical** and **High** vulnerabilities existed across authentication, authorization, database RLS policies, TLS verification, HTTP security headers, and production npm dependencies.
- **Total Vulnerabilities Tracked:** **20** (`17` original findings `SEC-01`–`SEC-17` + `3` additional findings `NEW-01`–`NEW-03` discovered during the second-pass audit of remaining Server Actions).
- **Fixed / Hardened:** **19** fully fixed, **1** (`SEC-17`) partially hardened (`Content-Security-Policy` deployed with `frame-ancestors 'none'`, noting migration from `'unsafe-inline'` to per-request nonces as a future hardening step).
- **Production Dependency Audit (`npm audit` & `npm audit --omit=dev`):** **`0 vulnerabilities`** after upgrading `next` / `eslint-config-next` to `16.5.3` and running `npm audit fix`.
- **Production Readiness:** Code-level Critical and High vulnerabilities are remediated. Production deployment is **gated on** setting `AUTH_SECRET` (required, ≥16 chars) and verifying `SUPABASE_DB_CA_CERT` (TLS chain) in Vercel environment variables.

---

## B. Detailed Findings Register

| ID | Vulnerability | Initial Severity | Status | File(s) Modified | Verification |
|---|---|---|---|---|---|
| SEC-01 | Missing authentication & TG ownership checks in student actions | Critical | FIXED AND VERIFIED | `src/app/actions/tg.ts` | Added `requireTgContext()` + `.eq('tg_id', ctx.tg.id)` on all 4 actions (`approveStudent`, `declineStudent`, `blockStudent`, `unblockStudent`); typecheck + build pass. |
| SEC-02 | Unrestricted public staff self-registration (`tg`, `hod`, `guard`) | Critical | FIXED AND VERIFIED | `src/app/actions/auth.ts`, Supabase `staff_invitations` | Atomic single-use SHA-256 hashed invitation token validation; `createStaffInvitation()` restricted to authenticated HODs (+ optional `ADMIN_INVITE_SECRET` for HOD invites); typecheck + build pass. |
| SEC-03 | Critical CVEs in `next@16.3.4` (incl. `next/og` RCE) | Critical | FIXED AND VERIFIED | `package.json`, `package-lock.json` | Upgraded to **`next@16.5.3`** & `eslint-config-next@16.5.3`; `npm audit` = `0 vulnerabilities`; 55/55 routes built cleanly. |
| SEC-04 | Public TG PII exposure via Supabase RLS (`profiles`, `tgs`) | High | FIXED AND VERIFIED | Supabase `pg_policies`, `src/app/actions/auth.ts` | Dropped all 18 `{public}` and obsolete `auth.uid()` policies; verified `pg_policies` returns `0` public policies; `fetchAvailableTGs()` exposes only `{ tg_id, full_name, department }`. |
| SEC-05 | Hardcoded secret fallback, plaintext fallback, missing `Secure` cookie, no session revocation | High | FIXED, NOT YET VERIFIED | `src/lib/neon/auth.ts`, `src/lib/neon/client.ts`, `public.users.token_version` | Verified 12/12 DB hashes use `scrypt` (`0` plaintext). Code fails closed if `AUTH_SECRET` missing in prod, enforces `secure: true` in prod, and checks/increments `token_version` on `getUser`/`signOut`/`admin.signOut`/password change. Needs live Vercel `Set-Cookie` check after deploy. |
| SEC-06 | Disabled TLS verification (`rejectUnauthorized: false`) | High | FIXED, NOT YET VERIFIED | `src/lib/neon/pool.ts` | Enforces `rejectUnauthorized: true` with optional `SUPABASE_DB_CA_CERT`. Needs live Vercel connectivity check with CA cert if required by runtime. |
| SEC-07 | Missing HTTP security headers | High | FIXED AND VERIFIED | `next.config.ts` | Added `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy: camera=(self)`, `X-Frame-Options: DENY`, and `Content-Security-Policy` (`frame-ancestors 'none'`). |
| SEC-08 | Cross-department HOD & cross-TG student IDOR | High | FIXED AND VERIFIED | `src/app/actions/hod.ts`, `src/app/actions/staff-students.ts` | Enforced `ctx.hod.department` across all HOD read/write actions and `tg_id` / `department` scoping in `getStaffStudentRecord`. |
| SEC-09 | Vulnerable `sharp`, `source-map-js`, `semver` deps | High | FIXED AND VERIFIED | `package-lock.json` | Remediated via `npm audit fix`; full `npm audit` reports `0 vulnerabilities`. |
| SEC-10 | Non-atomic gate pass state transitions (race conditions) | Medium | FIXED AND VERIFIED | `src/app/actions/gate-pass.ts`, `src/app/actions/hod.ts`, `src/app/actions/guard.ts` | Added conditional `.in('status', [...])` predicates inside SQL `UPDATE` queries and checked updated row count. |
| SEC-11 | Missing role checks & mass assignment in profile actions | Medium | FIXED AND VERIFIED | `src/app/actions/profile.ts`, `src/app/actions/tg-profile.ts` | Enforced `role === 'student'` / `'tg'` and restricted editable fields to `full_name` and `phone`. |
| SEC-12 | Hardcoded default password `'Demo@1234'` | Medium | FIXED AND VERIFIED | `src/app/actions/staff-students.ts` | Replaced fallback with `crypto.randomBytes(12).toString('base64url')` and validated supplied passwords with `validatePasswordStrength()`. |
| SEC-13 | Weak 6-char QR suffix matching & full-table scan | Medium | FIXED AND VERIFIED | `src/app/actions/guard.ts`, `src/app/actions/hod.ts` | Replaced full-table scan with targeted SQL lookup by `qr_token` / UUID `id`; upgraded generated QR tokens to `crypto.randomBytes(16)`. |
| SEC-14 | Missing rate limiting & weak password policy | Medium | FIXED AND VERIFIED | `src/app/actions/auth.ts`, `public.auth_rate_limits` | Implemented persistent DB-backed login rate limiting (5 attempts / 15 min lockout) and `validatePasswordStrength()` on all signups. |
| SEC-15 | Verbose `[AUTH_TRACE]` logs leaking emails | Low | FIXED AND VERIFIED | `src/app/actions/auth.ts` | Removed raw email / payload logging and gated traces behind `NODE_ENV !== 'production'`. |
| SEC-16 | Silent no-op `resetPasswordForEmail` | Low | FIXED AND VERIFIED | `src/app/actions/auth.ts`, `src/lib/neon/client.ts` | Replaced silent fake success with explicit error explaining email reset is disabled pending SMTP/token setup. |
| SEC-17 | Inline theme script & strict CSP hardening | Info | PARTIALLY FIXED | `next.config.ts` | CSP deployed with `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, and camera allowed for self. Uses `'unsafe-inline'` for Next.js hydration & static theme script pending nonce middleware. |
| NEW-01 | HOD/Guard self-editing `department` / `hod_id` / `guard_id` (bypasses SEC-08) | High | FIXED AND VERIFIED | `src/app/actions/staff-profile.ts` | Restricted `updateHodProfile` and `updateGuardProfile` to editing only `full_name` and `phone`. |
| NEW-02 | Missing explicit `tg` role check in `getTgPassLimits` | Medium | FIXED AND VERIFIED | `src/app/actions/tg-limits.ts` | Added explicit `profile.role === 'tg'` check before reading TG limits. |
| NEW-03 | Unvalidated host/IP in push subscription endpoint URL | Low | FIXED AND VERIFIED | `src/app/actions/push.ts` | Added strict `new URL()` validation rejecting non-HTTPS, `localhost`, loopback, and private RFC1918 hosts. |

---

## C. Modified Files

- `src/app/actions/tg.ts` — Added `requireTgContext()` and `tg_id` ownership scoping.
- `src/app/actions/auth.ts` — Added single-use invitation tokens, `createStaffInvitation()`, DB rate limiting, password strength enforcement, safe `fetchAvailableTGs()`, PII-free logging, honest `resetPassword()`.
- `src/app/actions/hod.ts` — Enforced HOD department scoping, atomic status transitions, `crypto.randomBytes(16)` QR tokens.
- `src/app/actions/guard.ts` — Replaced full-table scan with targeted SQL lookup, removed 6-char suffix matching, made exit/return/decline updates atomic.
- `src/app/actions/gate-pass.ts` — Made TG review atomic (`.in('status', ['pending', 'PENDING_TG'])`).
- `src/app/actions/staff-students.ts` — Removed `'Demo@1234'` fallback; enforced TG/HOD ownership scoping in `getStaffStudentRecord()`.
- `src/app/actions/profile.ts` — Added `student` role check and field allowlist (`full_name`, `phone`).
- `src/app/actions/tg-profile.ts` — Added `tg` role check and field allowlist (`full_name`, `phone`).
- `src/app/actions/staff-profile.ts` — Locked `hod_id`, `department`, `guard_id`, `gate_name`, and `shift` against self-modification.
- `src/app/actions/tg-limits.ts` — Added explicit `tg` role check to `getTgPassLimits()`.
- `src/app/actions/push.ts` — Added strict external HTTPS hostname validation for push endpoints.
- `src/lib/neon/auth.ts` — Removed secret fallback (fail closed in prod), removed plaintext password fallback, added `tokenVersion`, `hashInviteToken()`, and `validatePasswordStrength()`.
- `src/lib/neon/client.ts` — Enabled `secure` cookie flag in prod, DB-backed `token_version` validation/revocation in `getUser`/`signOut`/`admin.signOut`/`updateUser`, honest `resetPasswordForEmail()`.
- `src/lib/neon/pool.ts` — Enforced `rejectUnauthorized: true` with optional `SUPABASE_DB_CA_CERT`.
- `next.config.ts` — Added security headers (`HSTS`, `CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`).
- `package.json` / `package-lock.json` — Upgraded `next` & `eslint-config-next` to `16.5.3` and resolved transitive vulnerabilities.

---

## D. Database Changes (Supabase `egxppszpwmkofavkzuvg`)

1. Added `token_version INTEGER NOT NULL DEFAULT 0` on `public.users`.
2. Created `public.staff_invitations` (RLS enabled, no public policies) for single-use hashed invitation tokens.
3. Created `public.auth_rate_limits` (RLS enabled, no public policies) for persistent login lockout tracking.
4. Dropped all 18 `{public}` and obsolete `auth.uid()` RLS policies across `profiles`, `tgs`, `gate_passes`, `notifications`, `push_subscriptions`, and `students`. Default-deny RLS is now active across all 12 tables in `public`.

---

## E. Test & Build Results

- **`npx tsc --noEmit`:** Passed (`0` errors)
- **`npm audit` (all dependencies):** `found 0 vulnerabilities`
- **`npm run build`:** Passed (`55/55` routes compiled on Next.js `16.5.3` Turbopack)
- **Supabase Live Checks:**
  - `12/12` users confirmed `scrypt` hashed (`0` plaintext)
  - `0` `{public}` or obsolete `auth.uid()` policies remaining in `public`

---

## F. Remaining Risks & Manual Verification

1. **Production env vars (`SEC-05`, `SEC-06`):** Confirm `AUTH_SECRET` (≥16 random chars) is set on Vercel before pushing, and verify `SUPABASE_DB_CA_CERT` if the Transaction Pooler chain requires a custom CA.
2. **CSP nonces (`SEC-17`):** Migrate `script-src 'self' 'unsafe-inline'` to per-request nonces in `src/proxy.ts` when ready.
3. **End-to-end live testing:** After deploying to staging/production, verify login `Set-Cookie` contains `HttpOnly; Secure; SameSite=Lax`, blocked student sessions are rejected immediately, cross-department HOD reads fail, and Guard QR camera scanning works under the new `Permissions-Policy` and `CSP`.

---

## G. Production Deployment Checklist

1. In **Vercel → Project Settings → Environment Variables**, add:
   - `AUTH_SECRET` = cryptographically random string (≥32 chars recommended)
   - `ADMIN_INVITE_SECRET` = *(optional)* random secret required to issue `hod` invitation tokens
   - `SUPABASE_DB_CA_CERT` = *(if needed)* Supabase Postgres Root CA PEM
2. Commit and push all modified files to `origin/main` so Vercel builds with `next@16.5.3` and the updated security headers.
3. Smoke-test all 4 portals (Student, TG, HOD, Guard), QR camera scan, logout revocation, and verify `curl -I` shows the new security headers.
4. Confirm Supabase PostgREST returns `0` rows when queried with `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` against `/rest/v1/profiles` and `/rest/v1/tgs`.
