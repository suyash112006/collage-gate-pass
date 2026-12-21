import React from "react"
import Link from "next/link"
import { GuardianLogo } from "@/components/ui/guardian-logo"

interface AuthLayoutProps {
  children: React.ReactNode
  title: string
  subtitle: string
  portal?: "student" | "tg" | "hod" | "guard"
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="min-h-screen portal-student bg-[var(--sp-gray)] text-[var(--sp-ink)] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[440px] space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)] transition-colors mb-5"
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to home
          </Link>

          <div className="flex items-center justify-center mb-3">
            <GuardianLogo />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[var(--sp-ink)]">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--sp-ink-secondary)]">
            {subtitle}
          </p>
        </div>

        <div className="sp-card p-6 sm:p-8 sp-enter sp-delay-1">
          {children}
        </div>
      </div>
    </div>
  )
}
