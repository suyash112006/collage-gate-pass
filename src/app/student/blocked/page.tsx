"use client"

import React from "react"
import { AuthLayout } from "@/components/layout/auth-layout"
import { ShieldAlert, ArrowLeft } from "lucide-react"

export default function BlockedPage() {
  return (
    <AuthLayout title="Account Blocked" subtitle="Access Restricted">
      <div className="text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-red-500/12 text-red-600 dark:text-red-400 flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" strokeWidth={1.75} />
        </div>

        <div className="sp-tile p-4 text-xs sm:text-sm text-[var(--sp-ink-secondary)] leading-relaxed">
          Your account has been blocked by your Teacher Guardian. Please contact your Teacher Guardian or college administration for assistance.
        </div>

        <button
          type="button"
          onClick={() => window.location.replace("/student/login")}
          className="sp-press w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] hover:bg-[var(--sp-gray)] text-[var(--sp-ink)] text-sm font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
          Back to Login
        </button>
      </div>
    </AuthLayout>
  )
}
