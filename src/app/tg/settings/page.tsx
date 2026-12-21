import React from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { getTgPassLimits } from "@/app/actions/tg-limits"
import { TgSettingsClient } from "./tg-settings-client"

export default async function TgSettingsPage() {
  const limitsRes = await getTgPassLimits()
  const initialLimits =
    limitsRes.success && limitsRes.data
      ? limitsRes.data
      : { monthly_pass_limit: 5, semester_pass_limit: 20 }

  return (
    <DashboardLayout userRole="TG">
      <div className="space-y-4 w-full">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Settings
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            Manage account preferences, student gate pass limits, notifications, and security
          </p>
        </div>

        <TgSettingsClient showPassLimits initialLimits={initialLimits} />
      </div>
    </DashboardLayout>
  )
}
