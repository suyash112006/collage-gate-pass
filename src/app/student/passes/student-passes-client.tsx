"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import {
  BookOpen,
  Briefcase,
  ChevronRight,
  FilePlus,
  HeartPulse,
  Home,
  Landmark,
  MapPin,
  Search,
} from "lucide-react"
import { StudentStatusPill } from "@/components/student/student-status-pill"
import { CountUp } from "@/components/student/count-up"

type GatePass = {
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

function formatDate(dateString: string) {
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
  const [hours, minutes] = timeString.split(":")
  const date = new Date()
  date.setHours(parseInt(hours, 10) || 0)
  date.setMinutes(parseInt(minutes, 10) || 0)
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

export function StudentPassesClient({ initialPasses }: { initialPasses: GatePass[] }) {
  const [activeTab, setActiveTab] = useState<string>("all")
  const [search, setSearch] = useState("")

  const totalCount = initialPasses.length
  const pendingCount = initialPasses.filter((p) => p.status === "pending").length
  const approvedCount = initialPasses.filter((p) => p.status === "approved").length
  const declinedCount = initialPasses.filter((p) => p.status === "declined").length

  const tabs = [
    { id: "all", label: "All", count: totalCount },
    { id: "approved", label: "Approved", count: approvedCount },
    { id: "pending", label: "Pending", count: pendingCount },
    { id: "declined", label: "Declined", count: declinedCount },
  ]

  const filteredPasses = useMemo(() => {
    const q = search.trim().toLowerCase()
    return initialPasses.filter((p) => {
      if (activeTab !== "all" && p.status !== activeTab) return false
      if (!q) return true
      return (
        p.reason.toLowerCase().includes(q) ||
        p.destination.toLowerCase().includes(q) ||
        shortPassCode(p.id).toLowerCase().includes(q)
      )
    })
  }, [initialPasses, activeTab, search])

  return (
    <div className="space-y-4">
      {/* Main Passes Table Card */}
      <section className="sp-card p-5 space-y-5 sp-enter sp-delay-1">
        {/* Toolbar: Pill Filter Tabs + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--sp-gray)] dark:bg-white/5 overflow-x-auto max-w-full">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`sp-press inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isActive
                      ? "sp-nav-active"
                      : "text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      isActive
                        ? "text-white/80 dark:text-black/75"
                        : "text-[var(--sp-ink-muted)]"
                    }`}
                  >
                    <CountUp value={tab.count} duration={500} />
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
            <span className="text-xs text-[var(--sp-ink-secondary)] tabular-nums shrink-0 hidden sm:inline">
              {filteredPasses.length} {filteredPasses.length === 1 ? "pass" : "passes"}
            </span>
            <div className="relative w-full md:w-64">
              <Search
                className="w-4 h-4 text-[var(--sp-ink-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.6}
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                aria-label="Search passes"
                className="h-9 w-full pl-9 pr-4 rounded-full text-xs text-[var(--sp-ink)] placeholder:text-[var(--sp-ink-secondary)]"
              />
            </div>
          </div>
        </div>

        {filteredPasses.length === 0 ? (
          <div className="sp-tile py-14 px-6 text-center">
            <p className="text-sm font-semibold text-[var(--sp-ink)]">No gate passes found</p>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-1 max-w-sm mx-auto">
              {activeTab === "all" && !search
                ? "You have not submitted any gate pass requests yet."
                : "No passes match your current filter or search term."}
            </p>
            <Link
              href="/student/create-pass"
              className="sp-cta-btn inline-flex items-center gap-2 mt-5 h-10 px-5 rounded-full text-white text-xs font-semibold"
            >
              <FilePlus className="relative z-10 w-3.5 h-3.5" strokeWidth={1.85} />
              <span className="relative z-10">Apply pass</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full min-w-[700px] text-left border-collapse">
              <thead>
                <tr className="sp-table-head text-xs font-semibold">
                  <th className="py-3 px-4 rounded-l-xl font-semibold">Pass ID</th>
                  <th className="py-3 px-4 font-semibold">Activity</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Time window</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-3 rounded-r-xl w-10" aria-label="Open" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-hairline)] text-sm">
                {filteredPasses.map((pass) => {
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
                          {pass.pass_date === pass.return_date
                            ? formatDate(pass.pass_date)
                            : `${formatDate(pass.pass_date)} to ${formatDate(pass.return_date)}`}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[var(--sp-ink-secondary)] tabular-nums whitespace-nowrap">
                        <Link href={`/student/passes/${pass.id}`} className="block">
                          {formatTime(pass.leaving_time)} to {formatTime(pass.expected_return_time)}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <Link href={`/student/passes/${pass.id}`} className="block">
                          <StudentStatusPill status={pass.status} />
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
      </section>
    </div>
  )
}
