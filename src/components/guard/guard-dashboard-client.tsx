"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  History,
  LogIn,
  LogOut,
  QrCode,
  ScanLine,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react"
import { CountUp } from "@/components/student/count-up"

export type GuardRecentLog = {
  id: string
  gate_pass_id: string
  passCode: string
  action: string
  verification_result: string
  scanned_at: string
  studentName: string
  rollNo: string
  department: string
  reason: string
  destination: string
}

interface GuardDashboardClientProps {
  guard: {
    full_name?: string
    guard_id: string
    gate_name: string
    shift: string
  }
  scansToday: number
  approvedEntries: number
  rejectedEntries: number
  currentlyOutside: number
  completedReturns: number
  activeQrCount: number
  recentLogs: GuardRecentLog[]
}

function formatDateTime(ts: string) {
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return ts
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d)
}

export function GuardDashboardClient({
  guard,
  scansToday,
  approvedEntries,
  rejectedEntries,
  currentlyOutside,
  completedReturns,
  activeQrCount,
  recentLogs,
}: GuardDashboardClientProps) {
  const [query, setQuery] = useState("")
  const [hoveredDay, setHoveredDay] = useState<string | null>(null)
  const [selectedProgress, setSelectedProgress] = useState<"valid" | "outside" | "rejected" | null>(null)

  const verifiedTotal = approvedEntries + completedReturns
  const totalActions = verifiedTotal + currentlyOutside + rejectedEntries
  const clearanceRate =
    totalActions > 0 ? Math.round((verifiedTotal / totalActions) * 100) : 100

  // 7-day gate verification chart (using local calendar YYYY-MM-DD keys)
  const dailySeries = useMemo(() => {
    const toLocalYmd = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
    const now = new Date()
    const buckets: { key: string; label: string; valid: number; other: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
      const key = toLocalYmd(d)
      const label = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(d)
      buckets.push({ key, label, valid: 0, other: 0 })
    }
    for (const l of recentLogs) {
      const parsed = new Date(l.scanned_at)
      const key = Number.isNaN(parsed.getTime()) ? l.scanned_at.slice(0, 10) : toLocalYmd(parsed)
      const bucket = buckets.find((b) => b.key === key)
      if (!bucket) continue
      if (l.verification_result === "VALID") bucket.valid += 1
      else bucket.other += 1
    }
    const rawMax = Math.max(4, ...buckets.map((b) => b.valid + b.other))
    const maxTotal = Math.ceil(rawMax / 2) * 2
    const yTicks = [maxTotal, Math.round(maxTotal * 0.66), Math.round(maxTotal * 0.33), 0]
    return { buckets, maxTotal, yTicks }
  }, [recentLogs])

  const activeBucket = hoveredDay
    ? dailySeries.buckets.find((b) => b.key === hoveredDay) || null
    : null

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return recentLogs.slice(0, 8)
    return recentLogs
      .filter(
        (l) =>
          l.studentName.toLowerCase().includes(q) ||
          l.passCode.toLowerCase().includes(q) ||
          l.reason.toLowerCase().includes(q) ||
          l.rollNo.toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [recentLogs, query])

  const validPct = totalActions > 0 ? Math.round((verifiedTotal / totalActions) * 100) : 0
  const outsidePct = totalActions > 0 ? Math.round((currentlyOutside / totalActions) * 100) : 0
  const rejectedPct = totalActions > 0 ? Math.round((rejectedEntries / totalActions) * 100) : 0

  const activeKey = selectedProgress || "valid"
  const progressMeta =
    activeKey === "outside"
      ? {
          pct: outsidePct,
          desc: `${currentlyOutside} students currently outside campus`,
          badge: "bg-[var(--sp-black)] text-white dark:bg-white dark:text-black",
        }
      : activeKey === "rejected"
      ? {
          pct: rejectedPct,
          desc: `${rejectedEntries} entries rejected or flagged`,
          badge: "bg-red-500/12 text-red-700 dark:text-red-400",
        }
      : {
          pct: validPct,
          desc: `${approvedEntries} exits & ${completedReturns} returns verified`,
          badge: "bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]",
        }

  const toggleProgress = (key: "valid" | "outside" | "rejected") =>
    setSelectedProgress((prev) => (prev === key ? null : key))

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Gate Security Console
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            {guard.gate_name} · {guard.shift}
          </p>
        </div>
        <Link
          href="/guard/scan"
          className="sm:hidden inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-[var(--sp-purple)] text-white text-sm font-medium"
        >
          <QrCode className="w-4 h-4" strokeWidth={1.75} />
          Scan QR Pass
        </Link>
      </div>

      {/* Main 12-Column Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* LEFT COLUMN (4 cols) */}
        <div className="xl:col-span-4 flex flex-col gap-4 min-w-0">
          {/* 1. Scans Today Hero Card */}
          <section className="sp-card p-5 sp-enter sp-delay-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--sp-ink-secondary)]">
                Total scans today
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--sp-purple-soft)] text-xs font-semibold text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sp-purple)]" />
                {activeQrCount} active QR
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2.5">
                <p className="text-[3.125rem] font-semibold tracking-[-0.04em] tabular-nums text-[var(--sp-ink)] leading-none">
                  <CountUp value={scansToday} duration={720} />
                </p>
                <span className="text-sm font-medium text-[var(--sp-ink-secondary)]">
                  verifications
                </span>
              </div>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-[11px] font-medium text-[var(--sp-ink)] tabular-nums shrink-0">
                <CountUp value={currentlyOutside} suffix=" outside" duration={600} />
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] font-semibold tabular-nums">
                <CountUp value={clearanceRate} suffix="%" duration={700} />
              </span>
              <span className="text-[var(--sp-ink-secondary)]">
                gate verification clearance
              </span>
            </div>

            {/* Dual Action Pills */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link
                href="/guard/scan"
                className="sp-cta-btn group inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full text-white text-sm font-semibold"
              >
                <span className="relative z-10 inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/18 ring-1 ring-inset ring-white/25 transition-transform duration-200 group-hover:scale-110">
                  <QrCode className="w-3.5 h-3.5" strokeWidth={2} />
                </span>
                <span className="relative z-10 tracking-[-0.01em]">Scan QR</span>
              </Link>
              <Link
                href="/guard/history"
                className="sp-press inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] text-[var(--sp-ink)] text-sm font-semibold hover:bg-[var(--sp-gray)] shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
              >
                <History className="w-4 h-4 shrink-0 text-[var(--sp-ink-secondary)]" strokeWidth={1.8} />
                Logs
              </Link>
            </div>

            {/* Inner Recessed Summary Tray */}
            <div className="mt-5 sp-tile p-3.5">
              <div className="flex items-center justify-between text-xs mb-3 px-0.5">
                <span className="font-semibold text-[var(--sp-ink)]">Gate status</span>
                <span className="text-[var(--sp-ink-secondary)] tabular-nums">Live counts</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <Link
                  href="/guard/history?status=exits"
                  className="sp-card-hover sp-press rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] p-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                      <LogOut className="w-3.5 h-3.5" strokeWidth={1.85} />
                    </span>
                  </div>
                  <p className="text-xl font-semibold tabular-nums text-[var(--sp-ink)] leading-none">
                    <CountUp value={approvedEntries} duration={650} />
                  </p>
                  <span className="text-[11px] font-medium text-[var(--sp-ink-secondary)] mt-1">
                    Exits
                  </span>
                </Link>

                <Link
                  href="/guard/history?status=returns"
                  className="sp-card-hover sp-press rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] p-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                      <LogIn className="w-3.5 h-3.5" strokeWidth={1.85} />
                    </span>
                  </div>
                  <p className="text-xl font-semibold tabular-nums text-[var(--sp-ink)] leading-none">
                    <CountUp value={completedReturns} duration={600} />
                  </p>
                  <span className="text-[11px] font-medium text-[var(--sp-ink-secondary)] mt-1">
                    Returns
                  </span>
                </Link>

                <Link
                  href="/guard/history"
                  className="sp-card-hover sp-press rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] p-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-500/10 text-red-600 dark:text-red-400">
                      <XCircle className="w-3.5 h-3.5" strokeWidth={1.85} />
                    </span>
                  </div>
                  <p className="text-xl font-semibold tabular-nums text-[var(--sp-ink)] leading-none">
                    <CountUp value={rejectedEntries} duration={620} />
                  </p>
                  <span className="text-[11px] font-medium text-[var(--sp-ink-secondary)] mt-1">
                    Blocked
                  </span>
                </Link>
              </div>
            </div>
          </section>

          {/* 2. Gate Verification Progress */}
          <section className="sp-card p-5 sp-enter sp-delay-2">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--sp-ink)] leading-snug">
                  Gate throughput
                </h2>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5 tabular-nums">
                  {progressMeta.desc}
                </p>
              </div>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tabular-nums shrink-0 ${progressMeta.badge}`}
              >
                <CountUp value={progressMeta.pct} suffix="%" duration={450} />
              </span>
            </div>

            <div className="h-4.5 w-full rounded-full sp-track-hatched p-0.5 flex items-center gap-0.5">
              {verifiedTotal > 0 && (
                <button
                  type="button"
                  onMouseEnter={() => setSelectedProgress("valid")}
                  onMouseLeave={() => setSelectedProgress(null)}
                  onClick={() => toggleProgress("valid")}
                  className="h-full rounded-full sp-progress-fill sp-progress-grow cursor-pointer"
                  style={{ width: `${Math.max(validPct, 8)}%` }}
                />
              )}
              {currentlyOutside > 0 && (
                <button
                  type="button"
                  onMouseEnter={() => setSelectedProgress("outside")}
                  onMouseLeave={() => setSelectedProgress(null)}
                  onClick={() => toggleProgress("outside")}
                  className="h-full rounded-full bg-[var(--sp-black)] dark:bg-white/85 sp-progress-grow cursor-pointer"
                  style={{ width: `${Math.max(outsidePct, 8)}%`, animationDelay: "220ms" }}
                />
              )}
              {rejectedEntries > 0 && (
                <button
                  type="button"
                  onMouseEnter={() => setSelectedProgress("rejected")}
                  onMouseLeave={() => setSelectedProgress(null)}
                  onClick={() => toggleProgress("rejected")}
                  className="h-full rounded-full bg-red-500/60 hover:bg-red-500 cursor-pointer"
                  style={{ width: `${Math.max(rejectedPct, 8)}%` }}
                />
              )}
            </div>

            <div className="mt-3.5 flex items-center justify-between gap-2 text-xs tabular-nums flex-wrap">
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => toggleProgress("valid")}
                  className="inline-flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <span className="w-2 h-2 rounded-full bg-[var(--sp-purple)]" />
                  <span className="font-semibold text-[var(--sp-ink)]">{approvedEntries}</span>
                  <span className="text-[var(--sp-ink-secondary)]">exits</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleProgress("valid")}
                  className="inline-flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-[var(--sp-ink)]">{completedReturns}</span>
                  <span className="text-[var(--sp-ink-secondary)]">returns</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleProgress("outside")}
                  className="inline-flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <span className="w-2 h-2 rounded-full bg-[var(--sp-black)] dark:bg-white/85" />
                  <span className="font-semibold text-[var(--sp-ink)]">{currentlyOutside}</span>
                  <span className="text-[var(--sp-ink-secondary)]">outside</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleProgress("rejected")}
                  className="inline-flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="font-semibold text-[var(--sp-ink)]">{rejectedEntries}</span>
                  <span className="text-[var(--sp-ink-secondary)]">rejected</span>
                </button>
              </div>
              <span className="text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                {totalActions} total
              </span>
            </div>
          </section>

          {/* 3. Guard Duty Card */}
          <section className="sp-card p-5 flex-1 sp-enter sp-delay-3">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-[18px] h-[18px] text-[var(--sp-ink-secondary)]" strokeWidth={1.6} />
                <h2 className="text-base font-medium text-[var(--sp-ink)]">Duty badge</h2>
              </div>
              <Link
                href="/guard/profile"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-xs font-medium text-[var(--sp-ink)] hover:bg-[var(--sp-lavender-soft)] transition-colors"
              >
                Profile
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3">
              <Link
                href="/guard/profile"
                className="xl:col-span-7 relative rounded-[20px] bg-[var(--sp-black)] dark:bg-[#222230] dark:border dark:border-white/12 text-white p-4 sp-id-grid sp-card-hover sp-press overflow-hidden flex flex-col justify-between min-h-[152px]"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-white text-black text-[11px] font-medium">
                    On Duty
                  </span>
                  <div className="flex -space-x-1.5" aria-hidden="true">
                    <span className="w-4 h-4 rounded-full bg-[var(--sp-purple)]" />
                    <span className="w-4 h-4 rounded-full bg-[var(--sp-lavender)] opacity-90" />
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-sm font-medium text-white truncate">
                    {guard.full_name || "Gate Guard"}
                  </p>
                  <p className="text-xs text-white/65 truncate mt-0.5">{guard.gate_name}</p>
                </div>

                <div className="mt-4 flex items-center justify-between text-[11px] tabular-nums">
                  <div>
                    <p className="text-white/50">Guard ID</p>
                    <p className="font-mono text-white mt-0.5">{guard.guard_id}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white/50">Status</p>
                    <p className="font-mono text-white mt-0.5">Active</p>
                  </div>
                </div>
              </Link>

              <Link
                href="/guard/scan"
                className="xl:col-span-5 rounded-[20px] sp-card-featured sp-card-hover sp-press p-4 flex flex-col justify-between min-h-[152px]"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-medium">
                    Scanner
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-white/80" strokeWidth={1.75} />
                </div>

                <div className="mt-4">
                  <p className="text-[11px] text-white/70">Live Gate</p>
                  <p className="text-sm font-medium text-white leading-snug mt-0.5">
                    Scan Student QR
                  </p>
                </div>

                <p className="text-[11px] font-mono text-white/80 mt-3 tabular-nums">
                  {activeQrCount} passes ready
                </p>
              </Link>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (8 cols) */}
        <div className="xl:col-span-8 flex flex-col gap-4 min-w-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* 2x2 KPI Grid */}
            <section className="lg:col-span-6 sp-card p-3 grid grid-cols-2 gap-3 sp-enter sp-delay-2">
              <Link
                href="/guard/scan"
                className="sp-card-featured sp-card-hover p-4 flex flex-col justify-between min-h-[126px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white/90">Outside Now</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/15">
                    <ScanLine className="w-4 h-4 text-white" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-white">
                    <CountUp value={currentlyOutside} duration={680} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-medium text-white tabular-nums">
                    Awaiting return scan
                  </span>
                </div>
              </Link>

              <Link
                href="/guard/history?status=exits"
                className="sp-tile sp-card-hover p-4 flex flex-col justify-between min-h-[126px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--sp-ink)]">Approved Exits</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)]">
                    <CheckCircle2 className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-[var(--sp-ink)]">
                    <CountUp value={approvedEntries} duration={600} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-[var(--sp-white)] text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                    Verified departures
                  </span>
                </div>
              </Link>

              <Link
                href="/guard/history"
                className="sp-tile sp-card-hover p-4 flex flex-col justify-between min-h-[126px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--sp-ink)]">Rejected Entries</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)]">
                    <XCircle className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-[var(--sp-ink)]">
                    <CountUp value={rejectedEntries} duration={620} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-[var(--sp-white)] text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                    Declined / blocked
                  </span>
                </div>
              </Link>

              <Link
                href="/guard/history?status=returns"
                className="sp-tile sp-card-hover p-4 flex flex-col justify-between min-h-[126px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--sp-ink)]">Completed Returns</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)]">
                    <ShieldCheck className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-[var(--sp-ink)]">
                    <CountUp value={completedReturns} duration={580} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-[var(--sp-white)] text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                    Returned to campus
                  </span>
                </div>
              </Link>
            </section>

            {/* 7-Day Gate Scan Bar Chart */}
            <section className="lg:col-span-6 sp-card p-5 flex flex-col sp-enter sp-delay-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--sp-ink)] leading-snug">
                  Weekly gate activity
                </h2>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                  Scans verified over the last 7 days
                </p>
              </div>

              <div className="mt-3.5 sp-tile p-4 flex-1 flex flex-col justify-between min-h-[218px]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold text-[var(--sp-ink)]">
                    {activeBucket
                      ? `${activeBucket.label}: ${activeBucket.valid} valid, ${activeBucket.other} other`
                      : "Valid and Other"}
                  </span>
                  <div className="flex items-center gap-3 text-[11px] text-[var(--sp-ink-secondary)] shrink-0">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-[3px] sp-bar-hatched" />
                      Valid
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--sp-black)] dark:bg-white/85" />
                      Other
                    </span>
                  </div>
                </div>

                <div className="flex items-stretch gap-3 flex-1 min-h-[158px]">
                  <div className="flex flex-col justify-between text-[11px] font-mono tabular-nums text-[var(--sp-ink-muted)] pb-6 pr-0.5 select-none">
                    {dailySeries.yTicks.map((tick) => (
                      <span key={tick} className="leading-none">
                        {String(tick).padStart(2, "0")}
                      </span>
                    ))}
                  </div>

                  <div className="relative flex-1 flex items-end justify-between gap-2 sm:gap-2.5">
                    <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
                      {dailySeries.yTicks.map((tick, idx) => (
                        <div
                          key={tick}
                          className={
                            idx === dailySeries.yTicks.length - 1
                              ? "w-full border-t border-transparent"
                              : "w-full border-t border-dashed border-[var(--sp-hairline-strong)]"
                          }
                        />
                      ))}
                    </div>

                    {dailySeries.buckets.map((bucket, idx) => {
                      const sum = bucket.valid + bucket.other
                      const validPctH = (bucket.valid / dailySeries.maxTotal) * 100
                      const otherPctH = (bucket.other / dailySeries.maxTotal) * 100
                      const isHovered = hoveredDay === bucket.key
                      const isDimmed = hoveredDay !== null && !isHovered

                      return (
                        <button
                          key={bucket.key}
                          type="button"
                          onMouseEnter={() => setHoveredDay(bucket.key)}
                          onMouseLeave={() => setHoveredDay(null)}
                          className={`relative z-10 flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer focus:outline-none transition-opacity duration-150 ${
                            isDimmed ? "opacity-45" : "opacity-100"
                          }`}
                        >
                          {isHovered && (
                            <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full px-2 py-1 rounded-lg bg-[var(--sp-black)] text-white text-[10px] font-medium whitespace-nowrap tabular-nums shadow-md z-20">
                              {bucket.valid}V · {bucket.other}O
                            </span>
                          )}
                          <div className="w-full max-w-[30px] flex-1 flex flex-col items-center justify-end gap-1 pb-0.5">
                            {sum === 0 ? (
                              <div className="w-full h-1.5 rounded-full bg-[var(--sp-hairline-strong)]" />
                            ) : (
                              <>
                                {bucket.valid > 0 && (
                                  <div
                                    className="w-full rounded-[6px] sp-bar-hatched sp-bar-grow"
                                    style={{
                                      height: `${Math.max(validPctH, 12)}%`,
                                      animationDelay: `${160 + idx * 45}ms`,
                                    }}
                                  />
                                )}
                                {bucket.other > 0 && (
                                  <div
                                    className="w-full rounded-[6px] bg-[var(--sp-black)] dark:bg-white/85 sp-bar-grow"
                                    style={{
                                      height: `${Math.max(otherPctH, 12)}%`,
                                      animationDelay: `${120 + idx * 45}ms`,
                                    }}
                                  />
                                )}
                              </>
                            )}
                          </div>
                          <span
                            className={`text-[11px] font-mono tabular-nums leading-none h-4 flex items-center ${
                              isHovered
                                ? "text-[var(--sp-ink)] font-semibold"
                                : "text-[var(--sp-ink-secondary)]"
                            }`}
                          >
                            {bucket.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Bottom Wide Recent Gate Verifications Table */}
          <section className="sp-card p-5 flex-1 sp-enter sp-delay-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-semibold text-[var(--sp-ink)] leading-snug">
                  Recent verification logs
                </h2>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                  Latest QR scans, campus exits, and return check-ins
                </p>
              </div>

              <div className="relative">
                <Search
                  className="w-4 h-4 text-[var(--sp-ink-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.6}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search logs..."
                  className="w-full sm:w-52 h-9 pl-9 pr-3 rounded-full bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] placeholder:text-[var(--sp-ink-secondary)] focus:outline-none focus:border-[var(--sp-purple)]"
                />
              </div>
            </div>

            {filteredLogs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--sp-hairline-strong)] py-10 text-center">
                <p className="text-sm font-semibold text-[var(--sp-ink)]">No scans logged yet</p>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
                  Open Scan QR Pass to verify student gate passes at the entrance.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[340px] overflow-y-auto pr-1">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-[var(--sp-white)]">
                    <tr className="sp-table-head text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-ink-secondary)]">
                      <th className="py-3 px-4 rounded-l-xl">Pass ID</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Result</th>
                      <th className="py-3 px-4 rounded-r-xl text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sp-hairline)] text-sm">
                    {filteredLogs.map((log) => (
                      <tr key={log.id} className="sp-table-row transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs text-[var(--sp-ink)]">
                          <span className="inline-flex px-2.5 py-1 rounded-lg bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] font-medium">
                            {log.passCode}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[var(--sp-ink)]">{log.studentName}</p>
                          <p className="text-xs text-[var(--sp-ink-secondary)]">
                            {log.rollNo} · {log.department}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-[var(--sp-ink)]">
                          {log.action.replace(/_/g, " ")}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              log.verification_result === "VALID"
                                ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                : log.verification_result === "PENDING"
                                ? "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                                : "bg-red-500/12 text-red-700 dark:text-red-300"
                            }`}
                          >
                            {log.verification_result}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs text-[var(--sp-ink-secondary)] whitespace-nowrap">
                          {formatDateTime(log.scanned_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-[var(--sp-hairline)] flex items-center justify-end">
              <Link
                href="/guard/history"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sp-purple)] hover:underline"
              >
                View full verification history
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
