import React from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { getStaffStudentRecord } from "@/app/actions/staff-students"
import { StudentRecordView } from "@/components/portal/student-record-view"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

export default async function HodStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const res = await getStaffStudentRecord(id)

  if (res.error || !res.data) {
    return (
      <DashboardLayout userRole="HOD">
        <div className="space-y-4">
          <Link
            href="/hod/students"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sp-purple)] hover:underline"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Student Records
          </Link>
          <div className="sp-card p-6 border-red-500/30">
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">
              {res.error || "Student record not found."}
            </p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const stu = res.data.student as Record<string, unknown>
  const prof = (Array.isArray(stu.profiles) ? stu.profiles[0] : stu.profiles) as {
    full_name?: string
    email?: string
    phone?: string | null
  } | null
  const tg = (Array.isArray(stu.tgs) ? stu.tgs[0] : stu.tgs) as {
    profiles?: { full_name?: string } | Array<{ full_name?: string }> | null
  } | null
  const tgProf = tg ? (Array.isArray(tg.profiles) ? tg.profiles[0] : tg.profiles) : null

  return (
    <DashboardLayout userRole="HOD">
      <StudentRecordView
        portal="hod"
        student={{
          id: String(stu.id),
          name: prof?.full_name || "Student",
          email: prof?.email || "—",
          phone: prof?.phone || "Not provided",
          studentId: String(stu.student_id || "—"),
          rollNo: String(stu.roll_no || "—"),
          department: String(stu.department || "—"),
          year: String(stu.year || "-"),
          division: String(stu.division || "-"),
          status: String(stu.status || "APPROVED"),
          tgName: tgProf?.full_name || "Assigned TG",
        }}
        passes={res.data.passes as Array<{
          id: string
          reason: string
          destination: string
          pass_date: string
          leaving_time: string
          expected_return_time: string
          status: string
        }>}
      />
    </DashboardLayout>
  )
}
