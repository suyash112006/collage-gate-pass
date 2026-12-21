"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Search, ChevronRight, SlidersHorizontal, Building2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { StatusBadge } from "./status-badge"
import { StudentSelect } from "@/components/student/student-select"

export interface ApplicationTableRow {
  id: string
  passCode?: string
  studentName?: string
  rollNo?: string
  department?: string
  reason: string
  destination: string
  passDate: string
  leavingTime: string
  expectedReturnTime: string
  status: string
  href?: string
}

interface ApplicationTableProps {
  title?: string
  subtitle?: string
  rows: ApplicationTableRow[]
  showStudentColumn?: boolean
  showDepartmentFilter?: boolean
  searchPlaceholder?: string
  emptyTitle?: string
  emptyDescription?: string
  filterOptions?: { value: string; label: string }[]
  headerRight?: React.ReactNode
  onRowClick?: (row: ApplicationTableRow) => void
  className?: string
}

function formatDate(dateString: string) {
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
  if (!timeString) return "—"
  const parts = timeString.split(":")
  if (parts.length < 2) return timeString
  const h = parseInt(parts[0], 10)
  const m = parseInt(parts[1], 10)
  if (Number.isNaN(h) || Number.isNaN(m)) return timeString
  const period = h >= 12 ? "PM" : "AM"
  const hr = h % 12 === 0 ? 12 : h % 12
  return `${hr}:${String(m).padStart(2, "0")} ${period}`
}

const DEFAULT_FILTER_OPTIONS = [
  { value: "ALL", label: "All statuses", icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
  { value: "PENDING_TG", label: "Pending TG" },
  { value: "PENDING_HOD", label: "Pending HOD" },
  { value: "QR_GENERATED", label: "QR Active" },
  { value: "OUTSIDE_CAMPUS", label: "Outside Campus" },
  { value: "COMPLETED", label: "Completed" },
  { value: "TG_REJECTED", label: "TG Rejected" },
  { value: "HOD_REJECTED", label: "HOD Rejected" },
  { value: "EXPIRED", label: "Expired" },
]

export function ApplicationTable({
  title = "Gate pass applications",
  subtitle,
  rows,
  showStudentColumn = true,
  showDepartmentFilter = false,
  searchPlaceholder = "Search by student, roll no, reason, or destination...",
  emptyTitle = "No matching gate passes",
  emptyDescription = "Try adjusting your search query or status filter.",
  filterOptions = DEFAULT_FILTER_OPTIONS,
  headerRight,
  onRowClick,
  className,
}: ApplicationTableProps) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [deptFilter, setDeptFilter] = useState("ALL")

  const departmentOptions = useMemo(() => {
    const unique = Array.from(
      new Set(rows.map((r) => r.department).filter((d): d is string => Boolean(d)))
    ).sort()
    return [
      { value: "ALL", label: "All departments", icon: <Building2 className="w-3.5 h-3.5" /> },
      ...unique.map((d) => ({ value: d, label: d })),
    ]
  }, [rows])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      if (showDepartmentFilter && deptFilter !== "ALL" && r.department !== deptFilter) {
        return false
      }
      if (statusFilter !== "ALL") {
        const s = r.status.toUpperCase()
        if (s !== statusFilter) {
          if (statusFilter === "PENDING_TG" && s !== "PENDING") return false
          if (statusFilter === "QR_GENERATED" && s !== "APPROVED") return false
          if (statusFilter === "TG_REJECTED" && s !== "DECLINED") return false
          if (
            statusFilter !== "PENDING_TG" &&
            statusFilter !== "QR_GENERATED" &&
            statusFilter !== "TG_REJECTED"
          ) {
            return false
          }
        }
      }
      if (!q) return true
      return (
        (r.studentName || "").toLowerCase().includes(q) ||
        (r.rollNo || "").toLowerCase().includes(q) ||
        (r.department || "").toLowerCase().includes(q) ||
        (r.passCode || r.id).toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        r.destination.toLowerCase().includes(q)
      )
    })
  }, [rows, query, statusFilter, deptFilter, showDepartmentFilter])

  return (
    <div className={cn("sp-card sp-enter p-5 sm:p-6", className)}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg font-semibold text-[var(--sp-ink)] tracking-tight">
            {title}
          </h2>
          <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
            {subtitle || `Showing ${filtered.length} of ${rows.length} records`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-[var(--sp-ink-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.7}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full h-10 pl-10 pr-4 rounded-full bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] placeholder:text-[var(--sp-ink-secondary)] focus:outline-none focus:border-[var(--sp-purple)] transition-colors"
            />
          </div>

          {showDepartmentFilter && (
            <div className="w-full sm:w-48">
              <StudentSelect
                value={deptFilter}
                onChange={setDeptFilter}
                options={departmentOptions}
              />
            </div>
          )}

          <div className="w-full sm:w-44">
            <StudentSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={filterOptions}
            />
          </div>

          {headerRight}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--sp-hairline-strong)] py-12 px-4 text-center">
          <p className="text-sm font-semibold text-[var(--sp-ink)]">{emptyTitle}</p>
          <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">{emptyDescription}</p>
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Table — Internal Box Scroll */}
          <div className="hidden md:block overflow-x-auto max-h-[520px] overflow-y-auto pr-1">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[var(--sp-white)]">
                <tr className="sp-table-head text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-ink-secondary)]">
                  <th className="py-3 px-4 rounded-l-xl">Pass ID</th>
                  {showStudentColumn && <th className="py-3 px-4">Student</th>}
                  <th className="py-3 px-4">Activity</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 rounded-r-xl text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-hairline)] text-sm">
                {filtered.map((row, idx) => {
                  const rowInner = (
                    <>
                      <td className="py-3.5 px-4 font-mono text-xs text-[var(--sp-ink-secondary)] whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] font-medium text-[var(--sp-ink)]">
                          {row.passCode || row.id.slice(0, 10)}
                        </span>
                      </td>
                      {showStudentColumn && (
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[var(--sp-ink)] leading-snug">
                            {row.studentName || "Student"}
                          </p>
                          {(row.rollNo || row.department) && (
                            <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                              {[row.rollNo, row.department].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </td>
                      )}
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[var(--sp-ink)] leading-snug">
                          {row.reason}
                        </p>
                        <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                          {row.destination}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[var(--sp-ink)] whitespace-nowrap tabular-nums">
                        {formatTime(row.leavingTime)} to {formatTime(row.expectedReturnTime)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs text-[var(--sp-ink-secondary)] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {formatDate(row.passDate)}
                          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                        </span>
                      </td>
                    </>
                  )

                  const isClickable = Boolean(row.href || onRowClick)

                  return (
                    <tr
                      key={row.id}
                      onClick={() => {
                        if (onRowClick) onRowClick(row)
                        if (row.href) router.push(row.href)
                      }}
                      className={cn(
                        "sp-table-row sp-stagger transition-colors",
                        isClickable && "cursor-pointer"
                      )}
                      style={{ "--stagger-index": Math.min(idx, 10) } as React.CSSProperties}
                    >
                      {rowInner}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((row) => {
              const cardContent = (
                <div className="p-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--sp-ink)]">
                      {row.passCode || row.id.slice(0, 10)}
                    </span>
                    <StatusBadge status={row.status} />
                  </div>
                  {showStudentColumn && (
                    <div>
                      <p className="text-sm font-semibold text-[var(--sp-ink)]">
                        {row.studentName || "Student"}
                      </p>
                      {(row.rollNo || row.department) && (
                        <p className="text-xs text-[var(--sp-ink-secondary)]">
                          {[row.rollNo, row.department].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium text-[var(--sp-ink)]">{row.reason}</p>
                    <p className="text-xs text-[var(--sp-ink-secondary)]">{row.destination}</p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--sp-ink-secondary)] pt-1 border-t border-[var(--sp-hairline)]">
                    <span>
                      {formatTime(row.leavingTime)} – {formatTime(row.expectedReturnTime)}
                    </span>
                    <span>{formatDate(row.passDate)}</span>
                  </div>
                </div>
              )

              if (row.href) {
                return (
                  <Link key={row.id} href={row.href} className="block">
                    {cardContent}
                  </Link>
                )
              }

              return (
                <div key={row.id} onClick={() => onRowClick?.(row)}>
                  {cardContent}
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
