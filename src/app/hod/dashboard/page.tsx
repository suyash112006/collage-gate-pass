import React from "react"
import { getHodDashboardStats } from "@/app/actions/hod"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { HodDashboardClient, type HodDashboardPass } from "@/components/hod/hod-dashboard-client"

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
  students?: {
    roll_no?: string
    department?: string
    profiles?: { full_name?: string } | Array<{ full_name?: string }> | null
  } | Array<{
    roll_no?: string
    department?: string
    profiles?: { full_name?: string } | Array<{ full_name?: string }> | null
  }> | null
}

export default async function HodDashboardPage() {
  const res = await getHodDashboardStats()

  if (res.error || !res.data) {
    return (
      <DashboardLayout userRole="HOD">
        <div className="sp-card p-6 border-red-500/30">
          <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">
            Error loading HOD Dashboard
          </h3>
          <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
            {res.error || "Unable to fetch HOD metrics."}
          </p>
        </div>
      </DashboardLayout>
    )
  }

  const rawList = (res.data.all_passes || []) as unknown as RawPass[]
  const passes: HodDashboardPass[] = rawList.map((req) => {
    const stu = Array.isArray(req.students) ? req.students[0] : req.students
    const prof = stu
      ? Array.isArray(stu.profiles)
        ? stu.profiles[0]
        : stu.profiles
      : null
    return {
      id: req.id,
      reason: req.reason,
      destination: req.destination,
      pass_date: req.pass_date,
      return_date: req.return_date,
      leaving_time: req.leaving_time,
      expected_return_time: req.expected_return_time,
      status: req.status,
      created_at: req.created_at,
      studentName: prof?.full_name || "Unknown Student",
      rollNo: stu?.roll_no || "—",
      department: stu?.department || res.data.department,
    }
  })

  return (
    <DashboardLayout userRole="HOD">
      <HodDashboardClient
        hod={res.data.hod}
        passes={passes}
        todayCount={res.data.today_count}
      />
    </DashboardLayout>
  )
}
