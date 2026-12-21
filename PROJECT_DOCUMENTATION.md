# Complete Project Documentation: College Gate Pass

## 1. PROJECT OVERVIEW

**Project Name:** College Gate Pass App
**Project Purpose:** Digitize and streamline the process of students requesting permission to leave campus, and Teacher Guardians (TGs) approving or denying those requests.
**Problem Being Solved:** Replaces paper-based gate passes, reduces manual verification time, prevents unauthorized campus exits, and provides real-time tracking of student movements for safety.
**Target Users:** College Students and Teacher Guardians (Faculty).
**Main Use Cases:** 
- Students requesting passes for personal or academic reasons.
- TGs reviewing and approving/declining these requests.
- TGs managing their assigned students.
**Main Portals:** 
- Student Portal (`/student/*`)
- TG Portal (`/tg/*`)
**Overall Workflow:** A student creates an account, selects a TG, and waits for approval. Once approved, the student can request gate passes. The TG receives the request (with real-time updates) and approves or declines it. The student is instantly notified.

## 2. TECHNOLOGY STACK

### Frontend
- **Framework:** Next.js
- **Version:** 15+ (App Router)
- **React Version:** 19
- **TypeScript:** Yes
- **Styling:** Tailwind CSS 4
- **UI Libraries:** Radix UI primitives (implied by typical modern setups), Lucide React (Icons).
- **Icons:** `lucide-react`
- **Other:** `qrcode.react` (for scanning passes).

### Backend
- **Next.js server-side functionality:** React Server Components (RSC).
- **Server Actions:** Handle all form submissions and database mutations (`/src/app/actions/*`).
- **Authentication:** Supabase Auth (Email/Password).

### Database
- **Provider:** Supabase
- **Type:** PostgreSQL
- **Key Tables:** `profiles`, `students`, `tgs`, `gate_passes`, `notifications`.
- **Row Level Security (RLS):** Enabled on all tables to ensure users only see their own data.
- **Triggers:** Used for role immutability and updated_at timestamps.
- **Realtime:** Supabase Realtime subscriptions enabled on `gate_passes`, `students`, and `notifications`.

### Deployment
- **Hosting:** Vercel (recommended for Next.js).
- **Backend Services:** Supabase (Database, Auth, Realtime).

### Development tools
- **Environment:** Node.js, npm/pnpm.
- **Linting:** ESLint.

## 3. SYSTEM ARCHITECTURE

See `ARCHITECTURE.md` for a detailed breakdown and diagrams.

## 4. USER ROLES

| Feature | Student | TG |
|---------|---------|----|
| Login | Yes | Yes |
| Create Gate Pass | Yes | No |
| Approve Gate Pass | No | Yes |
| Decline Gate Pass | No | Yes |
| Student Management | No | Yes |
| Block Student | No | Yes |
| Unblock Student | No | Yes |
| Realtime Notifications | Yes | Yes |

## 5. AUTHENTICATION SYSTEM

- **Signup/Login:** Supabase Auth handles email/password verification.
- **Role Separation:** `profiles` table permanently locks a user to either `student` or `tg`.
- **Wrong Portal Protection:** Middleware and layout checks redirect a `student` trying to access `/tg` (and vice-versa) to an `/unauthorized` page or their correct portal.
- **Session Revocation/Blocking:** If a TG blocks a student, the student's status changes in the database. Next.js server logic detects this and instantly redirects them to a `/student/blocked` page.

## 6. STUDENT SIGNUP + TG APPROVAL SYSTEM

1. Student creates account -> `status = UNDER_REVIEW`.
2. Student is locked to `/student/under-review` page.
3. TG reviews pending students in `/tg/students`.
4. TG approves -> `status = APPROVED`.
5. Student is granted access to the main dashboard.
6. TG blocks -> `status = BLOCKED`. Student redirected to blocked page.

## 7. STUDENT PORTAL

- `/student/login`: Student login.
- `/student/signup`: Student registration.
- `/student/dashboard`: Main overview, active passes.
- `/student/create-pass`: Form to request a new gate pass.
- `/student/passes`: History of all gate passes.
- `/student/notifications`: Inbox for alerts (approval/decline).
- `/student/profile`: View profile info.
- `/student/under-review`: Waiting room before TG approval.
- `/student/blocked`: Shown when account is suspended by TG.

## 8. TG PORTAL

- `/tg/login`: TG login.
- `/tg/signup`: TG registration.
- `/tg/dashboard`: Main overview, quick stats.
- `/tg/requests`: List of pending gate pass requests from assigned students.
- `/tg/students`: Manage assigned students (approve, decline, block, unblock).
- `/tg/notifications`: Alerts for new requests.
- `/tg/profile`: View TG profile.

## 9. GATE PASS SYSTEM

**Statuses:** `PENDING`, `APPROVED`, `DECLINED`.
A recent feature also supports reversible status (allowing a TG to change a decision after making it).

## 10. NOTIFICATION SYSTEM

- Stored in the `notifications` table.
- Delivered via Supabase Realtime to the client.
- Triggers: Gate pass status change, student approval status change.

## 11. REALTIME SYSTEM

Utilizes Supabase Realtime on the client side (`client Supabase Realtime`).
Client components listen to table channels. When an event fires, `router.refresh()` is called to fetch fresh RSC data from the server, causing instant UI updates without manual browser refreshing.

## 12. DATABASE ARCHITECTURE

See `ARCHITECTURE.md`.

## 13. DATABASE MIGRATIONS

Stored in `supabase/migrations/`.
Includes schemas for profiles, students, gate passes, notifications, RLS policies, triggers, and realtime enablement.

## 14. ROW LEVEL SECURITY

RLS policies are strict. Clients can only `SELECT` their own data. All `INSERT`, `UPDATE`, and `DELETE` operations are handled via Server Actions using the Service Role Key to guarantee security and bypass RLS safely on the server.

## 15. SERVER ACTIONS

Located in `src/app/actions/`.
- `auth.ts`: Login, signup, logout.
- `gate-pass.ts`: Creating, approving, declining passes.
- `tg.ts`: Managing students (approve, block).

## 16. MIDDLEWARE + ROUTE PROTECTION

Middleware (`src/middleware.ts` or layout files) enforces role checks and authentication status before rendering pages.

## 17. UI / DESIGN SYSTEM

Modern, clean interface utilizing Tailwind CSS, responsive sidebars, mobile drawers, and status badges.

## 18. RESPONSIVE DESIGN

Fully responsive. Uses a sidebar on desktop and a drawer/hamburger menu on mobile devices.

## 19. LOCAL DEVELOPMENT & DEPLOYMENT

See `DEVELOPER_QUICK_START.md`.
