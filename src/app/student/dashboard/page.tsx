import React from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { createClient, getCurrentProfile, getCurrentStudent } from "@/lib/supabase/server"
import {
  StudentDashboardClient,
  DashboardGatePass,
  DashboardStudentInfo,
} from "@/components/student/student-dashboard-client"

export default async function StudentDashboardPage() {
  const [supabase, profile, student] = await Promise.all([
    createClient(),
    getCurrentProfile(),
    getCurrentStudent(),
  ])

  const studentInfo: DashboardStudentInfo = {
    fullName: "Student",
    firstName: "Student",
    studentId: "—",
    rollNo: "—",
    department: "College Portal",
    year: "—",
    division: "—",
  }

  if (profile?.full_name) {
    const cleaned = profile.full_name.replace(/^Test\s+/i, "").trim()
    studentInfo.fullName = cleaned || "Student"
    studentInfo.firstName = studentInfo.fullName.split(" ")[0] || "Student"
  }

  let passes: DashboardGatePass[] = []

  if (student) {
    studentInfo.studentId = student.student_id || "—"
    studentInfo.rollNo = student.roll_no || "—"
    studentInfo.department = student.department || "College Portal"
    studentInfo.year = student.year || "—"
    studentInfo.division = student.division || "—"

    const { data, error } = await supabase
      .from("gate_passes")
      .select(`
        id,
        reason,
        destination,
        pass_date,
        return_date,
        leaving_time,
        expected_return_time,
        additional_info,
        status,
        tg_remark,
        created_at
      `)
      .eq("student_id", student.id)
      .order("created_at", { ascending: false })

    if (!error && data) {
      passes = data as unknown as DashboardGatePass[]
    }
  }

  return (
    <DashboardLayout userRole="STUDENT">
      <StudentDashboardClient student={studentInfo} passes={passes} />
    </DashboardLayout>
  )
}
