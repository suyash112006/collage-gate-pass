"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { ApplicationTable, type ApplicationTableRow } from "@/components/portal"
import { getGatePassStatusMeta } from "@/lib/gate-pass-status"

export type HodFilterMode = "all" | "pending" | "approved" | "rejected"

const META: Record<HodFilterMode, { title: string; subtitle: string; empty: string }> = {
  all: {
    title: "All Gate Passes",
    subtitle: "Complete gate pass registry for your department.",
    empty: "No gate passes found in your department.",
  },
  pending: {
    title: "Pending HOD Approvals",
    subtitle: "TG-approved gate passes awaiting your final authorization.",
    empty: "No TG-approved passes are waiting for HOD review.",
  },
  approved: {
    title: "Approved Applications",
    subtitle: "Passes authorized with active or completed QR codes.",
    empty: "No HOD-approved passes yet.",
  },
  rejected: {
    title: "Rejected Applications",
    subtitle: "Gate pass applications declined by the HOD.",
    empty: "No HOD-rejected passes found.",
  },
}

const TABS: HodFilterMode[] = ["all", "pending", "approved", "rejected"]

export function HodPassesClient({
  rows,
  initialMode,
}: {
  rows: ApplicationTableRow[]
  initialMode: HodFilterMode
}) {
  const [mode, setMode] = useState<HodFilterMode>(initialMode)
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
      const cat = getGatePassStatusMeta(item.status).category
      if (cat === "pending") pending++
      else if (cat === "rejected") rejected++
      else if (cat === "approved" || cat === "active" || cat === "completed") approved++
    }
    return { all: rows.length, pending, approved, rejected }
  }, [rows])

  const filtered = useMemo(() => {
    return rows.filter((item) => {
      const cat = getGatePassStatusMeta(item.status).category
      if (mode === "pending") return cat === "pending"
      if (mode === "approved") return cat === "approved" || cat === "active" || cat === "completed"
      if (mode === "rejected") return cat === "rejected"
      return true
    })
  }, [rows, mode])

  useEffect(() => {
    const activeIdx = TABS.indexOf(mode)
    const updatePill = () => {
      const el = tabRefs.current[activeIdx]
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
    <div className="space-y-5 sp-enter">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            {meta.title}
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">{meta.subtitle}</p>
        </div>

        <div
          role="tablist"
          aria-label="Filter department passes"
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
