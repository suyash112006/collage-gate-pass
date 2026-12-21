"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { QrCode, Search } from "lucide-react"

export type GuardLogMode = "all" | "exits" | "returns"

export interface GuardLogRow {
  id: string
  gate_pass_id: string
  passCode: string
  action: string
  verification_result: string
  remarks: string | null
  scanned_at: string
  studentName: string
  rollNo: string
  department: string
  reason: string
  destination: string
}

const META: Record<GuardLogMode, { title: string; subtitle: string; empty: string }> = {
  all: {
    title: "Verification History",
    subtitle: "Complete audit log of every QR scan, campus exit, and return check-in.",
    empty: "No verification records logged yet.",
  },
  exits: {
    title: "Exit Records",
    subtitle: "Students verified leaving campus or declined at the entrance.",
    empty: "No campus exit records logged yet.",
  },
  returns: {
    title: "Return Records",
    subtitle: "Students verified returning back onto campus.",
    empty: "No campus return entries logged yet.",
  },
}

const TABS: GuardLogMode[] = ["all", "exits", "returns"]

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

export function GuardLogsClient({
  rows,
  initialMode,
}: {
  rows: GuardLogRow[]
  initialMode: GuardLogMode
}) {
  const [mode, setMode] = useState<GuardLogMode>(initialMode)
  const [query, setQuery] = useState("")
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  })

  const counts = useMemo(() => {
    const exits = rows.filter(
      (r) => r.action === "ENTRY_APPROVED" || r.action === "ENTRY_DECLINED"
    ).length
    const returns = rows.filter((r) => r.action === "RETURN_APPROVED").length
    return { all: rows.length, exits, returns }
  }, [rows])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows
      .filter((r) => {
        if (mode === "exits") {
          return r.action === "ENTRY_APPROVED" || r.action === "ENTRY_DECLINED"
        }
        if (mode === "returns") {
          return r.action === "RETURN_APPROVED"
        }
        return true
      })
      .filter((r) => {
        if (!q) return true
        return (
          r.studentName.toLowerCase().includes(q) ||
          r.passCode.toLowerCase().includes(q) ||
          r.rollNo.toLowerCase().includes(q) ||
          r.reason.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q)
        )
      })
  }, [rows, mode, query])

  useEffect(() => {
    const idx = TABS.indexOf(mode)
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
  }, [mode, counts])

  const meta = META[mode]

  return (
    <div className="space-y-4 w-full sp-enter">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            {meta.title}
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Liquid Segmented Filter Bar */}
          <div
            role="tablist"
            aria-label="Filter gate logs"
            className="relative inline-flex items-center gap-1 p-1.5 sp-pill-surface"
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
              const active = mode === tab
              return (
                <button
                  key={tab}
                  ref={(el) => {
                    tabRefs.current[idx] = el
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(tab)}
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

          <Link
            href="/guard/scan"
            className="sp-press inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-xs font-semibold transition-colors shrink-0"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Scan QR Pass</span>
          </Link>
        </div>
      </div>

      <section className="sp-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--sp-ink)]">Audit Records</h2>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
              Showing {filtered.length} of {rows.length} verification events
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-[var(--sp-ink-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.7}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search student, Pass ID..."
              className="w-full h-10 pl-10 pr-4 rounded-full bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] placeholder:text-[var(--sp-ink-secondary)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--sp-hairline-strong)] py-12 px-4 text-center">
            <p className="text-sm font-semibold text-[var(--sp-ink)]">{meta.empty}</p>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
              Scan a student gate pass QR code to record gate transactions.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[520px] overflow-y-auto pr-1">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[var(--sp-white)]">
                <tr className="sp-table-head text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-ink-secondary)]">
                  <th className="py-3 px-4 rounded-l-xl">Pass ID</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Result</th>
                  <th className="py-3 px-4 rounded-r-xl text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-hairline)] text-sm">
                {filtered.map((log, idx) => (
                  <tr
                    key={log.id}
                    className="sp-table-row sp-stagger transition-colors"
                    style={{ "--stagger-index": Math.min(idx, 10) } as React.CSSProperties}
                  >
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
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[var(--sp-ink)]">{log.reason}</p>
                      <p className="text-xs text-[var(--sp-ink-secondary)]">{log.destination}</p>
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
      </section>
    </div>
  )
}
