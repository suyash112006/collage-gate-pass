# Architecture Overview: College Gate Pass App

## System Architecture

The College Gate Pass App uses a modern, full-stack Next.js architecture integrated with Supabase for backend services. 

### Data Flow

```ascii
Browser (Client Components)
       ↓  ↑  (Server Actions / React Server Components)
    Next.js App Router
       ↓  ↑  (Supabase SSR / Service Role)
    Supabase Auth & API
       ↓  ↑
    PostgreSQL Database
       ↓  ↑  (Realtime WebSockets)
Browser (Realtime Subscriptions)
```

### Components

1. **Client Components:** Handle interactivity, form submissions, and Supabase Realtime subscriptions.
2. **Server Components (RSC):** Handle initial data fetching securely on the server without exposing logic to the client.
3. **Server Actions:** Securely process form submissions, mutate database state, and execute operations bypassing RLS when necessary via the Service Role Key.
4. **Middleware:** Protects routes based on session state and role (Student vs TG), redirecting unauthenticated or unauthorized users.
5. **Supabase:** Provides Authentication, PostgreSQL database, Row Level Security (RLS), and Realtime capabilities.

## Database Architecture

### Entity-Relationship Diagram

```ascii
      auth.users (Supabase Auth)
             |
             v
         profiles
       (id, role, full_name, email)
             |
    +--------+--------+
    |                 |
    v                 v
students            tgs (Teacher Guardians)
(id, tg_id, status) (id, department)
    |                 |
    +--------+--------+
             |
             v
        gate_passes
  (id, student_id, tg_id, status, reason, departure, return)
             |
             v
       notifications
  (id, user_id, type, message, read, metadata)
```

## Authentication & Role Architecture

- **Auth Provider:** Supabase Auth (Email/Password).
- **Roles:** `student` and `tg` (Teacher Guardian).
- **Enforcement:**
  - **Database Level:** Profiles table stores the role. Row Level Security (RLS) ensures users only access their own data or permitted relationships (e.g., TGs accessing their students' data). Role updates are restricted via Postgres Triggers.
  - **Server Level:** Next.js Middleware checks the active session and profile role to restrict access to `/student/*` and `/tg/*` routes appropriately.
  - **Action Level:** Server Actions verify the session and role before performing any mutating operations to prevent direct API abuse.

## Realtime Architecture

The application uses Supabase Realtime to push updates instantly to clients without requiring manual refreshes.

- **Gate Pass Updates:** When a TG approves/declines a pass, the student's dashboard updates instantly.
- **Student Status Updates:** When a TG approves/blocks a student, the student is instantly redirected or notified.
- **Notifications:** Instantly delivered when relevant events occur.

Clients subscribe to changes on the `gate_passes`, `students`, and `notifications` tables filtered by their user ID.
