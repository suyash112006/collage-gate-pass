import React from "react"
import { getHodDepartmentData } from "@/app/actions/hod"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { HodStudentsClient, type HodStudentRow } from "@/components/hod/hod-students-client"

export default async function HodStudentsPage() {
  const res = await getHodDepartmentData()

  if (res.error || !res.data) {
    return (
      <DashboardLayout userRole="HOD">
        <div className="sp-card p-6 border-red-500/30">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">
            {res.error || "Failed to load student records."}
          </p>
        </div>
      </DashboardLayout>
    )
  }

  const { hod, students, passes } = res.data

  const countByStudent = new Map<string, number>()
  for (const p of passes) {
    countByStudent.set(p.student_id, (countByStudent.get(p.student_id) || 0) + 1)
  }

  const rows: HodStudentRow[] = students
    .filter((s) => String(s.department || "") === hod.department)
    .map((s) => {
      const prof = (Array.isArray(s.profiles) ? s.profiles[0] : s.profiles) as {
        full_name?: string
        email?: string
      } | null
      return {
        id: String(s.id),
        name: prof?.full_name || "Student",
        email: prof?.email || "",
        student_id: String(s.student_id || "—"),
        roll_no: String(s.roll_no || "—"),
        department: String(s.department || hod.department),
        year: String(s.year || "-"),
        division: String(s.division || "-"),
        status: String(s.status || "APPROVED"),
        passCount: countByStudent.get(String(s.id)) || 0,
      }
    })

  return (
    <DashboardLayout userRole="HOD">
      <HodStudentsClient department={hod.department} students={rows} />
    </DashboardLayout>
  )
}
