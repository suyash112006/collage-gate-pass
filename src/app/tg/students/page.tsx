import React from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { getAuthUser } from "@/lib/supabase/server"
import { dbQuery } from "@/lib/neon/pool"
import { StudentManagementClient } from "@/components/tg/student-management-client"

export default async function TGStudentsPage() {
  const { data: authData } = await getAuthUser()

  if (!authData?.user) {
    return null
  }

  // Single SQL JOIN round-trip instead of 3 sequential queries
  const res = await dbQuery<{
    id: string
    student_id: string
    department: string
    year: string
    status: string
    created_at: string
    full_name: string | null
    email: string | null
  }>(
    `SELECT s.id, s.student_id, s.department, s.year, s.status, s.created_at,
            p.full_name, p.email
     FROM public.students s
     INNER JOIN public.tgs t ON t.id = s.tg_id
     LEFT JOIN public.profiles p ON p.id = s.user_id
     WHERE t.user_id = $1
     ORDER BY s.created_at DESC`,
    [authData.user.id]
  )

  const students = res.rows.map((s) => ({
    id: String(s.id),
    student_id: String(s.student_id),
    department: String(s.department),
    year: String(s.year),
    status: String(s.status),
    created_at: String(s.created_at),
    full_name: s.full_name || "Unknown",
    email: s.email || "",
  }))

  return (
    <DashboardLayout userRole="TG">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--sp-ink)]">Student Records</h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-1">
            Manage assigned student accounts and access status
          </p>
        </div>

        <StudentManagementClient initialStudents={students} />
      </div>
    </DashboardLayout>
  )
}
