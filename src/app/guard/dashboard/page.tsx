import React from "react"
import { getGuardDashboardStats } from "@/app/actions/guard"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { GuardDashboardClient, type GuardRecentLog } from "@/components/guard/guard-dashboard-client"

export default async function GuardDashboardPage() {
  const res = await getGuardDashboardStats()

  if (res.error || !res.data) {
    return (
      <DashboardLayout userRole="GUARD">
        <div className="sp-card p-6 border-red-500/30">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">
            {res.error || "Unable to load Gate Guard dashboard."}
          </p>
        </div>
      </DashboardLayout>
    )
  }

  const d = res.data

  return (
    <DashboardLayout userRole="GUARD">
      <GuardDashboardClient
        guard={d.guard}
        scansToday={d.total_scans_today}
        approvedEntries={d.approved_entries}
        rejectedEntries={d.rejected_entries}
        currentlyOutside={d.currently_outside}
        completedReturns={d.completed_returns}
        activeQrCount={d.active_qr_count}
        recentLogs={d.recent_logs as GuardRecentLog[]}
      />
    </DashboardLayout>
  )
}
