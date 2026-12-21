import React from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { TgSettingsClient } from "@/app/tg/settings/tg-settings-client"

export default function GuardSettingsPage() {
  return (
    <DashboardLayout userRole="GUARD">
      <div className="space-y-4 w-full">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Settings
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            Manage scanner preferences, theme, and notification settings
          </p>
        </div>

        <TgSettingsClient />
      </div>
    </DashboardLayout>
  )
}
