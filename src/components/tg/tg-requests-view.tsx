import React from "react"
import { getTgAllRequests } from "@/app/actions/gate-pass"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { type ApplicationTableRow } from "@/components/portal"
import { TgRequestsClient, type TgFilterMode } from "./tg-requests-client"

type StudentProfile = { full_name?: string }
type StudentRelation = {
  student_id?: string
  roll_no?: string
  department?: string
  profiles?: StudentProfile | StudentProfile[] | null
}
type RequestItem = {
  id: string
  reason: string
  destination: string
  pass_date: string
  leaving_time: string
  expected_return_time: string
  status: string
  students?: StudentRelation | StudentRelation[] | null
}

export async function TgRequestsView({ mode }: { mode: TgFilterMode }) {
  const res = await getTgAllRequests()

  if (res.error || !res.data) {
    return (
      <DashboardLayout userRole="TG">
        <div className="sp-card p-6 border-red-500/30">
          <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">
            Error loading requests
          </h3>
          <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
            {res.error || "Could not load requests."}
          </p>
        </div>
      </DashboardLayout>
    )
  }

  const rows: ApplicationTableRow[] = (res.data as unknown as RequestItem[]).map((req) => {
    const student = Array.isArray(req.students) ? req.students[0] : req.students
    const profile = student
      ? Array.isArray(student.profiles)
        ? student.profiles[0]
        : student.profiles
      : null

    return {
      id: req.id,
      passCode: `GP_${req.id.slice(-6).toUpperCase()}`,
      studentName: profile?.full_name || "Unknown Student",
      rollNo: student?.roll_no,
      department: student?.department,
      reason: req.reason,
      destination: req.destination,
      passDate: req.pass_date,
      leavingTime: req.leaving_time,
      expectedReturnTime: req.expected_return_time,
      status: req.status,
      href: `/tg/requests/${req.id}`,
    }
  })

  return (
    <DashboardLayout userRole="TG">
      <TgRequestsClient rows={rows} initialMode={mode} />
    </DashboardLayout>
  )
}
