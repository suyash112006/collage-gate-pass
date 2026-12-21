"use client"

import React from "react"
import { AuthLayout } from "@/components/layout/auth-layout"
import { useRouter } from "next/navigation"
import { XCircle, ArrowLeft } from "lucide-react"

export default function DeclinedPage() {
  const router = useRouter()

  return (
    <AuthLayout title="Request Rejected" subtitle="Access Denied">
      <div className="text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-red-500/12 text-red-600 dark:text-red-400 flex items-center justify-center">
          <XCircle className="w-7 h-7" strokeWidth={1.75} />
        </div>

        <div className="sp-tile p-4 text-xs sm:text-sm text-[var(--sp-ink-secondary)] leading-relaxed">
          Your account request has been rejected by your Teacher Guardian. You cannot access the Student Portal with this request.
        </div>

        <button
          type="button"
          onClick={() => router.push("/student/login")}
          className="sp-press w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] hover:bg-[var(--sp-gray)] text-[var(--sp-ink)] text-sm font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
          Back to Login
        </button>
      </div>
    </AuthLayout>
  )
}
