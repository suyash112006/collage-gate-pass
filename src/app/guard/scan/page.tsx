import React from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { GuardScanClient } from "@/components/guard/guard-scan-client"

export default function GuardScanPage() {
  return (
    <DashboardLayout userRole="GUARD">
      <div className="space-y-4 w-full">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Scan QR Code
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            Verify student gate passes at the campus entrance and record exits or returns
          </p>
        </div>

        <GuardScanClient />
      </div>
    </DashboardLayout>
  )
}
