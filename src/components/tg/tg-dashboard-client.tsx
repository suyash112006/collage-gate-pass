"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  Filter,
  Search,
  Send,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react"
import { CountUp } from "@/components/student/count-up"
import { StatusBadge } from "@/components/portal/status-badge"
import { StudentSelect } from "@/components/student/student-select"
import { getGatePassStatusMeta } from "@/lib/gate-pass-status"

export type TgDashboardPass = {
  id: string
  reason: string
  destination: string
  pass_date: string
  return_date: string
  leaving_time: string
  expected_return_time: string
  status: string
  created_at: string
  studentName: string
  rollNo: string
  department: string
}

interface TgDashboardClientProps {
  tg: {
    fullName: string
    firstName: string
    email: string
    teacherId: string
    department: string
  }
  passes: TgDashboardPass[]
  todayCount: number
}

function shortPassCode(id: string) {
  return `GP_${id.slice(-6).toUpperCase()}`
}

function formatShortDate(dateString: string) {
  if (!dateString) return "—"
  const d = new Date(dateString)
  if (Number.isNaN(d.getTime())) return dateString
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
  }).format(d)
}

function formatTableDate(dateString: string) {
  if (!dateString) return "—"
  const d = new Date(dateString)
  if (Number.isNaN(d.getTime())) return dateString
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(d)
}

function formatTime(timeString: string) {
  if (!timeString) return ""
  const [hours, minutes] = timeString.split(":")
  const h = parseInt(hours, 10)
  const m = parseInt(minutes, 10)
  if (Number.isNaN(h) || Number.isNaN(m)) return timeString
  const period = h >= 12 ? "PM" : "AM"
  const hr = h % 12 === 0 ? 12 : h % 12
  return `${hr}:${String(m).padStart(2, "0")} ${period}`
}

export function TgDashboardClient({ tg, passes, todayCount }: TgDashboardClientProps) {
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null)
  const [selectedProgress, setSelectedProgress] = useState<"approved" | "pending" | "declined" | null>(null)

  const totalCount = passes.length
  const pendingPasses = passes.filter(
    (p) => p.status === "pending" || p.status === "PENDING_TG"
  )
  const approvedPasses = passes.filter((p) => {
    const cat = getGatePassStatusMeta(p.status).category
    return cat === "approved" || cat === "active" || cat === "completed" || p.status === "PENDING_HOD" || p.status === "TG_APPROVED"
  })
  const declinedPasses = passes.filter(
    (p) => getGatePassStatusMeta(p.status).category === "rejected"
  )

  const pendingCount = pendingPasses.length
  const approvedCount = approvedPasses.length
  const declinedCount = declinedPasses.length
  const approvalPct = totalCount > 0 ? Math.round((approvedCount / totalCount) * 100) : 0
  const pendingPct = totalCount > 0 ? Math.round((pendingCount / totalCount) * 100) : 0
  const declinedPct = totalCount > 0 ? Math.round((declinedCount / totalCount) * 100) : 0

  const latestPendingOrRecent = pendingPasses[0] || passes[0] || null

  // Build 8-month stacked bar chart data (matching Student Portal)
  const monthlySeries = useMemo(() => {
    const now = new Date()
    const buckets: { key: string; label: string; approved: number; other: number }[] = []
    for (let i = 7; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const label = new Intl.DateTimeFormat("en-US", { month: "short" }).format(d)
      buckets.push({ key, label, approved: 0, other: 0 })
    }
    for (const p of passes) {
      const dateSource = p.created_at || p.pass_date
      if (!dateSource) continue
      const key = dateSource.slice(0, 7)
      const bucket = buckets.find((b) => b.key === key)
      if (!bucket) continue
      const cat = getGatePassStatusMeta(p.status).category
      if (cat === "approved" || cat === "active" || cat === "completed" || p.status === "PENDING_HOD" || p.status === "TG_APPROVED") {
        bucket.approved += 1
      } else {
        bucket.other += 1
      }
    }
    const rawMax = Math.max(4, ...buckets.map((b) => b.approved + b.other))
    const maxTotal = Math.ceil(rawMax / 2) * 2
    const yTicks = [maxTotal, Math.round(maxTotal * 0.66), Math.round(maxTotal * 0.33), 0]
    return { buckets, maxTotal, yTicks }
  }, [passes])

  const activeBucket = hoveredMonth
    ? monthlySeries.buckets.find((b) => b.key === hoveredMonth) || null
    : null

  const filteredPasses = useMemo(() => {
    const q = query.trim().toLowerCase()
    return passes
      .filter((p) => {
        if (statusFilter === "pending") {
          return p.status === "pending" || p.status === "PENDING_TG"
        }
        if (statusFilter === "approved") {
          const cat = getGatePassStatusMeta(p.status).category
          return cat === "approved" || cat === "active" || cat === "completed" || p.status === "PENDING_HOD" || p.status === "TG_APPROVED"
        }
        if (statusFilter === "rejected") {
          return getGatePassStatusMeta(p.status).category === "rejected"
        }
        return true
      })
      .filter((p) => {
        if (!q) return true
        return (
          p.studentName.toLowerCase().includes(q) ||
          p.rollNo.toLowerCase().includes(q) ||
          p.reason.toLowerCase().includes(q) ||
          p.destination.toLowerCase().includes(q) ||
          shortPassCode(p.id).toLowerCase().includes(q)
        )
      })
      .slice(0, 6)
  }, [passes, query, statusFilter])

  const activeProgressKey = selectedProgress || "approved"
  const progressMeta =
    activeProgressKey === "pending"
      ? {
          pct: pendingPct,
          desc: `${pendingCount} pending awaiting TG Stage 1 review`,
          badge: "bg-[var(--sp-black)] text-white dark:bg-white dark:text-black",
        }
      : activeProgressKey === "declined"
      ? {
          pct: declinedPct,
          desc: `${declinedCount} rejected out of ${totalCount} assigned passes`,
          badge: "bg-red-500/12 text-red-700 dark:text-red-400",
        }
      : {
          pct: approvalPct,
          desc: `${approvedCount} approved & forwarded to HOD`,
          badge: "bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]",
        }

  const toggleProgress = (key: "approved" | "pending" | "declined") =>
    setSelectedProgress((prev) => (prev === key ? null : key))

  return (
    <div className="space-y-4">
      {/* Page Title — Matches Student Portal compact window header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            {tg.firstName}&apos;s TG overview
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            Review student gate pass requests, add remarks, and forward approvals to HOD
          </p>
        </div>
        <Link
          href="/tg/pending"
          className="sm:hidden inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-[var(--sp-purple)] text-white text-sm font-medium transition-opacity hover:opacity-90"
        >
          <Clock className="w-4 h-4" strokeWidth={1.75} />
          Review pending ({pendingCount})
        </Link>
      </div>

      {/* Main 12-Column Bento Grid — Exact Student Portal Parity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* LEFT COLUMN (4 cols) */}
        <div className="xl:col-span-4 flex flex-col gap-4 min-w-0">
          {/* 1. Total Assigned Requests Hero Card */}
          <section className="sp-card p-5 sp-enter sp-delay-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--sp-ink-secondary)]">
                Total applications
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--sp-purple-soft)] text-xs font-semibold text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sp-purple)]" />
                {pendingCount > 0 ? `${pendingCount} pending` : "All clear"}
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2.5">
                <p className="text-[3.125rem] font-semibold tracking-[-0.04em] tabular-nums text-[var(--sp-ink)] leading-none">
                  <CountUp value={totalCount} duration={720} />
                </p>
                <span className="text-sm font-medium text-[var(--sp-ink-secondary)]">
                  gate passes
                </span>
              </div>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-[11px] font-medium text-[var(--sp-ink)] tabular-nums shrink-0">
                <CountUp value={todayCount} prefix="+" suffix=" today" duration={600} />
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] font-semibold tabular-nums">
                <CountUp value={approvalPct} suffix="%" duration={700} />
              </span>
              <span className="text-[var(--sp-ink-secondary)]">
                approved &amp; forwarded rate
              </span>
            </div>

            {/* Dual Action Pills */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link
                href="/tg/requests?status=pending"
                className="sp-cta-btn group inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full text-white text-sm font-semibold"
              >
                <span className="relative z-10 inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/18 ring-1 ring-inset ring-white/25 transition-transform duration-200 group-hover:scale-110">
                  <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                </span>
                <span className="relative z-10 tracking-[-0.01em]">Pending</span>
              </Link>
              <Link
                href="/tg/requests"
                className="sp-press inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] text-[var(--sp-ink)] text-sm font-semibold hover:bg-[var(--sp-gray)] shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
              >
                <FileText className="w-4 h-4 shrink-0 text-[var(--sp-ink-secondary)]" strokeWidth={1.8} />
                All passes
              </Link>
            </div>

            {/* Inner Recessed Summary Tray */}
            <div className="mt-5 sp-tile p-3.5">
              <div className="flex items-center justify-between text-xs mb-3 px-0.5">
                <span className="font-semibold text-[var(--sp-ink)]">Statuses</span>
                <span className="text-[var(--sp-ink-secondary)] tabular-nums">3 categories</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <Link
                  href="/tg/requests?status=approved"
                  className="sp-card-hover sp-press rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] p-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.85} />
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] font-medium">
                      {approvalPct}%
                    </span>
                  </div>
                  <p className="text-xl font-semibold tabular-nums text-[var(--sp-ink)] leading-none">
                    <CountUp value={approvedCount} duration={650} />
                  </p>
                  <span className="text-[11px] font-medium text-[var(--sp-ink-secondary)] mt-1">
                    Approved
                  </span>
                </Link>

                <Link
                  href="/tg/requests?status=pending"
                  className="sp-card-hover sp-press rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] p-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink)]">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.85} />
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[var(--sp-ink-secondary)] font-medium">
                      {pendingPct}%
                    </span>
                  </div>
                  <p className="text-xl font-semibold tabular-nums text-[var(--sp-ink)] leading-none">
                    <CountUp value={pendingCount} duration={600} />
                  </p>
                  <span className="text-[11px] font-medium text-[var(--sp-ink-secondary)] mt-1">
                    Pending
                  </span>
                </Link>

                <Link
                  href="/tg/requests?status=rejected"
                  className="sp-card-hover sp-press rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] p-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-500/10 text-red-600 dark:text-red-400">
                      <XCircle className="w-3.5 h-3.5" strokeWidth={1.85} />
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-red-600 dark:text-red-400 font-medium">
                      {declinedPct}%
                    </span>
                  </div>
                  <p className="text-xl font-semibold tabular-nums text-[var(--sp-ink)] leading-none">
                    <CountUp value={declinedCount} duration={620} />
                  </p>
                  <span className="text-[11px] font-medium text-[var(--sp-ink-secondary)] mt-1">
                    Rejected
                  </span>
                </Link>
              </div>
            </div>
          </section>

          {/* 2. Review Progress Bar Card */}
          <section className="sp-card p-5 sp-enter sp-delay-2">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--sp-ink)] leading-snug">
                  Review progress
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
              {approvedCount > 0 && (
                <button
                  type="button"
                  onMouseEnter={() => setSelectedProgress("approved")}
                  onMouseLeave={() => setSelectedProgress(null)}
                  onClick={() => toggleProgress("approved")}
                  className={`h-full rounded-full sp-progress-fill sp-progress-grow cursor-pointer transition-[transform,opacity] duration-200 ${
                    selectedProgress === "approved"
                      ? "scale-y-125 opacity-100"
                      : selectedProgress !== null
                      ? "opacity-35"
                      : "opacity-100"
                  }`}
                  style={{ width: `${(approvedCount / Math.max(totalCount, 1)) * 100}%` }}
                />
              )}
              {pendingCount > 0 && (
                <button
                  type="button"
                  onMouseEnter={() => setSelectedProgress("pending")}
                  onMouseLeave={() => setSelectedProgress(null)}
                  onClick={() => toggleProgress("pending")}
                  className={`h-full rounded-full bg-[var(--sp-black)] dark:bg-white/85 sp-progress-grow cursor-pointer transition-[transform,opacity] duration-200 ${
                    selectedProgress === "pending"
                      ? "scale-y-125 opacity-100"
                      : selectedProgress !== null
                      ? "opacity-35"
                      : "opacity-100"
                  }`}
                  style={{
                    width: `${Math.max((pendingCount / Math.max(totalCount, 1)) * 100, 3)}%`,
                    animationDelay: "280ms",
                  }}
                />
              )}
              {declinedCount > 0 && (
                <button
                  type="button"
                  onMouseEnter={() => setSelectedProgress("declined")}
                  onMouseLeave={() => setSelectedProgress(null)}
                  onClick={() => toggleProgress("declined")}
                  className={`h-full rounded-full cursor-pointer transition-[transform,opacity,background-color] duration-200 ${
                    selectedProgress === "declined"
                      ? "bg-red-500 scale-y-125 opacity-100"
                      : selectedProgress !== null
                      ? "bg-transparent opacity-40"
                      : "bg-red-500/40 hover:bg-red-500/70"
                  }`}
                  style={{ width: `${(declinedCount / Math.max(totalCount, 1)) * 100}%` }}
                />
              )}
            </div>

            <div className="mt-3.5 flex items-center justify-between gap-2 text-xs tabular-nums flex-wrap">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { key: "approved" as const, count: approvedCount, label: "approved", dot: "bg-[var(--sp-purple)]" },
                    { key: "pending" as const, count: pendingCount, label: "pending", dot: "bg-[var(--sp-black)] dark:bg-white/85" },
                    { key: "declined" as const, count: declinedCount, label: "rejected", dot: "bg-red-500" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onMouseEnter={() => setSelectedProgress(item.key)}
                    onMouseLeave={() => setSelectedProgress(null)}
                    onClick={() => toggleProgress(item.key)}
                    className="sp-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full cursor-pointer hover:bg-[var(--sp-gray)]/80"
                  >
                    <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                    <span className="font-semibold text-[var(--sp-ink)]">{item.count}</span>
                    <span className="text-[var(--sp-ink-secondary)]">{item.label}</span>
                  </button>
                ))}
              </div>
              <span className="text-[var(--sp-ink-secondary)] font-medium pr-1">
                {totalCount} total
              </span>
            </div>
          </section>

          {/* 3. TG Faculty ID Card + Workflow Status Tile (matching Pass cards) */}
          <section className="sp-card p-5 flex-1 sp-enter sp-delay-3">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-[18px] h-[18px] text-[var(--sp-ink-secondary)]" strokeWidth={1.6} />
                <h2 className="text-base font-medium text-[var(--sp-ink)]">Guardian card</h2>
              </div>
              <Link
                href="/tg/students"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-xs font-medium text-[var(--sp-ink)] hover:bg-[var(--sp-lavender-soft)] transition-colors"
              >
                <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                Students
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3">
              {/* Matte Black TG ID Card */}
              <Link
                href="/tg/profile"
                className="xl:col-span-7 relative rounded-[20px] bg-[var(--sp-black)] dark:bg-[#222230] dark:border dark:border-white/12 text-white p-4 sp-id-grid sp-card-hover sp-press overflow-hidden flex flex-col justify-between min-h-[152px]"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-white text-black text-[11px] font-medium">
                    TG Active
                  </span>
                  <div className="flex -space-x-1.5" aria-hidden="true">
                    <span className="w-4 h-4 rounded-full bg-[var(--sp-purple)]" />
                    <span className="w-4 h-4 rounded-full bg-[var(--sp-lavender)] opacity-90" />
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-sm font-medium text-white truncate">{tg.fullName}</p>
                  <p className="text-xs text-white/65 truncate mt-0.5">{tg.department}</p>
                </div>

                <div className="mt-4 flex items-center justify-between text-[11px] tabular-nums">
                  <div>
                    <p className="text-white/50">Teacher ID</p>
                    <p className="font-mono text-white mt-0.5">{tg.teacherId}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white/50">Role</p>
                    <p className="font-mono text-white mt-0.5">Stage 1</p>
                  </div>
                </div>
              </Link>

              {/* Featured Purple Next Review Card */}
              <Link
                href={latestPendingOrRecent ? `/tg/requests/${latestPendingOrRecent.id}` : "/tg/pending"}
                className="xl:col-span-5 rounded-[20px] sp-card-featured sp-card-hover sp-press p-4 flex flex-col justify-between min-h-[152px]"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-medium">
                    {latestPendingOrRecent ? "Next" : "Clear"}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-white/80" strokeWidth={1.75} />
                </div>

                <div className="mt-4">
                  <p className="text-[11px] text-white/70">
                    {pendingCount > 0 ? "Needs review" : "Latest pass"}
                  </p>
                  <p className="text-sm font-medium text-white leading-snug mt-0.5 line-clamp-2">
                    {latestPendingOrRecent ? latestPendingOrRecent.studentName : "All reviewed"}
                  </p>
                </div>

                <p className="text-[11px] font-mono text-white/80 mt-3 tabular-nums">
                  {latestPendingOrRecent ? formatShortDate(latestPendingOrRecent.pass_date) : "Queue clear"}
                </p>
              </Link>
            </div>

            {/* Stage 1 Workflow Note (No QR Generation on TG) */}
            <div className="mt-4 pt-4 border-t border-[var(--sp-hairline)]">
              <div className="sp-tile p-3.5 flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] flex items-center justify-center shrink-0">
                  <Send className="w-4 h-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--sp-ink)] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[var(--sp-purple)]" />
                    Forwarding Workflow Active
                  </p>
                  <p className="text-[11px] text-[var(--sp-ink-secondary)] mt-0.5">
                    Approved passes automatically route to HOD for final QR issuance.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (8 cols) */}
        <div className="xl:col-span-8 flex flex-col gap-4 min-w-0">
          {/* Top Row: 2x2 KPI Grid + 8-Month Stacked Activity Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* 2x2 KPI Grid */}
            <section className="lg:col-span-6 sp-card p-3 grid grid-cols-2 gap-3 sp-enter sp-delay-2">
              <Link
                href="/tg/requests?status=pending"
                className="sp-card-featured sp-card-hover p-4 flex flex-col justify-between min-h-[126px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white/90">Pending</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/15">
                    <Clock className="w-4 h-4 text-white" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-white">
                    <CountUp value={pendingCount} duration={680} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-medium text-white tabular-nums">
                    Awaiting TG review
                  </span>
                </div>
              </Link>

              <Link
                href="/tg/requests?status=approved"
                className="sp-tile sp-card-hover p-4 flex flex-col justify-between min-h-[126px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--sp-ink)]">Approved</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)]">
                    <CheckCircle2 className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-[var(--sp-ink)]">
                    <CountUp value={approvedCount} duration={600} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-[var(--sp-white)] text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                    Forwarded to HOD
                  </span>
                </div>
              </Link>

              <Link
                href="/tg/requests?status=rejected"
                className="sp-tile sp-card-hover p-4 flex flex-col justify-between min-h-[126px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--sp-ink)]">Rejected</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)]">
                    <XCircle className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-[var(--sp-ink)]">
                    <CountUp value={declinedCount} duration={620} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-[var(--sp-white)] text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                    Declined requests
                  </span>
                </div>
              </Link>

              <Link
                href="/tg/requests"
                className="sp-tile sp-card-hover p-4 flex flex-col justify-between min-h-[126px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--sp-ink)]">Today</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)]">
                    <CalendarDays className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-[var(--sp-ink)]">
                    <CountUp value={todayCount} duration={580} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-[var(--sp-white)] text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                    Applications today
                  </span>
                </div>
              </Link>
            </section>

            {/* Stacked Monthly Bar Chart (matching Student Portal "Pass activity") */}
            <section className="lg:col-span-6 sp-card p-5 flex flex-col sp-enter sp-delay-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--sp-ink)] leading-snug">
                  Review activity
                </h2>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                  Assigned gate pass volume over the last 8 months
                </p>
              </div>

              <div className="mt-3.5 sp-tile p-4 flex-1 flex flex-col justify-between min-h-[218px]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold text-[var(--sp-ink)]">
                    {activeBucket
                      ? `${activeBucket.label}: ${activeBucket.approved} approved, ${activeBucket.other} other`
                      : "Approved and Other"}
                  </span>
                  <div className="flex items-center gap-3 text-[11px] text-[var(--sp-ink-secondary)] shrink-0">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-[3px] sp-bar-hatched" />
                      Approved
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--sp-black)] dark:bg-white/85" />
                      Other
                    </span>
                  </div>
                </div>

                <div className="flex items-stretch gap-3 flex-1 min-h-[158px]">
                  <div className="flex flex-col justify-between text-[11px] font-mono tabular-nums text-[var(--sp-ink-muted)] pb-6 pr-0.5 select-none">
                    {monthlySeries.yTicks.map((tick) => (
                      <span key={tick} className="leading-none">
                        {String(tick).padStart(2, "0")}
                      </span>
                    ))}
                  </div>

                  <div className="relative flex-1 flex items-end justify-between gap-2 sm:gap-2.5">
                    <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
                      {monthlySeries.yTicks.map((tick, idx) => (
                        <div
                          key={tick}
                          className={
                            idx === monthlySeries.yTicks.length - 1
                              ? "w-full border-t border-transparent"
                              : "w-full border-t border-dashed border-[var(--sp-hairline-strong)]"
                          }
                        />
                      ))}
                    </div>

                    {monthlySeries.buckets.map((bucket, idx) => {
                      const total = bucket.approved + bucket.other
                      const approvedPctH = (bucket.approved / monthlySeries.maxTotal) * 100
                      const otherPctH = (bucket.other / monthlySeries.maxTotal) * 100
                      const isHovered = hoveredMonth === bucket.key
                      const isDimmed = hoveredMonth !== null && !isHovered

                      return (
                        <button
                          key={bucket.key}
                          type="button"
                          onMouseEnter={() => setHoveredMonth(bucket.key)}
                          onMouseLeave={() => setHoveredMonth(null)}
                          className={`relative z-10 flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer focus:outline-none transition-opacity duration-150 ${
                            isDimmed ? "opacity-45" : "opacity-100"
                          }`}
                        >
                          {isHovered && (
                            <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full px-2 py-1 rounded-lg bg-[var(--sp-black)] text-white text-[10px] font-medium whitespace-nowrap tabular-nums shadow-md z-20">
                              {bucket.approved}A · {bucket.other}O
                            </span>
                          )}
                          <div className="w-full max-w-[30px] flex-1 flex flex-col items-center justify-end gap-1 pb-0.5">
                            {total === 0 ? (
                              <div className="w-full h-1.5 rounded-full bg-[var(--sp-hairline-strong)]" />
                            ) : (
                              <>
                                {bucket.approved > 0 && (
                                  <div
                                    className="w-full rounded-[6px] sp-bar-hatched sp-bar-grow"
                                    style={{
                                      height: `${Math.max(approvedPctH, 12)}%`,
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

          {/* Bottom Wide Recent Gate Passes Table (matching Student Portal) */}
          <section className="sp-card p-5 flex-1 sp-enter sp-delay-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-semibold text-[var(--sp-ink)] leading-snug">
                  Recent student requests
                </h2>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                  Showing {filteredPasses.length} of {passes.length} assigned requests
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-[var(--sp-ink-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.6}
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search"
                    className="w-full sm:w-44 h-9 pl-9 pr-3 rounded-full bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] placeholder:text-[var(--sp-ink-secondary)] focus:outline-none focus:border-[var(--sp-purple)]"
                  />
                </div>
                <div className="w-full sm:w-36">
                  <StudentSelect
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={[
                      { value: "all", label: "All statuses", icon: <Filter className="w-3.5 h-3.5" /> },
                      { value: "pending", label: "Pending" },
                      { value: "approved", label: "Approved" },
                      { value: "rejected", label: "Rejected" },
                    ]}
                  />
                </div>
              </div>
            </div>

            {filteredPasses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--sp-hairline-strong)] py-10 text-center">
                <p className="text-sm font-semibold text-[var(--sp-ink)]">No matching requests</p>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
                  Adjust your search or status filter to view more applications.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="sp-table-head text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-ink-secondary)]">
                      <th className="py-3 px-4 rounded-l-xl">Pass ID</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Activity</th>
                      <th className="py-3 px-4">Schedule</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 rounded-r-xl text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sp-hairline)] text-sm">
                    {filteredPasses.map((p) => (
                      <tr key={p.id} className="sp-table-row transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Link
                            href={`/tg/requests/${p.id}`}
                            className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] font-mono text-xs font-medium text-[var(--sp-ink)]"
                          >
                            {shortPassCode(p.id)}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4">
                          <Link href={`/tg/requests/${p.id}`} className="block">
                            <p className="font-semibold text-[var(--sp-ink)] leading-snug">
                              {p.studentName}
                            </p>
                            <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                              {p.rollNo} · {p.department}
                            </p>
                          </Link>
                        </td>
                        <td className="py-3.5 px-4">
                          <Link href={`/tg/requests/${p.id}`} className="block">
                            <p className="font-medium text-[var(--sp-ink)] leading-snug">
                              {p.reason}
                            </p>
                            <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                              {p.destination}
                            </p>
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-[var(--sp-ink)] whitespace-nowrap tabular-nums">
                          {formatTime(p.leaving_time)} to {formatTime(p.expected_return_time)}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs text-[var(--sp-ink-secondary)] whitespace-nowrap">
                          <Link
                            href={`/tg/requests/${p.id}`}
                            className="inline-flex items-center gap-1.5 hover:text-[var(--sp-purple)]"
                          >
                            {formatTableDate(p.pass_date)}
                            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-[var(--sp-hairline)] flex items-center justify-end">
              <Link
                href="/tg/requests"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sp-purple)] hover:underline"
              >
                View all assigned applications
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
