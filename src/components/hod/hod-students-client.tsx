"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { StatCard } from "@/components/portal"
import { StudentSelect } from "@/components/student/student-select"
import { Avatar } from "@/components/ui/avatar"
import { Building2, ChevronRight, Clock, Search, UserCheck, Users, UserX } from "lucide-react"

export type HodStudentRow = {
  id: string
  name: string
  email: string
  student_id: string
  roll_no: string
  department: string
  year: string
  division: string
  status: string
  passCount: number
}

type TabKey = "all" | "active" | "pending" | "blocked"
const TABS: TabKey[] = ["all", "active", "pending", "blocked"]

function getStatusBadge(status: string) {
  if (status === "APPROVED") {
    return {
      label: "Active",
      className: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
      dot: "bg-emerald-500",
    }
  }
  if (status === "UNDER_REVIEW") {
    return {
      label: "Pending",
      className: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
      dot: "bg-amber-500",
    }
  }
  if (status === "BLOCKED") {
    return {
      label: "Blocked",
      className: "bg-red-500/12 text-red-700 dark:text-red-300",
      dot: "bg-red-500",
    }
  }
  return {
    label: status,
    className: "bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink-secondary)]",
    dot: "bg-zinc-400",
  }
}

export function HodStudentsClient({
  department,
  students,
}: {
  department: string
  students: HodStudentRow[]
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabKey>("all")
  const [deptFilter, setDeptFilter] = useState<string>("ALL")
  const [query, setQuery] = useState("")
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  })

  const departmentOptions = useMemo(() => {
    const depts = Array.from(new Set(students.map((s) => s.department).filter(Boolean))).sort()
    return [
      { value: "ALL", label: "All Departments", icon: <Building2 className="w-3.5 h-3.5" /> },
      ...depts.map((d) => ({ value: d, label: d })),
    ]
  }, [students])

  const counts = useMemo(() => {
    const active = students.filter((s) => s.status === "APPROVED").length
    const pending = students.filter((s) => s.status === "UNDER_REVIEW").length
    const blocked = students.filter((s) => s.status === "BLOCKED").length
    return { all: students.length, active, pending, blocked }
  }, [students])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students
      .filter((s) => {
        if (deptFilter !== "ALL" && s.department !== deptFilter) return false
        if (activeTab === "active") return s.status === "APPROVED"
        if (activeTab === "pending") return s.status === "UNDER_REVIEW"
        if (activeTab === "blocked") return s.status === "BLOCKED"
        return true
      })
      .filter((s) => {
        if (!q) return true
        return (
          s.name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.student_id.toLowerCase().includes(q) ||
          s.roll_no.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q)
        )
      })
  }, [students, activeTab, deptFilter, query])

  useEffect(() => {
    const idx = TABS.indexOf(activeTab)
    const updatePill = () => {
      const el = tabRefs.current[idx]
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth, ready: true })
    }
    const raf = requestAnimationFrame(updatePill)
    window.addEventListener("resize", updatePill)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", updatePill)
    }
  }, [activeTab, counts])

  return (
    <div className="space-y-4 w-full">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Student Records
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            {department} &amp; Cross-Department Directory • {students.length} registered students
          </p>
        </div>

        {/* Floating Liquid Segmented Pill Filter */}
        <div
          role="tablist"
          aria-label="Filter students by status"
          className="relative inline-flex items-center gap-1 p-1.5 sp-pill-surface self-start lg:self-auto"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-full sp-liquid-pill"
            style={{
              width: `${pill.width}px`,
              transform: `translateX(${pill.left}px)`,
              opacity: pill.ready ? 1 : 0,
            }}
          />
          {TABS.map((tab, idx) => {
            const active = activeTab === tab
            return (
              <button
                key={tab}
                ref={(el) => {
                  tabRefs.current[idx] = el
                }}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab)}
                className={`relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                  active
                    ? "text-white dark:text-black"
                    : "text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`inline-flex items-center justify-center min-w-[20px] h-4 px-1.5 rounded-full text-[10px] font-mono tabular-nums transition-colors ${
                    active
                      ? "bg-white/20 text-white dark:bg-black/15 dark:text-black"
                      : "bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink-secondary)]"
                  }`}
                >
                  {counts[tab]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 4 Bento KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={counts.all}
          subtitle="All departments"
          icon={<Users className="w-4 h-4" />}
          staggerIndex={0}
        />
        <StatCard
          title="Active Students"
          value={counts.active}
          subtitle="Portal access enabled"
          variant="hero"
          icon={<UserCheck className="w-4 h-4" />}
          staggerIndex={1}
        />
        <StatCard
          title="Pending Approval"
          value={counts.pending}
          subtitle="Awaiting TG review"
          icon={<Clock className="w-4 h-4" />}
          staggerIndex={2}
        />
        <StatCard
          title="Blocked Students"
          value={counts.blocked}
          subtitle="Access suspended"
          icon={<UserX className="w-4 h-4" />}
          staggerIndex={3}
        />
      </div>

      {/* Directory Table Card */}
      <section className="sp-card sp-enter sp-delay-2 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--sp-ink)]">
              Student Directory
            </h2>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
              Showing {filtered.length} of {students.length} students
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative w-full sm:w-56">
              <Search
                className="w-4 h-4 text-[var(--sp-ink-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.7}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, ID, dept..."
                className="w-full h-10 pl-10 pr-4 rounded-full bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] placeholder:text-[var(--sp-ink-secondary)] focus:outline-none focus:border-[var(--sp-purple)]"
              />
            </div>

            <div className="w-full sm:w-48">
              <StudentSelect
                value={deptFilter}
                onChange={setDeptFilter}
                options={departmentOptions}
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--sp-hairline-strong)] py-12 px-4 text-center">
            <p className="text-sm font-semibold text-[var(--sp-ink)]">No students found</p>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
              Try adjusting your search query, department filter, or status tab.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[520px] overflow-y-auto pr-1">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[var(--sp-white)]">
                <tr className="sp-table-head text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-ink-secondary)]">
                  <th className="py-3 px-4 rounded-l-xl">Student</th>
                  <th className="py-3 px-4">Student ID</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Year / Div</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4 rounded-r-xl text-right">Passes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-hairline)] text-sm">
                {filtered.map((s, idx) => {
                  const badge = getStatusBadge(s.status)
                  return (
                    <tr
                      key={s.id}
                      onClick={() => router.push(`/hod/students/${s.id}`)}
                      className="sp-table-row sp-stagger transition-colors cursor-pointer"
                      style={{ "--stagger-index": Math.min(idx, 10) } as React.CSSProperties}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={s.name}
                            size="sm"
                            className="w-9 h-9 rounded-full !bg-none !bg-[var(--sp-black)] dark:!bg-[var(--sp-lavender)] !text-white dark:!text-black !border-0 text-xs font-semibold shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-[var(--sp-ink)]">{s.name}</p>
                            <p className="text-xs text-[var(--sp-ink-secondary)]">{s.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[var(--sp-ink)]">
                        <span className="inline-flex px-2.5 py-1 rounded-lg bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] font-medium">
                          {s.student_id}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[var(--sp-ink)]">
                        {s.department}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[var(--sp-ink)]">
                        {s.roll_no}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[var(--sp-ink-secondary)]">
                        {s.year} Yr · Div {s.division}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${badge.className}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-[var(--sp-ink)]">
                        <span className="inline-flex items-center gap-2">
                          {s.passCount}
                          <ChevronRight className="w-3.5 h-3.5 text-[var(--sp-ink-secondary)] opacity-60" />
                        </span>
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
