import React from "react"
import { getTgDashboardStats } from "@/app/actions/gate-pass"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { TgDashboardClient, type TgDashboardPass } from "@/components/tg/tg-dashboard-client"

type StudentProfile = { full_name?: string }
type StudentRelation = {
  student_id?: string
  roll_no?: string
  department?: string
  profiles?: StudentProfile | StudentProfile[] | null
}
type RawPass = {
  id: string
  reason: string
  destination: string
  pass_date: string
  return_date: string
  leaving_time: string
  expected_return_time: string
  status: string
  created_at: string
  students?: StudentRelation | StudentRelation[] | null
}

export default async function TgDashboardPage() {
  const statsRes = await getTgDashboardStats()

  if (statsRes.error || !statsRes.data) {
    return (
      <DashboardLayout userRole="TG">
        <div className="sp-card p-6 border-red-500/30">
          <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">
            Error loading dashboard
          </h3>
          <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
            {statsRes.error || "Could not fetch Teacher Guardian dashboard metrics."}
          </p>
        </div>
      </DashboardLayout>
    )
  }

  const rawList = (statsRes.data.all_passes || []) as unknown as RawPass[]
  const passes: TgDashboardPass[] = rawList.map((p) => {
    const stu = Array.isArray(p.students) ? p.students[0] : p.students
    const prof = stu
      ? Array.isArray(stu.profiles)
        ? stu.profiles[0]
        : stu.profiles
      : null
    return {
      id: p.id,
      reason: p.reason,
      destination: p.destination,
      pass_date: p.pass_date,
      return_date: p.return_date,
      leaving_time: p.leaving_time,
      expected_return_time: p.expected_return_time,
      status: p.status,
      created_at: p.created_at,
      studentName: prof?.full_name || "Unknown Student",
      rollNo: stu?.roll_no || "—",
      department: stu?.department || "Department",
    }
  })

  return (
    <DashboardLayout userRole="TG">
      <TgDashboardClient
        tg={statsRes.data.tg}
        passes={passes}
        todayCount={statsRes.data.today_count}
      />
    </DashboardLayout>
  )
}
