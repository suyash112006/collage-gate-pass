"use client"

import React, { useState } from "react"
import { Input } from "@/components/ui/input"
import { StudentSelect } from "@/components/student/student-select"
import { Label } from "@/components/ui/label"
import { PushManager } from "@/components/push/push-manager"
import { useTheme, useIsMounted } from "@/components/theme/theme-provider"
import { resetPassword } from "@/app/actions/auth"
import { updateTgPassLimits } from "@/app/actions/tg-limits"
import {
  Bell,
  Calendar,
  CalendarRange,
  CheckCircle2,
  Gauge,
  KeyRound,
  Lock,
  Moon,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
} from "lucide-react"

interface TgSettingsClientProps {
  showPassLimits?: boolean
  initialLimits?: {
    monthly_pass_limit: number
    semester_pass_limit: number
  }
}

export function TgSettingsClient({
  showPassLimits = false,
  initialLimits = { monthly_pass_limit: 5, semester_pass_limit: 20 },
}: TgSettingsClientProps) {
  const [activeSection, setActiveSection] = useState<
    "general" | "limits" | "password" | "notifications" | "privacy"
  >("general")
  const { theme, setTheme } = useTheme()
  const mounted = useIsMounted()

  const [language, setLanguage] = useState("English")
  const [timeZone, setTimeZone] = useState("(GMT+05:30) Asia/Kolkata")
  const [dateFormat, setDateFormat] = useState("DD MMM YYYY")
  const [timeFormat, setTimeFormat] = useState("12 Hour")
  const [savedGeneral, setSavedGeneral] = useState(false)

  // Student pass limits state
  const [monthlyLimit, setMonthlyLimit] = useState<number>(initialLimits.monthly_pass_limit)
  const [semesterLimit, setSemesterLimit] = useState<number>(initialLimits.semester_pass_limit)
  const [isSavingLimits, setIsSavingLimits] = useState(false)
  const [limitsMessage, setLimitsMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null)

  const [resetEmail, setResetEmail] = useState("")
  const [resetStatus, setResetStatus] = useState<string | null>(null)
  const [isResetting, setIsResetting] = useState(false)

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault()
    setSavedGeneral(true)
    setTimeout(() => setSavedGeneral(false), 3000)
  }

  const handleSaveLimits = async (e: React.FormEvent) => {
    e.preventDefault()
    setLimitsMessage(null)
    setIsSavingLimits(true)
    const fd = new FormData()
    fd.append("monthly_pass_limit", String(monthlyLimit))
    fd.append("semester_pass_limit", String(semesterLimit))
    const res = await updateTgPassLimits(fd)
    setIsSavingLimits(false)
    if (res.error) {
      setLimitsMessage({ type: "err", text: res.error })
    } else {
      setLimitsMessage({
        type: "ok",
        text: `Updated limits: ${monthlyLimit === 0 ? "Unlimited" : `${monthlyLimit}/month`} · ${
          semesterLimit === 0 ? "Unlimited" : `${semesterLimit}/semester`
        }.`,
      })
    }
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
    ...(showPassLimits
      ? [
          {
            id: "limits" as const,
            label: "Pass Limits",
            desc: "Monthly & semester caps",
            icon: Gauge,
          },
        ]
      : []),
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
                    active ? "text-white/75 dark:text-black/70" : "text-[var(--sp-ink-muted)]"
                  }`}
                >
                  {item.desc}
                </p>
              </div>
            </button>
          )
        })}
      </nav>

      {/* Right Settings Panel */}
      <div className="xl:col-span-9 sp-card p-6 sp-enter sp-delay-2">
        {activeSection === "general" && (
          <form onSubmit={handleSaveGeneral} className="space-y-5">
            <div className="pb-4 border-b border-[var(--sp-hairline)]">
              <h2 className="text-base font-semibold text-[var(--sp-ink)]">General preferences</h2>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                Customize theme, language, and regional formatting
              </p>
            </div>

            {savedGeneral && (
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                General preferences saved.
              </div>
            )}

            {/* Theme Selector */}
            <div className="sp-tile p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[var(--sp-ink)]">Theme appearance</p>
                <p className="text-xs text-[var(--sp-ink-secondary)]">
                  Switch between clean light and crisp dark surfaces
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline)]">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`sp-press inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    isLight
                      ? "bg-[var(--sp-black)] text-white"
                      : "text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" strokeWidth={1.75} /> Light
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`sp-press inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    !isLight
                      ? "bg-[var(--sp-lavender)] text-black"
                      : "text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" strokeWidth={1.75} /> Dark
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="language" className="text-xs font-medium text-[var(--sp-ink-secondary)]">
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
                <Label htmlFor="timezone" className="text-xs font-medium text-[var(--sp-ink-secondary)]">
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
                <Label htmlFor="dateformat" className="text-xs font-medium text-[var(--sp-ink-secondary)]">
                  Date format
                </Label>
                <StudentSelect
                  id="dateformat"
                  value={dateFormat}
                  onChange={setDateFormat}
                  options={[
                    { value: "DD MMM YYYY", label: "DD MMM YYYY" },
                    { value: "MM/DD/YYYY", label: "MM/DD/YYYY" },
                    { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="timeformat" className="text-xs font-medium text-[var(--sp-ink-secondary)]">
                  Time format
                </Label>
                <StudentSelect
                  id="timeformat"
                  value={timeFormat}
                  onChange={setTimeFormat}
                  options={[
                    { value: "12 Hour", label: "12 Hour (AM/PM)" },
                    { value: "24 Hour", label: "24 Hour" },
                  ]}
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="sp-press h-10 px-6 rounded-full bg-[var(--sp-purple)] text-white text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                Save preferences
              </button>
            </div>
          </form>
        )}

        {activeSection === "limits" && showPassLimits && (
          <form onSubmit={handleSaveLimits} className="space-y-5">
            <div className="pb-4 border-b border-[var(--sp-hairline)]">
              <h2 className="text-base font-semibold text-[var(--sp-ink)]">
                Student Gate Pass Limits
              </h2>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                Control how many gate passes each assigned student can submit per month and per semester (set 0 for unlimited)
              </p>
            </div>

            {limitsMessage && (
              <div
                className={`rounded-2xl px-4 py-3 text-xs border flex items-center gap-2 ${
                  limitsMessage.type === "err"
                    ? "bg-red-500/10 border-red-500/20 text-red-700 dark:text-red-300"
                    : "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {limitsMessage.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Per Month Limit Tile */}
              <div className="sp-tile p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="monthly-limit"
                    className="text-xs font-semibold text-[var(--sp-ink)] flex items-center gap-2"
                  >
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                      <Calendar className="w-3.5 h-3.5" />
                    </span>
                    Per Month Limit
                  </Label>
                  <span className="text-[11px] font-mono font-semibold text-[var(--sp-purple)]">
                    {monthlyLimit === 0 ? "Unlimited" : `${monthlyLimit} passes`}
                  </span>
                </div>

                <Input
                  id="monthly-limit"
                  type="number"
                  min={0}
                  max={100}
                  value={monthlyLimit}
                  onChange={(e) => setMonthlyLimit(Math.max(0, Number(e.target.value) || 0))}
                  className="h-10 rounded-xl bg-[var(--sp-white)] border-[var(--sp-hairline)] text-sm font-mono"
                />

                <div className="flex flex-wrap gap-1.5">
                  {[3, 5, 10, 0].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMonthlyLimit(preset)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                        monthlyLimit === preset
                          ? "bg-[var(--sp-black)] text-white dark:bg-[var(--sp-lavender)] dark:text-black"
                          : "bg-[var(--sp-white)] border border-[var(--sp-hairline)] text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                      }`}
                    >
                      {preset === 0 ? "Unlimited" : `${preset}/mo`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Per Semester Limit Tile */}
              <div className="sp-tile p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="semester-limit"
                    className="text-xs font-semibold text-[var(--sp-ink)] flex items-center gap-2"
                  >
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                      <CalendarRange className="w-3.5 h-3.5" />
                    </span>
                    Per Semester Limit
                  </Label>
                  <span className="text-[11px] font-mono font-semibold text-[var(--sp-purple)]">
                    {semesterLimit === 0 ? "Unlimited" : `${semesterLimit} passes`}
                  </span>
                </div>

                <Input
                  id="semester-limit"
                  type="number"
                  min={0}
                  max={500}
                  value={semesterLimit}
                  onChange={(e) => setSemesterLimit(Math.max(0, Number(e.target.value) || 0))}
                  className="h-10 rounded-xl bg-[var(--sp-white)] border-[var(--sp-hairline)] text-sm font-mono"
                />

                <div className="flex flex-wrap gap-1.5">
                  {[10, 20, 30, 0].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSemesterLimit(preset)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                        semesterLimit === preset
                          ? "bg-[var(--sp-black)] text-white dark:bg-[var(--sp-lavender)] dark:text-black"
                          : "bg-[var(--sp-white)] border border-[var(--sp-hairline)] text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                      }`}
                    >
                      {preset === 0 ? "Unlimited" : `${preset}/sem`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSavingLimits}
                className="sp-press h-10 px-6 rounded-full bg-[var(--sp-purple)] text-white text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {isSavingLimits ? "Saving..." : "Save pass limits"}
              </button>
            </div>
          </form>
        )}

        {activeSection === "password" && (
          <form onSubmit={handlePasswordReset} className="space-y-5">
            <div className="pb-4 border-b border-[var(--sp-hairline)]">
              <h2 className="text-base font-semibold text-[var(--sp-ink)]">Password &amp; security</h2>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                Send a secure password reset link to your registered email
              </p>
            </div>

            {resetStatus && (
              <div
                className={`rounded-2xl px-4 py-3 text-xs border ${
                  resetStatus.startsWith("Error:")
                    ? "bg-red-500/10 border-red-500/20 text-red-700 dark:text-red-300"
                    : "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                {resetStatus}
              </div>
            )}

            <div className="space-y-1.5 max-w-md">
              <Label htmlFor="reset-email" className="text-xs font-medium text-[var(--sp-ink-secondary)]">
                Confirm your email address
              </Label>
              <Input
                id="reset-email"
                name="email"
                type="email"
                required
                placeholder="tg@demo.edu"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="h-11 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border-[var(--sp-hairline)] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isResetting}
              className="sp-press h-10 px-6 rounded-full bg-[var(--sp-purple)] text-white text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
            >
              {isResetting ? "Sending link..." : "Send reset link"}
            </button>
          </form>
        )}

        {activeSection === "notifications" && (
          <div className="space-y-5">
            <div className="pb-4 border-b border-[var(--sp-hairline)]">
              <h2 className="text-base font-semibold text-[var(--sp-ink)]">Notification settings</h2>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                Receive instant browser push notifications for new student pass requests
              </p>
            </div>

            <div className="sp-tile p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[var(--sp-ink)]">Browser push alerts</p>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                  Stay notified even when the portal tab is closed
                </p>
              </div>
              <PushManager />
            </div>
          </div>
        )}

        {activeSection === "privacy" && (
          <div className="space-y-5">
            <div className="pb-4 border-b border-[var(--sp-hairline)]">
              <h2 className="text-base font-semibold text-[var(--sp-ink)]">Privacy &amp; access control</h2>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                Role-scoped visibility and audit protection
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sp-tile p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--sp-ink)]">
                  <Lock className="w-4 h-4 text-[var(--sp-purple)]" strokeWidth={1.75} />
                  Assigned student scope
                </div>
                <p className="text-xs text-[var(--sp-ink-secondary)] leading-relaxed">
                  Only students explicitly assigned to your Teacher Guardian ID appear in your review queue and directory.
                </p>
              </div>
              <div className="sp-tile p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--sp-ink)]">
                  <ShieldCheck className="w-4 h-4 text-[var(--sp-purple)]" strokeWidth={1.75} />
                  Audit trail
                </div>
                <p className="text-xs text-[var(--sp-ink-secondary)] leading-relaxed">
                  All Stage 1 approvals, remarks, and HOD forwarding timestamps are securely recorded.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
