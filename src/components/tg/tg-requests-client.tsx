"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { ApplicationTable, type ApplicationTableRow } from "@/components/portal"

export type TgFilterMode = "all" | "pending" | "approved" | "rejected"

const PENDING_SET = new Set(["pending", "PENDING_TG"])
const APPROVED_SET = new Set([
  "approved",
  "TG_APPROVED",
  "PENDING_HOD",
  "HOD_APPROVED",
  "QR_GENERATED",
  "ENTRY_APPROVED",
  "OUTSIDE_CAMPUS",
  "RETURN_APPROVED",
  "COMPLETED",
])
const REJECTED_SET = new Set(["declined", "TG_REJECTED", "HOD_REJECTED", "EXPIRED"])

const META: Record<TgFilterMode, { title: string; subtitle: string; empty: string }> = {
  all: {
    title: "All Applications",
    subtitle: "Complete history of gate pass requests assigned to you.",
    empty: "No gate pass applications have been assigned to you yet.",
  },
  pending: {
    title: "Pending Requests",
    subtitle: "Student gate passes awaiting your Stage 1 TG review.",
    empty: "No pending requests require review right now.",
  },
  approved: {
    title: "Approved Requests",
    subtitle: "Requests you approved and forwarded to the HOD Portal.",
    empty: "No approved requests found.",
  },
  rejected: {
    title: "Rejected Requests",
    subtitle: "Requests declined at TG or HOD review.",
    empty: "No rejected requests found.",
  },
}

const TABS: TgFilterMode[] = ["all", "pending", "approved", "rejected"]

export function TgRequestsClient({
  rows,
  initialMode,
}: {
  rows: ApplicationTableRow[]
  initialMode: TgFilterMode
}) {
  const [mode, setMode] = useState<TgFilterMode>(initialMode)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  })

  const counts = useMemo(() => {
    let pending = 0
    let approved = 0
    let rejected = 0
    for (const item of rows) {
      if (PENDING_SET.has(item.status)) pending++
      else if (APPROVED_SET.has(item.status)) approved++
      else if (REJECTED_SET.has(item.status)) rejected++
    }
    return {
      all: rows.length,
      pending,
      approved,
      rejected,
    }
  }, [rows])

  const filtered = useMemo(() => {
    return rows.filter((item) => {
      if (mode === "pending") return PENDING_SET.has(item.status)
      if (mode === "approved") return APPROVED_SET.has(item.status)
      if (mode === "rejected") return REJECTED_SET.has(item.status)
      return true
    })
  }, [rows, mode])

  useEffect(() => {
    const activeIdx = TABS.indexOf(mode)
    const updatePill = () => {
      const el = tabRefs.current[activeIdx]
      if (el) {
        setPill({ left: el.offsetLeft, width: el.offsetWidth, ready: true })
      }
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
    <div className="space-y-5 sp-enter">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            {meta.title}
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">{meta.subtitle}</p>
        </div>

        {/* Segmented Floating Pill Bar with Liquid Sliding Indicator */}
        <div
          role="tablist"
          aria-label="Filter applications by status"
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
      </div>

      <ApplicationTable
        title={meta.title}
        rows={filtered}
        showDepartmentFilter
        emptyTitle="No applications found"
        emptyDescription={meta.empty}
      />
    </div>
  )
}
