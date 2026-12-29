# GUARDIAN / COLLEGEPASS
## Independent Read-Only Security Verification Report

**Verification Date:** 2026-12-29  
**Mode:** Strictly read-only — **no source code, Vercel configuration, or database records were modified during this verification pass.**  
**Local Working Tree:** Uncommitted changes on top of commit `b612b16`  
**Live Production Deployment (`collage-gate-pass.vercel.app`):** Deployment `dpl_BDcncaqPvkESDTwjb83MpGk8JrvX` — **commit `b612b16` (PRE-REMEDIATION)**

> [!CAUTION]
> **Critical Deployment Finding:** All local security fixes (including `next@16.5.3`, `tg.ts` authorization, `auth.ts` invitation gating, `hod.ts` department scoping, `guard.ts` QR hardening, and `next.config.ts` security headers) are **uncommitted and NOT deployed to production**. Live `curl -I https://collage-gate-pass.vercel.app/` confirms **production is still missing** `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `X-Frame-Options`.

---

## 1. Verification Status Summary (All 20 Findings)

| ID | Finding | Independent Status | Evidence & Exact Location |
|---|---|---|---|
| SEC-01 | TG authorization (`approveStudent`, `declineStudent`, `blockStudent`, `unblockStudent`) | **FIXED BUT NOT VERIFIED** (in prod) | Local [tg.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/tg.ts) verified to call `requireTgContext()` and filter `.eq('tg_id', ctx.tg.id)`. Not deployed to prod yet. |
| SEC-02 | Unrestricted staff registration (`tgSignUp`, `hodSignUp`, `guardSignUp`) | **FIXED BUT NOT VERIFIED** (in prod) | Local [auth.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/auth.ts) atomically consumes single-use SHA-256 hashed tokens in `public.staff_invitations`. Not deployed to prod yet. |
| SEC-03 | Critical CVEs in `next@16.3.4` | **FIXED BUT NOT VERIFIED** (in prod) | Local `package.json` / `npm audit` = `0 vulnerabilities` (`next@16.5.3`). Production still serves commit `b612b16` (`16.3.4`). |
| SEC-04 | Public TG PII exposure via Supabase RLS | **VERIFIED SECURE** (with defense-in-depth note) | Live Supabase `egxppszpwmkofavkzuvg`: `0` policies in `pg_policies`, `rowsecurity = true` on all `12/12` tables. **Residual note:** `anon`/`authenticated` still retain default table-level `GRANT`s; revoke on server-only tables as defense-in-depth. |
| SEC-05 | Auth secret fallback, plaintext fallback, `Secure` cookie, session revocation | **PARTIALLY FIXED** | Local [auth.ts](file:///d:/project/collage%20gate%20pass%20app/src/lib/neon/auth.ts) fails closed without `AUTH_SECRET` in prod and removes plaintext fallback (`12/12` DB users verified `scrypt`). Local [client.ts](file:///d:/project/collage%20gate%20pass%20app/src/lib/neon/client.ts) sets `secure` in prod and validates `token_version`. **Vercel `AUTH_SECRET` is configured (`production`, `sensitive`).** However: `getUser()` does not check `students.status === 'BLOCKED'` independently of `token_version`, and live `Set-Cookie` cannot be verified until deployed. |
| SEC-06 | TLS verification (`rejectUnauthorized: false`) | **FIXED BUT NOT VERIFIED** | Local [pool.ts](file:///d:/project/collage%20gate%20pass%20app/src/lib/neon/pool.ts) enforces `rejectUnauthorized: true`. **`SUPABASE_DB_CA_CERT` is NOT set on Vercel**, and strict TLS connectivity has not yet been tested on the deployed Vercel runtime. |
| SEC-07 | Missing HTTP security headers | **FIXED BUT NOT VERIFIED** (in prod) | Local [next.config.ts](file:///d:/project/collage%20gate%20pass%20app/next.config.ts) defines all 6 headers. Live `curl -I https://collage-gate-pass.vercel.app/` shows only `Strict-Transport-Security` (Vercel default) because changes are not deployed yet. |
| SEC-08 | Cross-department HOD & cross-TG student IDOR | **FIXED BUT NOT VERIFIED** (in prod) | Local [hod.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/hod.ts) scopes reads/writes to `ctx.hod.department`; [staff-students.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/staff-students.ts) scopes `getStaffStudentRecord` to `tg_id` or `department`. Not deployed to prod yet. |
| SEC-09 | Vulnerable `sharp`, `source-map-js`, `semver` | **VERIFIED SECURE** (local lockfile) | `npm audit` reports `found 0 vulnerabilities`. Needs deployment to take effect in production build. |
| SEC-10 | Non-atomic gate pass state transitions | **FIXED BUT NOT VERIFIED** (in prod) | Local [gate-pass.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/gate-pass.ts), [hod.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/hod.ts), and [guard.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/guard.ts) use `.in('status', [...])` predicates inside SQL `UPDATE`. Not yet exercised with live concurrent test requests. |
| SEC-11 | Profile role checks & mass assignment | **FIXED BUT NOT VERIFIED** (in prod) | Local [profile.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/profile.ts) and [tg-profile.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/tg-profile.ts) check roles and allow only `full_name` / `phone`. Not deployed to prod yet. |
| SEC-12 | Hardcoded `'Demo@1234'` password | **FIXED BUT NOT VERIFIED** (in prod) | Local [staff-students.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/staff-students.ts) generates `crypto.randomBytes(12).toString('base64url')`. Note: no forced password-change flag is persisted yet. |
| SEC-13 | QR suffix matching & full-table scan | **FIXED BUT NOT VERIFIED** (in prod) | Local [guard.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/guard.ts) uses indexed SQL lookup (`qr_token` / UUID `id`) and [hod.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/hod.ts) generates `crypto.randomBytes(16)` tokens. Not deployed to prod yet. |
| SEC-14 | Rate limiting & password policy | **PARTIALLY FIXED** | `validatePasswordStrength()` is enforced on all signups. **Gaps found:** (1) `auth_rate_limits` keys **only by email** (allows targeted account-lockout DoS of any known HOD/TG email); (2) no IP-based limiting; (3) no rate limiting on signup, password reset, or `verifyGatePassQr`; (4) check-then-increment allows concurrent burst requests before lock activates. |
| SEC-15 | Sensitive `[AUTH_TRACE]` logs | **FIXED BUT NOT VERIFIED** (in prod) | Raw emails removed and gated behind `NODE_ENV !== 'production'` in local [auth.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/auth.ts). |
| SEC-16 | No-op password reset | **FIXED BUT NOT VERIFIED** (in prod) | Explicitly returns an informative error in local [auth.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/auth.ts) and [client.ts](file:///d:/project/collage%20gate%20pass%20app/src/lib/neon/client.ts). Self-service reset remains unimplemented pending SMTP/token flow. |
| SEC-17 | CSP `unsafe-inline` | **PARTIALLY FIXED** | [next.config.ts](file:///d:/project/collage%20gate%20pass%20app/next.config.ts) still allows `script-src 'self' 'unsafe-inline'` (no per-request nonce middleware yet). |
| NEW-01 | HOD/Guard self-editing `department` / `hod_id` / `guard_id` | **FIXED BUT NOT VERIFIED** (in prod) | Local [staff-profile.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/staff-profile.ts) restricts updates to `full_name` and `phone`. |
| NEW-02 | Missing explicit `tg` role check in `getTgPassLimits` | **FIXED BUT NOT VERIFIED** (in prod) | Local [tg-limits.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/tg-limits.ts) checks `profile.role === 'tg'`. |
| NEW-03 | Push subscription endpoint SSRF hardening | **PARTIALLY FIXED** | Local [push.ts](file:///d:/project/collage%20gate%20pass%20app/src/app/actions/push.ts) blocks `localhost`, `127.0.0.1`, `::1`, and RFC1918 IPv4 literals, **but does NOT block:** `169.254.0.0/16` (cloud metadata `169.254.169.254`), IPv6 link-local/ULA/IPv4-mapped (`fe80::`, `fc00::`, `fd00::`, `::ffff:127.0.0.1`), bracketed `[::1]`, DNS resolution/rebinding, or enforce an allowlist of known Web Push hosts. |

---

## 2. Deep-Dive Technical Findings

### A. Database Roles & RLS (Live Supabase `egxppszpwmkofavkzuvg`)
- **Roles:**
  - `postgres`: `rolsuper = false`, **`rolbypassrls = true`** (owner of all `12/12` `public` tables)
  - `service_role`: `rolsuper = false`, `rolbypassrls = true`
  - `anon`: `rolsuper = false`, `rolbypassrls = false`
  - `authenticated`: `rolsuper = false`, `rolbypassrls = false`
- **Row Security:** All `12` tables (`auth_rate_limits`, `gate_logs`, `gate_passes`, `guards`, `hods`, `notifications`, `profiles`, `push_subscriptions`, `staff_invitations`, `students`, `tgs`, `users`) have `rowsecurity = true` and **`0` policies** in `pg_policies` (default-deny via Supabase Data API).
- **Defense-in-Depth Gap:** `anon` and `authenticated` still hold default PostgreSQL table-level `GRANT`s (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `TRIGGER`, `REFERENCES`). While RLS currently blocks row access, explicitly revoking grants on server-only tables reduces blast radius if a policy is accidentally added later.

### B. Live Production Verification (`https://collage-gate-pass.vercel.app/`)
- **Latest Deployed Commit:** `b612b16` (before security fixes)
- **Live HTTP Headers Observed (`curl -I`):**
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (Vercel default)
  - **Missing:** `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`
- **Vercel Environment Variables (names only, no values printed):**
  - `AUTH_SECRET`: **Set** (`production`, `sensitive`; not set on `preview`)
  - `ADMIN_INVITE_SECRET`: **Set** (`production`, `preview`, `sensitive`)
  - `SUPABASE_DB_CA_CERT`: **Not set**

### C. Local Static Verification Results
- `npx tsc --noEmit`: **Passed (`0` errors)**
- `npm audit`: **`found 0 vulnerabilities`**
- `git status --short`: `17` modified files + `GUARDIAN_FINAL_SECURITY_AUDIT_REPORT.md` are **uncommitted locally**.

### D. Remaining Risks Before Production Sign-Off
1. **Commit & deploy all local fixes** — production is currently running the unpatched `b612b16` commit.
2. **Test strict TLS on Vercel (`SEC-06`)** — after deploying, check Vercel runtime logs for Supabase Pooler SSL errors; if present, add `SUPABASE_DB_CA_CERT` from Supabase Dashboard.
3. **Harden `push.ts` SSRF filter (`NEW-03`)** — allowlist official Web Push service domains or block `169.254.0.0/16`, IPv6 link-local/ULA/mapped addresses, and bracketed hosts.
4. **Harden rate limiting (`SEC-14`)** — add IP-scoped limits alongside email limits (mitigating lockout DoS) and extend rate limiting to signup and `verifyGatePassQr`.
5. **Revoke default `anon`/`authenticated` table grants** on server-only tables in Supabase.
6. **Upgrade CSP (`SEC-17`)** to per-request nonces once hydration/theme script compatibility is tested.
7. **Live staging/prod functional & negative tests** — `Set-Cookie` attributes, logout revocation, blocked-user rejection, cross-department HOD denial, QR replay rejection, and concurrent double-approval tests remain **unverified on live deployed runtime**.
