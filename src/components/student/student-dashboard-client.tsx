"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  CornerDownLeft,
  CreditCard,
  FilePlus,
  FileText,
  Filter,
  HeartPulse,
  Home,
  Landmark,
  MapPin,
  Maximize2,
  Plus,
  Search,
  X,
  XCircle,
} from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { StudentStatusPill } from "./student-status-pill"
import { getGatePassStatusMeta, isQrReadyStatus } from "@/lib/gate-pass-status"
import { CountUp } from "./count-up"
import { GuardianMark } from "@/components/ui/guardian-logo"

export type DashboardGatePass = {
  id: string
  reason: string
  destination: string
  pass_date: string
  return_date: string
  leaving_time: string
  expected_return_time: string
  additional_info: string | null
  status: string
  tg_remark: string | null
  created_at: string
}

export type DashboardStudentInfo = {
  fullName: string
  firstName: string
  studentId: string
  rollNo: string
  department: string
  year: string
  division: string
}

interface StudentDashboardClientProps {
  student: DashboardStudentInfo
  passes: DashboardGatePass[]
}

function formatShortDate(dateString: string) {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date)
}

function formatTableDate(dateString: string) {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date)
}

function formatTime(timeString: string) {
  if (!timeString) return ""
  const parts = timeString.split(":")
  const date = new Date()
  date.setHours(parseInt(parts[0], 10) || 0)
  date.setMinutes(parseInt(parts[1], 10) || 0)
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date)
}

function shortPassCode(id: string) {
  return `GP_${id.slice(-6).toUpperCase()}`
}

function ActivityIcon({ reason, className }: { reason: string; className?: string }) {
  const r = reason.toLowerCase()
  if (r.includes("medical") || r.includes("clinic") || r.includes("hospital") || r.includes("dental") || r.includes("optician")) {
    return <HeartPulse className={className} strokeWidth={1.75} />
  }
  if (r.includes("library") || r.includes("research") || r.includes("book")) {
    return <BookOpen className={className} strokeWidth={1.75} />
  }
  if (r.includes("bank") || r.includes("atm")) {
    return <Landmark className={className} strokeWidth={1.75} />
  }
  if (r.includes("home") || r.includes("family")) {
    return <Home className={className} strokeWidth={1.75} />
  }
  if (r.includes("intern") || r.includes("tech") || r.includes("project") || r.includes("hackathon") || r.includes("workshop")) {
    return <Briefcase className={className} strokeWidth={1.75} />
  }
  return <MapPin className={className} strokeWidth={1.75} />
}

export function StudentDashboardClient({ student, passes }: StudentDashboardClientProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "declined">("all")
  const [filterOpen, setFilterOpen] = useState(false)
  const filterRef = useRef<HTMLDivElement>(null)
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null)
  const [qrModalOpen, setQrModalOpen] = useState(false)
  const [selectedProgress, setSelectedProgress] = useState<"approved" | "pending" | "declined" | null>(null)

  useEffect(() => {
    document.body.style.overflow = qrModalOpen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [qrModalOpen])

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setFilterOpen(false)
      }
    }
    function handleEsc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setFilterOpen(false)
        setQrModalOpen(false)
      }
    }
    document.addEventListener("mousedown", handleOutside)
    document.addEventListener("keydown", handleEsc)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      document.removeEventListener("keydown", handleEsc)
    }
  }, [])

  const totalCount = passes.length
  const approvedCount = passes.filter((p) => {
    const cat = getGatePassStatusMeta(p.status).category
    return cat === "approved" || cat === "active" || cat === "completed"
  }).length
  const pendingCount = passes.filter((p) => getGatePassStatusMeta(p.status).category === "pending").length
  const declinedCount = passes.filter((p) => getGatePassStatusMeta(p.status).category === "rejected").length
  const approvalPct = totalCount > 0 ? Math.round((approvedCount / totalCount) * 100) : 0

  const thisMonthCount = useMemo(() => {
    const now = new Date()
    return passes.filter((p) => {
      const d = new Date(p.created_at)
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    }).length
  }, [passes])

  // Real monthly stacked bar data (last 8 months)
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
      const d = new Date(p.created_at)
      if (Number.isNaN(d.getTime())) continue
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const bucket = buckets.find((b) => b.key === key)
      if (!bucket) continue
      const cat = getGatePassStatusMeta(p.status).category
      if (cat === "approved" || cat === "active" || cat === "completed") bucket.approved += 1
      else bucket.other += 1
    }

    const rawMax = Math.max(4, ...buckets.map((b) => b.approved + b.other))
    const maxTotal = rawMax % 2 === 0 ? rawMax : rawMax + 1
    const yTicks = [maxTotal, Math.round(maxTotal * 0.66), Math.round(maxTotal * 0.33), 0].filter(
      (v, i, arr) => arr.indexOf(v) === i
    )
    return { buckets, maxTotal, yTicks }
  }, [passes])

  const activeBucket = hoveredMonth
    ? monthlySeries.buckets.find((b) => b.key === hoveredMonth) || null
    : null

  const filteredPasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return passes.filter((p) => {
      const matchesStatus = statusFilter === "all" || p.status === statusFilter
      if (!matchesStatus) return false
      if (!q) return true
      return (
        p.reason.toLowerCase().includes(q) ||
        p.destination.toLowerCase().includes(q) ||
        shortPassCode(p.id).toLowerCase().includes(q)
      )
    })
  }, [passes, searchQuery, statusFilter])

  const visiblePasses = filteredPasses.slice(0, 6)
  const latestApproved = passes.find((p) => isQrReadyStatus(p.status)) || null
  const latestApprovedOrRecent = latestApproved || passes[0] || null
  const activeQrPayload = latestApproved
    ? `GUARDIAN:${shortPassCode(latestApproved.id)}|${student.studentId}|${latestApproved.pass_date}|${latestApproved.leaving_time}-${latestApproved.expected_return_time}`
    : ""

  return (
    <div className="space-y-4">
      {/* Page Title — Compact full-width window header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            {student.firstName}&apos;s overview
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            Track your gate pass requests, review approval status, and manage campus exits
          </p>
        </div>
        <Link
          href="/student/create-pass"
          className="sm:hidden inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-[var(--sp-purple)] text-white text-sm font-medium transition-opacity hover:opacity-90"
        >
          <FilePlus className="w-4 h-4" strokeWidth={1.75} />
          Apply pass
        </Link>
      </div>

      {/* Main Bento Grid — Full-width compact layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* LEFT COLUMN (4 cols) */}
        <div className="xl:col-span-4 flex flex-col gap-4 min-w-0">
          {/* 1. Total Passes Hero Card (enhanced) */}
          <section className="sp-card p-5 sp-enter sp-delay-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[var(--sp-ink-secondary)]">
                Total requests
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--sp-purple-soft)] text-xs font-semibold text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sp-purple)]" />
                {pendingCount > 0 ? `${pendingCount} open` : "All clear"}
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
                <CountUp value={thisMonthCount} prefix="+" suffix=" this month" duration={600} />
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] font-semibold tabular-nums">
                <CountUp value={approvalPct} suffix="%" duration={700} />
              </span>
              <span className="text-[var(--sp-ink-secondary)]">
                approval rate across all requests
              </span>
            </div>

            {/* Dual Action Pills */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link
                href="/student/create-pass"
                className="sp-cta-btn group inline-flex items-center justify-center gap-2.5 h-11 px-4 rounded-full text-white text-sm font-semibold"
              >
                <span className="relative z-10 inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/18 ring-1 ring-inset ring-white/25 transition-transform duration-200 group-hover:scale-110">
                  <FilePlus className="w-3.5 h-3.5" strokeWidth={2} />
                </span>
                <span className="relative z-10 tracking-[-0.01em]">Apply pass</span>
              </Link>
              <Link
                href="/student/passes"
                className="sp-press inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] text-[var(--sp-ink)] text-sm font-semibold hover:bg-[var(--sp-gray)] shadow-[0_2px_8px_rgba(0,0,0,0.03)]"
              >
                <FileText className="w-4 h-4 shrink-0 text-[var(--sp-ink-secondary)]" strokeWidth={1.8} />
                My passes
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
                  href="/student/passes"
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
                  href="/student/passes"
                  className="sp-card-hover sp-press rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] p-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink)]">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.85} />
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[var(--sp-ink-secondary)] font-medium">
                      <CountUp value={totalCount > 0 ? Math.round((pendingCount / totalCount) * 100) : 0} suffix="%" duration={650} />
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
                  href="/student/passes"
                  className="sp-card-hover sp-press rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] p-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-500/10 text-red-600 dark:text-red-400">
                      <XCircle className="w-3.5 h-3.5" strokeWidth={1.85} />
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-red-600 dark:text-red-400 font-medium">
                      <CountUp value={totalCount > 0 ? Math.round((declinedCount / totalCount) * 100) : 0} suffix="%" duration={650} />
                    </span>
                  </div>
                  <p className="text-xl font-semibold tabular-nums text-[var(--sp-ink)] leading-none">
                    <CountUp value={declinedCount} duration={620} />
                  </p>
                  <span className="text-[11px] font-medium text-[var(--sp-ink-secondary)] mt-1">
                    Declined
                  </span>
                </Link>
              </div>
            </div>
          </section>

          {/* 2. Approval Progress Bar Card (interactive click-to-highlight) */}
          <section className="sp-card p-5 sp-enter sp-delay-2">
            {(() => {
              const activeKey = selectedProgress || "approved"
              const pendingPct = totalCount > 0 ? Math.round((pendingCount / totalCount) * 100) : 0
              const declinedPct = totalCount > 0 ? Math.round((declinedCount / totalCount) * 100) : 0
              const meta =
                activeKey === "pending"
                  ? {
                      pct: pendingPct,
                      desc: `${pendingCount} pending awaiting TG review`,
                      badge: "bg-[var(--sp-black)] text-white dark:bg-white dark:text-black",
                    }
                  : activeKey === "declined"
                  ? {
                      pct: declinedPct,
                      desc: `${declinedCount} declined out of ${totalCount} submitted passes`,
                      badge: "bg-red-500/12 text-red-700 dark:text-red-400",
                    }
                  : {
                      pct: approvalPct,
                      desc: `${approvedCount} approved out of ${totalCount} submitted passes`,
                      badge: "bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]",
                    }

              const toggle = (key: "approved" | "pending" | "declined") =>
                setSelectedProgress((prev) => (prev === key ? null : key))

              const hoverOn = (key: "approved" | "pending" | "declined") =>
                setSelectedProgress(key)

              const hoverOff = () => setSelectedProgress(null)

              return (
                <>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="text-base font-semibold text-[var(--sp-ink)] leading-snug">
                        Approval progress
                      </h2>
                      <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5 tabular-nums transition-opacity duration-200">
                        {meta.desc}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tabular-nums shrink-0 transition-colors duration-200 ${meta.badge}`}
                    >
                      <CountUp value={meta.pct} suffix="%" duration={450} />
                    </span>
                  </div>

                  <div className="h-4.5 w-full rounded-full sp-track-hatched p-0.5 flex items-center gap-0.5">
                    {approvedCount > 0 && (
                      <button
                        type="button"
                        onMouseEnter={() => hoverOn("approved")}
                        onMouseLeave={hoverOff}
                        onFocus={() => hoverOn("approved")}
                        onBlur={hoverOff}
                        onClick={() => toggle("approved")}
                        aria-label={`Highlight approved (${approvedCount})`}
                        aria-pressed={selectedProgress === "approved"}
                        className={`h-full rounded-full sp-progress-fill sp-progress-grow cursor-pointer transition-[transform,opacity,box-shadow] duration-200 focus:outline-none ${
                          selectedProgress === "approved"
                            ? "scale-y-125 shadow-[0_3px_12px_rgba(137,66,254,0.45)] opacity-100 z-10"
                            : selectedProgress !== null
                            ? "opacity-35 hover:opacity-70"
                            : "opacity-100 hover:brightness-105"
                        }`}
                        style={{ width: `${(approvedCount / totalCount) * 100}%` }}
                      />
                    )}
                    {pendingCount > 0 && (
                      <button
                        type="button"
                        onMouseEnter={() => hoverOn("pending")}
                        onMouseLeave={hoverOff}
                        onFocus={() => hoverOn("pending")}
                        onBlur={hoverOff}
                        onClick={() => toggle("pending")}
                        aria-label={`Highlight pending (${pendingCount})`}
                        aria-pressed={selectedProgress === "pending"}
                        className={`h-full rounded-full bg-[var(--sp-black)] dark:bg-white/85 sp-progress-grow cursor-pointer transition-[transform,opacity,box-shadow] duration-200 focus:outline-none ${
                          selectedProgress === "pending"
                            ? "scale-y-125 shadow-[0_3px_10px_rgba(0,0,0,0.35)] opacity-100 z-10"
                            : selectedProgress !== null
                            ? "opacity-35 hover:opacity-70"
                            : "opacity-100"
                        }`}
                        style={{
                          width: `${Math.max((pendingCount / totalCount) * 100, 3)}%`,
                          animationDelay: "280ms",
                        }}
                      />
                    )}
                    {declinedCount > 0 && (
                      <button
                        type="button"
                        onMouseEnter={() => hoverOn("declined")}
                        onMouseLeave={hoverOff}
                        onFocus={() => hoverOn("declined")}
                        onBlur={hoverOff}
                        onClick={() => toggle("declined")}
                        aria-label={`Highlight declined (${declinedCount})`}
                        aria-pressed={selectedProgress === "declined"}
                        className={`h-full rounded-full cursor-pointer transition-[transform,opacity,background-color,box-shadow] duration-200 focus:outline-none ${
                          selectedProgress === "declined"
                            ? "bg-red-500 scale-y-125 shadow-[0_3px_10px_rgba(239,68,68,0.4)] opacity-100 z-10"
                            : selectedProgress !== null
                            ? "bg-red-500/25 opacity-40"
                            : "bg-red-500/40 hover:bg-red-500/70"
                        }`}
                        style={{ width: `${(declinedCount / totalCount) * 100}%` }}
                      />
                    )}
                  </div>

                  <div className="mt-3.5 flex items-center justify-between gap-2 text-xs tabular-nums flex-wrap">
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          {
                            key: "approved" as const,
                            count: approvedCount,
                            label: "approved",
                            dot: "bg-[var(--sp-purple)]",
                            activeClass: "bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] ring-1 ring-[var(--sp-purple)]/25",
                          },
                          {
                            key: "pending" as const,
                            count: pendingCount,
                            label: "pending",
                            dot: "bg-[var(--sp-black)] dark:bg-white/85",
                            activeClass: "bg-[var(--sp-gray)] dark:bg-white/15 text-[var(--sp-ink)] ring-1 ring-[var(--sp-hairline-strong)]",
                          },
                          {
                            key: "declined" as const,
                            count: declinedCount,
                            label: "declined",
                            dot: "bg-red-500",
                            activeClass: "bg-red-500/10 text-red-700 dark:text-red-400 ring-1 ring-red-500/25",
                          },
                        ] as const
                      ).map((item) => {
                        const isSelected = selectedProgress === item.key
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onMouseEnter={() => hoverOn(item.key)}
                            onMouseLeave={hoverOff}
                            onFocus={() => hoverOn(item.key)}
                            onBlur={hoverOff}
                            onClick={() => toggle(item.key)}
                            aria-pressed={isSelected}
                            className={`sp-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full cursor-pointer transition-colors duration-150 ${
                              isSelected
                                ? item.activeClass
                                : "text-[var(--sp-ink)] hover:bg-[var(--sp-gray)]/80"
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full transition-colors ${item.dot}`} />
                            <span className="font-semibold">
                              <CountUp value={item.count} duration={550} />
                            </span>
                            <span className={isSelected ? "font-medium" : "text-[var(--sp-ink-secondary)]"}>
                              {item.label}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                    <span className="text-[var(--sp-ink-secondary)] font-medium pr-1">
                      <CountUp value={totalCount} suffix=" total" duration={600} />
                    </span>
                  </div>
                </>
              )
            })()}
          </section>

          {/* 3. Digital Campus Pass Cards (matching "My Cards") */}
          <section className="sp-card p-5 flex-1 sp-enter sp-delay-3">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-[18px] h-[18px] text-[var(--sp-ink-secondary)]" strokeWidth={1.6} />
                <h2 className="text-base font-medium text-[var(--sp-ink)]">Pass cards</h2>
              </div>
              <Link
                href="/student/create-pass"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-xs font-medium text-[var(--sp-ink)] hover:bg-[var(--sp-lavender-soft)] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                New pass
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3">
              {/* Primary Matte Black Student ID Card */}
              <Link
                href="/student/profile"
                className="xl:col-span-7 relative rounded-[20px] bg-[var(--sp-black)] dark:bg-[#222230] dark:border dark:border-white/12 text-white p-4 sp-id-grid sp-card-hover sp-press overflow-hidden flex flex-col justify-between min-h-[152px]"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-white text-black text-[11px] font-medium">
                    Active
                  </span>
                  <div className="flex -space-x-1.5" aria-hidden="true">
                    <span className="w-4 h-4 rounded-full bg-[var(--sp-purple)]" />
                    <span className="w-4 h-4 rounded-full bg-[var(--sp-lavender)] opacity-90" />
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-sm font-medium text-white truncate">{student.fullName}</p>
                  <p className="text-xs text-white/65 truncate mt-0.5">{student.department}</p>
                </div>

                <div className="mt-4 flex items-center justify-between text-[11px] tabular-nums">
                  <div>
                    <p className="text-white/50">Student ID</p>
                    <p className="font-mono text-white mt-0.5">{student.studentId}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white/50">Roll</p>
                    <p className="font-mono text-white mt-0.5">{student.rollNo}</p>
                  </div>
                </div>
              </Link>

              {/* Secondary Purple Latest Pass Card */}
              <Link
                href={latestApprovedOrRecent ? `/student/passes/${latestApprovedOrRecent.id}` : "/student/create-pass"}
                className="xl:col-span-5 rounded-[20px] sp-card-featured sp-card-hover sp-press p-4 flex flex-col justify-between min-h-[152px]"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-medium capitalize">
                    {latestApprovedOrRecent ? latestApprovedOrRecent.status : "Ready"}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-white/80" strokeWidth={1.75} />
                </div>

                <div className="mt-4">
                  <p className="text-[11px] text-white/70">
                    {latestApprovedOrRecent ? "Latest pass" : "First pass"}
                  </p>
                  <p className="text-sm font-medium text-white leading-snug mt-0.5 line-clamp-2">
                    {latestApprovedOrRecent ? latestApprovedOrRecent.destination : "Submit request"}
                  </p>
                </div>

                <p className="text-[11px] font-mono text-white/80 mt-3 tabular-nums">
                  {latestApprovedOrRecent
                    ? formatShortDate(latestApprovedOrRecent.pass_date)
                    : `${student.year} Yr · ${student.division}`}
                </p>
              </Link>
            </div>

            {/* Active Gate Pass QR Card (fills lower space cleanly) */}
            <div className="mt-4 pt-4 border-t border-[var(--sp-hairline)]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-[var(--sp-ink)]">
                  My Active Gate Pass
                </h3>
                {latestApproved ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                    Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink-secondary)] text-[11px] font-medium">
                    No active pass
                  </span>
                )}
              </div>

              {latestApproved ? (
                <div className="sp-tile p-3.5 flex items-stretch gap-3.5">
                  {/* Left Stub: Scannable QR with purple corner brackets */}
                  <div className="flex flex-col items-center justify-center shrink-0">
                    <button
                      type="button"
                      onClick={() => setQrModalOpen(true)}
                      title="Expand QR code"
                      aria-label="Expand gate pass QR code"
                      className="sp-press relative group p-2.5 rounded-2xl bg-white border border-[var(--sp-hairline)] cursor-pointer hover:border-[var(--sp-purple)] transition-colors shadow-[0_2px_10px_rgba(0,0,0,0.04)]"
                    >
                      <span className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[var(--sp-purple)] rounded-tl-[4px]" aria-hidden="true" />
                      <span className="pointer-events-none absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-[var(--sp-purple)] rounded-tr-[4px]" aria-hidden="true" />
                      <span className="pointer-events-none absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-[var(--sp-purple)] rounded-bl-[4px]" aria-hidden="true" />
                      <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[var(--sp-purple)] rounded-br-[4px]" aria-hidden="true" />

                      <QRCodeSVG
                        value={activeQrPayload}
                        size={82}
                        bgColor="#FFFFFF"
                        fgColor="#000000"
                        level="L"
                      />
                      <span className="absolute inset-0 rounded-2xl bg-[var(--sp-black)]/55 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Maximize2 className="w-4 h-4" strokeWidth={2} />
                      </span>
                    </button>
                    <span className="text-[10px] font-medium text-[var(--sp-ink-muted)] mt-1.5">
                      Tap to scan
                    </span>
                  </div>

                  {/* Dashed Ticket Perforation Divider */}
                  <div className="w-px border-l border-dashed border-[var(--sp-hairline-strong)] my-1 shrink-0" aria-hidden="true" />

                  {/* Right Stub: Aligned key-value ticket details */}
                  <dl className="flex-1 min-w-0 flex flex-col justify-between py-0.5 text-xs">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--sp-ink-secondary)] shrink-0">
                        <FileText className="w-3.5 h-3.5 text-[var(--sp-purple)]" strokeWidth={1.75} />
                        Pass ID
                      </dt>
                      <dd className="px-2 py-0.5 rounded-md bg-[var(--sp-white)] border border-[var(--sp-hairline)] font-mono font-semibold text-[11px] text-[var(--sp-ink)] tabular-nums truncate">
                        {shortPassCode(latestApproved.id)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--sp-ink-secondary)] shrink-0">
                        <Calendar className="w-3.5 h-3.5 text-[var(--sp-purple)]" strokeWidth={1.75} />
                        Departure
                      </dt>
                      <dd className="font-semibold text-[var(--sp-ink)] truncate tabular-nums">
                        {formatTableDate(latestApproved.pass_date)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--sp-ink-secondary)] shrink-0">
                        <CornerDownLeft className="w-3.5 h-3.5 text-[var(--sp-purple)]" strokeWidth={1.75} />
                        Return
                      </dt>
                      <dd className="font-semibold text-[var(--sp-ink)] truncate tabular-nums">
                        {formatTableDate(latestApproved.return_date)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--sp-ink-secondary)] shrink-0">
                        <Clock className="w-3.5 h-3.5 text-[var(--sp-purple)]" strokeWidth={1.75} />
                        Time
                      </dt>
                      <dd className="font-semibold text-[var(--sp-ink)] truncate tabular-nums">
                        {formatTime(latestApproved.leaving_time)} to {formatTime(latestApproved.expected_return_time)}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className="sp-tile p-4 flex items-center justify-between gap-3">
                  <p className="text-xs text-[var(--sp-ink-secondary)]">
                    Your scannable QR appears here once a gate pass is approved.
                  </p>
                  <Link
                    href="/student/create-pass"
                    className="sp-press shrink-0 inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[var(--sp-purple)] text-white text-xs font-medium"
                  >
                    Apply
                  </Link>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (8 cols) */}
        <div className="xl:col-span-8 flex flex-col gap-4 min-w-0">
          {/* Top Row: 2x2 Stat Grid + Monthly Stacked Bar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* 2x2 KPI Grid (matching Earnings / Spending / Income / Revenue) */}
            <section className="lg:col-span-6 sp-card p-3 grid grid-cols-2 gap-3 sp-enter sp-delay-2">
              {/* Featured Purple Card */}
              <div className="sp-card-featured sp-card-hover p-4 flex flex-col justify-between min-h-[126px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white/90">Approved</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/15">
                    <CheckCircle2 className="w-4 h-4 text-white" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-white">
                    <CountUp value={approvedCount} duration={680} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-medium text-white tabular-nums">
                    <CountUp value={approvalPct} suffix="% of total" duration={700} />
                  </span>
                </div>
              </div>

              {/* Pending */}
              <div className="sp-tile p-4 flex flex-col justify-between min-h-[126px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--sp-ink)]">Pending</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)]">
                    <Clock className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-[var(--sp-ink)]">
                    <CountUp value={pendingCount} duration={600} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-[var(--sp-white)] text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                    Awaiting review
                  </span>
                </div>
              </div>

              {/* Declined */}
              <div className="sp-tile p-4 flex flex-col justify-between min-h-[126px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--sp-ink)]">Declined</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)]">
                    <XCircle className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-[var(--sp-ink)]">
                    <CountUp value={declinedCount} duration={620} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-[var(--sp-white)] text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                    Closed requests
                  </span>
                </div>
              </div>

              {/* This Month */}
              <div className="sp-tile p-4 flex flex-col justify-between min-h-[126px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--sp-ink)]">This month</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)]">
                    <CalendarDays className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.75} />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-[2rem] font-semibold tabular-nums leading-none text-[var(--sp-ink)]">
                    <CountUp value={thisMonthCount} duration={580} />
                  </p>
                  <span className="inline-flex items-center mt-2.5 px-2 py-0.5 rounded-full bg-[var(--sp-white)] text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                    Submitted
                  </span>
                </div>
              </div>
            </section>

            {/* Stacked Monthly Bar Chart (matching "Total Income / Profit and Loss") */}
            <section className="lg:col-span-6 sp-card p-5 flex flex-col sp-enter sp-delay-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--sp-ink)] leading-snug">
                  Pass activity
                </h2>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                  View your gate pass volume over the last 8 months
                </p>
              </div>

              {/* Inner Recessed Tray */}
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

                {/* Y-axis + Bars Grid */}
                <div className="flex items-stretch gap-3 flex-1 min-h-[158px]">
                  {/* Left Y-axis ticks */}
                  <div className="flex flex-col justify-between text-[11px] font-mono tabular-nums text-[var(--sp-ink-muted)] pb-6 pr-0.5 select-none">
                    {monthlySeries.yTicks.map((tick) => (
                      <span key={tick} className="leading-none">
                        {String(tick).padStart(2, "0")}
                      </span>
                    ))}
                  </div>

                  {/* Plot Area */}
                  <div className="relative flex-1 flex items-end justify-between gap-2 sm:gap-2.5">
                    {/* Dashed horizontal gridlines aligned to Y-axis ticks */}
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
                          onFocus={() => setHoveredMonth(bucket.key)}
                          onBlur={() => setHoveredMonth(null)}
                          className={`relative z-10 flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer focus:outline-none transition-opacity duration-150 ${isDimmed ? "opacity-45" : "opacity-100"
                            }`}
                          aria-label={`${bucket.label}: ${bucket.approved} approved, ${bucket.other} pending or declined`}
                        >
                          {/* Floating Hover Tooltip */}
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
                            className={`text-[11px] font-mono tabular-nums leading-none h-4 flex items-center transition-colors ${isHovered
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

          {/* Bottom Wide Table Card (matching "Recent Activities") */}
          <section className="sp-card p-5 flex-1 sp-enter sp-delay-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-medium text-[var(--sp-ink)]">Recent gate passes</h2>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5 tabular-nums">
                  Showing {visiblePasses.length} of {filteredPasses.length} requests
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-[var(--sp-ink-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.6}
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search"
                    aria-label="Search gate passes"
                    className="h-9 w-44 sm:w-52 pl-9 pr-3 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-xs text-[var(--sp-ink)] placeholder:text-[var(--sp-ink-secondary)] border border-transparent focus:border-[var(--sp-purple)] focus:outline-none transition-colors"
                  />
                </div>

                <div className="relative" ref={filterRef}>
                  <button
                    type="button"
                    onClick={() => setFilterOpen((open) => !open)}
                    aria-haspopup="listbox"
                    aria-expanded={filterOpen}
                    aria-label="Filter by status"
                    className={`sp-press inline-flex items-center gap-2 h-9 px-3.5 rounded-full border text-xs font-medium cursor-pointer transition-colors ${filterOpen || statusFilter !== "all"
                      ? "bg-[var(--sp-black)] text-white border-[var(--sp-black)] dark:bg-[var(--sp-lavender)] dark:text-black dark:border-[var(--sp-lavender)]"
                      : "bg-[var(--sp-white)] text-[var(--sp-ink)] border-[var(--sp-hairline-strong)] hover:bg-[var(--sp-gray)]"
                      }`}
                  >
                    <Filter className="w-3.5 h-3.5 shrink-0" strokeWidth={1.7} />
                    <span>
                      {statusFilter === "all"
                        ? "All statuses"
                        : statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${filterOpen ? "rotate-180" : ""
                        }`}
                      strokeWidth={1.75}
                    />
                  </button>

                  {filterOpen && (
                    <div
                      role="listbox"
                      aria-label="Status options"
                      className="sp-enter absolute right-0 mt-2 w-48 rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] shadow-[0_14px_34px_rgba(0,0,0,0.12)] p-1.5 z-40"
                    >
                      {(
                        [
                          { id: "all", label: "All statuses", count: totalCount, dot: "bg-[var(--sp-ink-muted)]" },
                          { id: "approved", label: "Approved", count: approvedCount, dot: "bg-[var(--sp-purple)]" },
                          { id: "pending", label: "Pending", count: pendingCount, dot: "bg-[var(--sp-black)] dark:bg-white/85" },
                          { id: "declined", label: "Declined", count: declinedCount, dot: "bg-red-600 dark:bg-red-400" },
                        ] as const
                      ).map((opt) => {
                        const selected = statusFilter === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => {
                              setStatusFilter(opt.id)
                              setFilterOpen(false)
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${selected
                              ? "bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]"
                              : "text-[var(--sp-ink)] hover:bg-[var(--sp-gray)]"
                              }`}
                          >
                            <span className="inline-flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                              <span>{opt.label}</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 tabular-nums text-[11px] text-[var(--sp-ink-secondary)]">
                              <span>{opt.count}</span>
                              {selected && (
                                <Check className="w-3.5 h-3.5 text-[var(--sp-purple)]" strokeWidth={2.2} />
                              )}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {visiblePasses.length === 0 ? (
              <div className="sp-tile py-12 px-6 text-center">
                <p className="text-sm font-medium text-[var(--sp-ink)]">
                  {passes.length === 0 ? "No gate passes yet" : "No matching passes"}
                </p>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-1 max-w-sm mx-auto">
                  {passes.length === 0
                    ? "Submit your first gate pass request to start tracking campus exits here."
                    : "Try adjusting your search query or status filter."}
                </p>
                {passes.length === 0 && (
                  <Link
                    href="/student/create-pass"
                    className="inline-flex items-center gap-2 mt-4 h-10 px-5 rounded-full bg-[var(--sp-purple)] text-white text-xs font-medium hover:opacity-90 transition-opacity"
                  >
                    <FilePlus className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Apply gate pass
                  </Link>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full min-w-[680px] text-left border-collapse">
                  <thead>
                    <tr className="sp-table-head text-xs font-semibold">
                      <th className="py-3 px-4 rounded-l-xl font-semibold">Pass ID</th>
                      <th className="py-3 px-4 font-semibold">Activity</th>
                      <th className="py-3 px-4 font-semibold">Schedule</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Date</th>
                      <th className="py-3 px-3 rounded-r-xl w-10" aria-label="Open" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sp-hairline)] text-sm">
                    {visiblePasses.map((pass) => {
                      const iconBg =
                        pass.status === "approved"
                          ? "bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]"
                          : pass.status === "declined"
                            ? "bg-red-500/10 text-red-600 dark:text-red-400"
                            : "bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink)]"

                      return (
                        <tr
                          key={pass.id}
                          className="sp-table-row transition-colors group"
                        >
                          <td className="py-3.5 px-4 first:rounded-l-xl">
                            <Link
                              href={`/student/passes/${pass.id}`}
                              className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[var(--sp-gray)] dark:bg-white/10 font-mono text-[11px] font-medium text-[var(--sp-ink-secondary)] tabular-nums group-hover:bg-[var(--sp-white)] transition-colors"
                            >
                              {shortPassCode(pass.id)}
                            </Link>
                          </td>
                          <td className="py-3.5 px-4">
                            <Link href={`/student/passes/${pass.id}`} className="flex items-center gap-3 min-w-0">
                              <span
                                className={`inline-flex items-center justify-center w-9 h-9 rounded-xl shrink-0 transition-transform duration-200 group-hover:scale-105 ${iconBg}`}
                              >
                                <ActivityIcon reason={pass.reason} className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="font-medium text-[var(--sp-ink)] truncate group-hover:text-[var(--sp-purple)] transition-colors">
                                  {pass.reason}
                                </p>
                                <p className="text-xs text-[var(--sp-ink-secondary)] truncate">
                                  {pass.destination}
                                </p>
                              </div>
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[var(--sp-ink)] tabular-nums whitespace-nowrap">
                            <Link href={`/student/passes/${pass.id}`} className="block">
                              {formatTime(pass.leaving_time)} to {formatTime(pass.expected_return_time)}
                            </Link>
                          </td>
                          <td className="py-3.5 px-4">
                            <Link href={`/student/passes/${pass.id}`} className="block">
                              <StudentStatusPill status={pass.status} />
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[var(--sp-ink-secondary)] tabular-nums text-right whitespace-nowrap">
                            <Link href={`/student/passes/${pass.id}`} className="block">
                              {formatTableDate(pass.pass_date)}
                            </Link>
                          </td>
                          <td className="py-3.5 px-3 text-right last:rounded-r-xl">
                            <Link
                              href={`/student/passes/${pass.id}`}
                              aria-label={`View ${pass.reason}`}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--sp-ink-muted)] group-hover:text-[var(--sp-purple)] group-hover:bg-[var(--sp-purple-soft)] group-hover:translate-x-0.5 transition-[transform,color,background-color] duration-150"
                            >
                              <ChevronRight className="w-4 h-4" strokeWidth={1.85} />
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {filteredPasses.length > 6 && (
              <div className="mt-4 pt-4 border-t border-[var(--sp-hairline)] flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--sp-ink-secondary)] tabular-nums">
                  {filteredPasses.length - visiblePasses.length} more passes available
                </span>
                <Link
                  href="/student/passes"
                  className="sp-press inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-xs font-medium text-[var(--sp-ink)] hover:bg-[var(--sp-purple)] hover:text-white transition-colors"
                >
                  <span>View all {filteredPasses.length} passes</span>
                  <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.85} />
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Expanded Scannable QR Modal — portaled to body so it covers the entire viewport & sidebar */}
      {qrModalOpen &&
        latestApproved &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="portal-student fixed inset-0 z-[100] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Active gate pass QR code"
            onClick={() => setQrModalOpen(false)}
          >
            <div
              className="sp-enter w-full max-w-[356px] rounded-[28px] bg-[var(--sp-white)] border border-[var(--sp-hairline)] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Branded Ticket Header */}
              <div className="relative bg-[var(--sp-black)] dark:bg-[#222230] dark:border-b dark:border-white/10 sp-id-grid text-white px-5 pt-5 pb-4">
                <button
                  type="button"
                  onClick={() => setQrModalOpen(false)}
                  aria-label="Close QR code"
                  className="absolute right-4 top-4 inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/12 text-white/80 hover:bg-white/20 hover:text-white cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" strokeWidth={1.9} />
                </button>

                <div className="flex items-center gap-2 mb-3">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[var(--sp-purple)] text-white shrink-0">
                    <GuardianMark className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-semibold tracking-tight text-white">Guardian</span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold ml-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Active Gate Pass
                  </span>
                </div>

                <h3 className="text-xl font-semibold tracking-tight text-white truncate">
                  {student.fullName}
                </h3>
                <p className="text-xs text-white/65 mt-0.5 truncate">
                  {student.studentId} · {latestApproved.destination}
                </p>
              </div>

              {/* QR Body */}
              <div className="px-6 pt-6 pb-5 text-center">
                <div className="relative inline-flex p-4 rounded-3xl bg-white border border-[var(--sp-hairline)] shadow-[0_6px_24px_rgba(0,0,0,0.06)]">
                  <span className="pointer-events-none absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-[2.5px] border-l-[2.5px] border-[var(--sp-purple)] rounded-tl-[6px]" aria-hidden="true" />
                  <span className="pointer-events-none absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-[2.5px] border-r-[2.5px] border-[var(--sp-purple)] rounded-tr-[6px]" aria-hidden="true" />
                  <span className="pointer-events-none absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-[2.5px] border-l-[2.5px] border-[var(--sp-purple)] rounded-bl-[6px]" aria-hidden="true" />
                  <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-[2.5px] border-r-[2.5px] border-[var(--sp-purple)] rounded-br-[6px]" aria-hidden="true" />

                  <QRCodeSVG
                    value={activeQrPayload}
                    size={196}
                    bgColor="#FFFFFF"
                    fgColor="#000000"
                    level="L"
                  />
                </div>
                <p className="text-[11px] font-medium text-[var(--sp-ink-muted)] mt-3">
                  Show this QR code at the college gate for verification
                </p>
              </div>

              {/* Dashed Perforation Divider */}
              <div className="relative flex items-center px-4">
                <div className="w-full border-t border-dashed border-[var(--sp-hairline-strong)]" />
              </div>

              {/* Ticket Metadata Footer */}
              <div className="p-5">
                <dl className="sp-tile p-3.5 text-xs space-y-2 tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sp-ink-secondary)]">Pass ID</dt>
                    <dd className="px-2 py-0.5 rounded-md bg-[var(--sp-white)] border border-[var(--sp-hairline)] font-mono font-semibold text-[var(--sp-ink)]">
                      {shortPassCode(latestApproved.id)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sp-ink-secondary)]">Date</dt>
                    <dd className="font-semibold text-[var(--sp-ink)]">
                      {formatTableDate(latestApproved.pass_date)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sp-ink-secondary)]">Time window</dt>
                    <dd className="font-semibold text-[var(--sp-ink)]">
                      {formatTime(latestApproved.leaving_time)} to {formatTime(latestApproved.expected_return_time)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
