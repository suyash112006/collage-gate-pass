"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { GuardianLogo } from "@/components/ui/guardian-logo"

const AUTH_FLIP_KEY = "guardian_auth_card_flip"

interface AuthLayoutProps {
  children: React.ReactNode
  title: string
  subtitle: string
  portal?: "student" | "tg" | "hod" | "guard"
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  const router = useRouter()
  const [flipState, setFlipState] = useState<"idle" | "in" | "out">("idle")

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(AUTH_FLIP_KEY) === "1") {
        window.sessionStorage.removeItem(AUTH_FLIP_KEY)
        setFlipState("in")
        const timer = window.setTimeout(() => setFlipState("idle"), 450)
        return () => window.clearTimeout(timer)
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  const handleCardClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    const target = e.target as HTMLElement | null
    const anchor = target?.closest("a[href]") as HTMLAnchorElement | null
    if (!anchor) return

    const href = anchor.getAttribute("href") || ""
    const isAuthSwapLink =
      href.endsWith("/signup") ||
      href.endsWith("/login") ||
      href.includes("/signup?") ||
      href.includes("/login?")
    if (!isAuthSwapLink) return

    e.preventDefault()
    if (flipState === "out") return

    setFlipState("out")
    try {
      window.sessionStorage.setItem(AUTH_FLIP_KEY, "1")
    } catch {
      // ignore storage errors
    }
    window.setTimeout(() => {
      router.push(href)
    }, 280)
  }

  const flipClass =
    flipState === "out"
      ? "auth-flip-out"
      : flipState === "in"
      ? "auth-flip-in"
      : "sp-enter sp-delay-1"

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

        <div className="auth-flip-scene">
          <div
            onClickCapture={handleCardClickCapture}
            className={`sp-card auth-flip-card p-6 sm:p-8 ${flipClass}`}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
