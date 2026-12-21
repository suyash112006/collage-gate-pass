import React from "react"
import { getHodGatePasses } from "@/app/actions/hod"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { type ApplicationTableRow } from "@/components/portal"
import { HodPassesClient, type HodFilterMode } from "./hod-passes-client"

type HodPassItem = {
  id: string
  reason: string
  destination: string
  pass_date: string
  leaving_time: string
  expected_return_time: string
  status: string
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

export async function HodPassesView({ mode }: { mode: HodFilterMode }) {
  const res = await getHodGatePasses("all")

  if (res.error || !res.data) {
    return (
      <DashboardLayout userRole="HOD">
        <div className="sp-card p-6 border-red-500/30">
          <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">
            Error loading HOD passes
          </h3>
          <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
            {res.error || "Could not load gate passes."}
          </p>
        </div>
      </DashboardLayout>
    )
  }

  const rows: ApplicationTableRow[] = (res.data as unknown as HodPassItem[]).map((req) => {
    const stu = Array.isArray(req.students) ? req.students[0] : req.students
    const prof = stu
      ? Array.isArray(stu.profiles)
        ? stu.profiles[0]
        : stu.profiles
      : null
    return {
      id: req.id,
      passCode: `GP_${req.id.slice(-6).toUpperCase()}`,
      studentName: prof?.full_name || "Unknown Student",
      rollNo: stu?.roll_no,
      department: stu?.department,
      reason: req.reason,
      destination: req.destination,
      passDate: req.pass_date,
      leavingTime: req.leaving_time,
      expectedReturnTime: req.expected_return_time,
      status: req.status,
      href: `/hod/requests/${req.id}`,
    }
  })

  return (
    <DashboardLayout userRole="HOD">
      <HodPassesClient rows={rows} initialMode={mode} />
    </DashboardLayout>
  )
}
