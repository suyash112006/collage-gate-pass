import React from "react"
import { getGuardLogs } from "@/app/actions/guard"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { GuardLogsClient, type GuardLogMode, type GuardLogRow } from "./guard-logs-client"

export async function GuardLogsView({ mode }: { mode: GuardLogMode | "entries" }) {
  const res = await getGuardLogs("all")

  if (res.error || !res.data) {
    return (
      <DashboardLayout userRole="GUARD">
        <div className="sp-card p-6 border-red-500/30">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">
            {res.error || "Failed to load verification logs."}
          </p>
        </div>
      </DashboardLayout>
    )
  }

  const normalizedMode: GuardLogMode =
    mode === "entries" || mode === "returns"
      ? "returns"
      : mode === "exits"
      ? "exits"
      : "all"

  return (
    <DashboardLayout userRole="GUARD">
      <GuardLogsClient rows={res.data as GuardLogRow[]} initialMode={normalizedMode} />
    </DashboardLayout>
  )
}
