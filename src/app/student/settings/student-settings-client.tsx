"use client"

import React, { useState } from "react"
import { Input } from "@/components/ui/input"
import { StudentSelect } from "@/components/student/student-select"
import { Label } from "@/components/ui/label"
import { PushManager } from "@/components/push/push-manager"
import { useTheme, useIsMounted } from "@/components/theme/theme-provider"
import { resetPassword } from "@/app/actions/auth"
import {
  Bell,
  CheckCircle2,
  KeyRound,
  Lock,
  Moon,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
} from "lucide-react"

export function StudentSettingsClient() {
  const [activeSection, setActiveSection] = useState<"general" | "password" | "notifications" | "privacy">("general")
  const { theme, setTheme } = useTheme()
  const mounted = useIsMounted()

  const [language, setLanguage] = useState("English")
  const [timeZone, setTimeZone] = useState("(GMT+05:30) Asia/Kolkata")
  const [dateFormat, setDateFormat] = useState("DD MMM YYYY")
  const [timeFormat, setTimeFormat] = useState("12 Hour")
  const [savedGeneral, setSavedGeneral] = useState(false)

  const [resetEmail, setResetEmail] = useState("")
  const [resetStatus, setResetStatus] = useState<string | null>(null)
  const [isResetting, setIsResetting] = useState(false)

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault()
    setSavedGeneral(true)
    setTimeout(() => setSavedGeneral(false), 3000)
  }

  const handlePasswordReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setResetStatus(null)
    setIsResetting(true)
    const formData = new FormData(e.currentTarget)
    const res = await resetPassword(formData)
    setIsResetting(false)
    if (res.error) {
      setResetStatus(`Error: ${res.error}`)
    } else {
      setResetStatus("Password reset link has been sent to your email address.")
    }
  }

  const navItems = [
    { id: "general" as const, label: "General", desc: "Appearance & locale", icon: Settings },
    { id: "password" as const, label: "Password", desc: "Security & reset", icon: KeyRound },
    { id: "notifications" as const, label: "Notifications", desc: "Push alerts", icon: Bell },
    { id: "privacy" as const, label: "Privacy", desc: "Data & access", icon: Shield },
  ]

  const isLight = mounted ? theme === "light" : true

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start w-full">
      {/* Left Pill Nav Menu */}
      <nav className="xl:col-span-3 sp-card p-2.5 space-y-1 sp-enter sp-delay-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = activeSection === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`sp-press w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left cursor-pointer transition-colors ${
                active
                  ? "sp-nav-active"
                  : "text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)] hover:bg-[var(--sp-gray)] dark:hover:bg-white/5"
              }`}
            >
              <span
                className={`inline-flex items-center justify-center w-8 h-8 rounded-xl shrink-0 ${
                  active
                    ? "bg-white/15 text-white dark:bg-black/15 dark:text-black"
                    : "bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink)]"
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium leading-tight truncate">{item.label}</p>
                <p
                  className={`text-[11px] truncate mt-0.5 ${
                    active
                      ? "text-white/75 dark:text-black/70"
                      : "text-[var(--sp-ink-muted)]"
                  }`}
                >
                  {item.desc}
                </p>
              </div>
            </button>
          )
        })}
      </nav>

      {/* Right Content Panel */}
      <section className="xl:col-span-9 sp-card p-6 sp-enter sp-delay-2">
        {activeSection === "general" && (
          <form onSubmit={handleSaveGeneral} className="space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[var(--sp-hairline)]">
              <div>
                <h2 className="text-base font-semibold text-[var(--sp-ink)]">General preferences</h2>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                  Choose your theme and regional display formats
                </p>
              </div>
              {savedGeneral && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                  Saved
                </span>
              )}
            </div>

            {/* Appearance Toggle Cards */}
            <div className="space-y-2">
              <Label className="text-xs font-medium text-[var(--sp-ink)]">Appearance</Label>
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`sp-press flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                    isLight
                      ? "bg-[#FEF3C7]/60 dark:bg-amber-500/10 border-amber-400/70 text-[var(--sp-ink)]"
                      : "bg-[var(--sp-gray)] dark:bg-white/5 border-transparent text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                  }`}
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white text-amber-500 shadow-xs">
                    <Sun className="w-4 h-4" strokeWidth={1.9} />
                  </span>
                  <span className="text-sm font-medium">Light</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`sp-press flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                    !isLight
                      ? "bg-[var(--sp-purple-soft)] border-[var(--sp-purple)]/50 text-[var(--sp-ink)]"
                      : "bg-[var(--sp-gray)] dark:bg-white/5 border-transparent text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                  }`}
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-black)] text-white">
                    <Moon className="w-4 h-4" strokeWidth={1.9} />
                  </span>
                  <span className="text-sm font-medium">Dark</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="language" className="text-xs font-medium text-[var(--sp-ink)]">
                  Language
                </Label>
                <StudentSelect
                  id="language"
                  value={language}
                  onChange={setLanguage}
                  options={[
                    { value: "English", label: "English" },
                    { value: "Hindi", label: "Hindi" },
                    { value: "Marathi", label: "Marathi" },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="timezone" className="text-xs font-medium text-[var(--sp-ink)]">
                  Time zone
                </Label>
                <StudentSelect
                  id="timezone"
                  value={timeZone}
                  onChange={setTimeZone}
                  options={[
                    { value: "(GMT+05:30) Asia/Kolkata", label: "(GMT+05:30) Asia/Kolkata" },
                    { value: "(GMT+00:00) UTC", label: "(GMT+00:00) UTC" },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dateformat" className="text-xs font-medium text-[var(--sp-ink)]">
                  Date format
                </Label>
                <StudentSelect
                  id="dateformat"
                  value={dateFormat}
                  onChange={setDateFormat}
                  options={[
                    { value: "DD MMM YYYY", label: "DD MMM YYYY" },
                    { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="timeformat" className="text-xs font-medium text-[var(--sp-ink)]">
                  Time format
                </Label>
                <StudentSelect
                  id="timeformat"
                  value={timeFormat}
                  onChange={setTimeFormat}
                  options={[
                    { value: "12 Hour", label: "12 hour" },
                    { value: "24 Hour", label: "24 hour" },
                  ]}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--sp-hairline)] flex justify-end">
              <button
                type="submit"
                className="sp-cta-btn h-11 px-7 rounded-full text-white text-sm font-semibold cursor-pointer"
              >
                <span className="relative z-10">Save changes</span>
              </button>
            </div>
          </form>
        )}

        {activeSection === "password" && (
          <form onSubmit={handlePasswordReset} className="space-y-5">
            <div className="pb-3.5 border-b border-[var(--sp-hairline)]">
              <h2 className="text-base font-semibold text-[var(--sp-ink)]">Password and security</h2>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                Request a password reset link sent to your registered email
              </p>
            </div>

            {resetStatus && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-medium ${
                  resetStatus.startsWith("Error")
                    ? "bg-red-500/10 text-red-700 dark:text-red-300"
                    : "bg-[var(--sp-purple-soft)] text-[var(--sp-ink)]"
                }`}
              >
                {resetStatus}
              </div>
            )}

            <div className="space-y-1.5 max-w-md">
              <Label htmlFor="email" className="text-xs font-medium text-[var(--sp-ink)]">
                Account email
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="student@college.edu"
                disabled={isResetting}
                className="rounded-2xl"
              />
            </div>

            <div className="pt-4 border-t border-[var(--sp-hairline)] flex justify-end">
              <button
                type="submit"
                disabled={isResetting}
                className="sp-cta-btn h-11 px-7 rounded-full text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                <span className="relative z-10">
                  {isResetting ? "Sending..." : "Send reset link"}
                </span>
              </button>
            </div>
          </form>
        )}

        {activeSection === "notifications" && (
          <div className="space-y-5">
            <div className="pb-3.5 border-b border-[var(--sp-hairline)]">
              <h2 className="text-base font-semibold text-[var(--sp-ink)]">Notification preferences</h2>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                Manage real-time browser push alerts for gate pass updates
              </p>
            </div>
            <div className="sp-tile p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] shrink-0">
                  <Bell className="w-4 h-4" strokeWidth={1.85} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--sp-ink)]">Web push notifications</p>
                  <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                    Get notified immediately when your Teacher Guardian approves or declines a pass.
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                <PushManager />
              </div>
            </div>
          </div>
        )}

        {activeSection === "privacy" && (
          <div className="space-y-5">
            <div className="pb-3.5 border-b border-[var(--sp-hairline)]">
              <h2 className="text-base font-semibold text-[var(--sp-ink)]">Privacy and access</h2>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                How your campus gate pass data is protected
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="sp-tile p-5 space-y-2">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                  <Lock className="w-4 h-4" strokeWidth={1.85} />
                </span>
                <h3 className="text-sm font-semibold text-[var(--sp-ink)]">Row Level Security</h3>
                <p className="text-xs text-[var(--sp-ink-secondary)] leading-relaxed">
                  Your gate pass records and student profile are isolated with strict database security policies.
                </p>
              </div>
              <div className="sp-tile p-5 space-y-2">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                  <ShieldCheck className="w-4 h-4" strokeWidth={1.85} />
                </span>
                <h3 className="text-sm font-semibold text-[var(--sp-ink)]">Guardian-only access</h3>
                <p className="text-xs text-[var(--sp-ink-secondary)] leading-relaxed">
                  Only you and your assigned Teacher Guardian can view or review your submitted exit requests.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
