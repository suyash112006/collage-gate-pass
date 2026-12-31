import React from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { getAuthUser } from "@/lib/supabase/server"
import { dbQuery } from "@/lib/neon/pool"
import {
  StudentDashboardClient,
  DashboardGatePass,
  DashboardStudentInfo,
} from "@/components/student/student-dashboard-client"

export default async function StudentDashboardPage() {
  const { data: authData } = await getAuthUser()

  const studentInfo: DashboardStudentInfo = {
    fullName: "Student",
    firstName: "Student",
    studentId: "—",
    rollNo: "—",
    department: "College Portal",
    year: "—",
    division: "—",
  }

  let passes: DashboardGatePass[] = []

  if (authData?.user) {
    // 1 single parallel RTT: student+profile AND joined gate_passes (zero sequential hop!)
    const [stuRes, passRes] = await Promise.all([
      dbQuery<{
        full_name: string | null
        student_id: string | null
        roll_no: string | null
        department: string | null
        year: string | null
        division: string | null
      }>(
        `SELECT p.full_name, s.student_id, s.roll_no, s.department, s.year, s.division
         FROM public.students s
         LEFT JOIN public.profiles p ON p.id = s.user_id
         WHERE s.user_id = $1 LIMIT 1`,
        [authData.user.id]
      ),
      dbQuery<DashboardGatePass>(
        `SELECT gp.id, gp.reason, gp.destination, gp.pass_date, gp.return_date,
                gp.leaving_time, gp.expected_return_time, gp.additional_info,
                gp.status, gp.tg_remark, gp.qr_token, gp.created_at
         FROM public.gate_passes gp
         INNER JOIN public.students s ON s.id = gp.student_id
         WHERE s.user_id = $1
         ORDER BY gp.created_at DESC`,
        [authData.user.id]
      ),
    ])

    const stu = stuRes.rows[0]
    if (stu) {
      if (stu.full_name) {
        const cleaned = stu.full_name.replace(/^Test\s+/i, "").trim()
        studentInfo.fullName = cleaned || "Student"
        studentInfo.firstName = studentInfo.fullName.split(" ")[0] || "Student"
      }
      studentInfo.studentId = stu.student_id || "—"
      studentInfo.rollNo = stu.roll_no || "—"
      studentInfo.department = stu.department || "College Portal"
      studentInfo.year = stu.year || "—"
      studentInfo.division = stu.division || "—"
    }

    passes = passRes.rows.map((p) => ({
      ...p,
      pass_date: String(p.pass_date ?? "").slice(0, 10),
      return_date: String(p.return_date ?? "").slice(0, 10),
    }))
  }

  return (
    <DashboardLayout userRole="STUDENT">
      <StudentDashboardClient student={studentInfo} passes={passes} />
    </DashboardLayout>
  )
}
