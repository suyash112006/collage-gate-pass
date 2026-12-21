# Developer Quick Start: College Gate Pass App

## 1. What this project is
A web application for college students to request gate passes (permission to leave campus) and for Teacher Guardians (TGs) to approve or decline them. 

## 2. Who uses it
- **Students:** Request passes, view pass history and status.
- **Teacher Guardians (TGs):** Review, approve, or decline passes for their assigned students, and manage their assigned students (approve, block).

## 3. Technology Stack
- **Frontend:** Next.js (App Router), React, Tailwind CSS, Lucide Icons.
- **Backend:** Next.js Server Actions (No external API server).
- **Database:** Supabase (PostgreSQL).
- **Authentication:** Supabase Auth.
- **Realtime:** Supabase Realtime WebSockets.

## 4. Key Directories
- **Frontend Code:** `src/app/student/*` and `src/app/tg/*`
- **Backend Logic (Server Actions):** `src/app/actions/*`
- **Database Schema (Migrations):** `supabase/migrations/*`
- **Authentication Setup:** `src/lib/supabase/*` and `src/app/actions/auth.ts`
- **Shared Components (UI, Realtime):** `src/components/*`

## 5. How Realtime Works
We use Supabase Realtime. Client components in `src/components/realtime/` subscribe to database table changes (e.g. `gate_passes`, `students`, `notifications`). When a change occurs, they typically call `router.refresh()` to fetch the updated RSC data from the server, instantly updating the UI without a manual refresh.

## 6. How to Run Locally

### Prerequisites
- Node.js (v18+)
- npm/pnpm
- Supabase account (or local Supabase CLI setup)

### Steps
1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env.local` file in the root directory and add your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   DATABASE_URL=your_db_connection_string
   ```

3. Apply database migrations to your Supabase project (using Supabase CLI or Dashboard SQL editor):
   ```bash
   supabase db push
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open your browser to `http://localhost:3000`.

## 7. How to Deploy
The project is optimized for deployment on Vercel. Connect your GitHub repository to Vercel and ensure you add all the environment variables listed in `.env.local` to your Vercel project settings. Deployment will occur automatically on pushes to the main branch.

## 8. Most Important Files to Understand First
- `src/app/layout.tsx`: Root layout and global providers.
- `src/app/actions/gate-pass.ts`: Core gate pass creation and approval logic.
- `src/app/actions/tg.ts`: Student approval/blocking logic.
- `src/middleware.ts`: (If present) Route protection logic ensuring role separation.
- `supabase/migrations/0000_create_profiles.sql`: The foundation of the user schema and RLS.
