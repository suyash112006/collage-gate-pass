"use client"

import React from "react"
import { AuthLayout } from "@/components/layout/auth-layout"
import { useRouter } from "next/navigation"
import { Clock, ArrowLeft } from "lucide-react"

export default function UnderReviewPage() {
  const router = useRouter()

  return (
    <AuthLayout title="Account Under Review" subtitle="Teacher Guardian Approval Required">
      <div className="text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] flex items-center justify-center">
          <Clock className="w-7 h-7" strokeWidth={1.75} />
        </div>

        <div className="sp-tile p-4 text-xs sm:text-sm text-[var(--sp-ink-secondary)] leading-relaxed">
          Your account has been created successfully. Your assigned Teacher Guardian is reviewing your profile — access activates as soon as it is approved.
        </div>

        <button
          type="button"
          onClick={() => router.push("/student/login")}
          className="sp-press w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
          Back to Login
        </button>
      </div>
    </AuthLayout>
  )
}
