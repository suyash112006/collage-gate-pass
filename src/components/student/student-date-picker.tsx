"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface StudentDatePickerProps {
  id?: string
  name: string
  value: string
  onChange: (value: string) => void
  min?: string
  disabled?: boolean
  required?: boolean
  placeholder?: string
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

function toIsoDate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function formatDisplay(iso: string) {
  if (!iso) return ""
  const [y, m, d] = iso.split("-").map(Number)
  if (!y || !m || !d) return iso
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(y, m - 1, d))
}

export function StudentDatePicker({
  id,
  name,
  value,
  onChange,
  min,
  disabled = false,
  required = false,
  placeholder = "Select date",
}: StudentDatePickerProps) {
  const [open, setOpen] = useState(false)
  const [openUp, setOpenUp] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const todayIso = useMemo(() => toIsoDate(new Date()), [])
  const tomorrowIso = useMemo(() => {
    const t = new Date()
    t.setDate(t.getDate() + 1)
    return toIsoDate(t)
  }, [])

  const initialMonth = useMemo(() => {
    if (value) {
      const [y, m] = value.split("-").map(Number)
      if (y && m) return new Date(y, m - 1, 1)
    }
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  }, [value])

  const [viewMonth, setViewMonth] = useState<Date>(initialMonth)

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handleOutside)
    document.addEventListener("keydown", handleEsc)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      document.removeEventListener("keydown", handleEsc)
    }
  }, [])

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
      }).format(viewMonth),
    [viewMonth]
  )

  const cells = useMemo(() => {
    const year = viewMonth.getFullYear()
    const month = viewMonth.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const arr: Array<{ iso: string; day: number; inMonth: boolean }> = []

    const prevDays = new Date(year, month, 0).getDate()
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevDays - i)
      arr.push({ iso: toIsoDate(d), day: d.getDate(), inMonth: false })
    }
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i)
      arr.push({ iso: toIsoDate(d), day: i, inMonth: true })
    }
    const totalCells = firstDay + daysInMonth > 35 ? 42 : 35
    const remaining = totalCells - arr.length
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i)
      arr.push({ iso: toIsoDate(d), day: i, inMonth: false })
    }
    return arr
  }, [viewMonth])

  const toggleOpen = () => {
    if (disabled) return
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setOpenUp(window.innerHeight - rect.bottom < 305 && rect.top > 305)
    }
    setOpen((o) => !o)
  }

  const pickDate = (iso: string) => {
    if (min && iso < min) return
    onChange(iso)
    setOpen(false)
  }

  return (
    <div className="relative w-full" ref={containerRef}>
      <input type="hidden" name={name} value={value} required={required} />

      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-2xl border px-3.5 text-sm text-left cursor-pointer transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed tabular-nums",
          open
            ? "bg-[var(--sp-white)] border-[var(--sp-purple-deep)] shadow-[inset_0_0_0_0.75px_var(--sp-purple)]"
            : "bg-[var(--sp-white)] border-[var(--sp-hairline-strong)] hover:border-[var(--sp-ink)]/25"
        )}
      >
        <span className={value ? "text-[var(--sp-ink)] font-medium truncate" : "text-[var(--sp-ink-muted)] truncate"}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        <Calendar
          className={cn("w-4 h-4 shrink-0", open ? "text-[var(--sp-purple)]" : "text-[var(--sp-ink-secondary)]")}
          strokeWidth={1.7}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date"
          className={cn(
            "sp-enter absolute left-0 w-[258px] rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] shadow-[0_16px_40px_rgba(0,0,0,0.14)] p-2.5 z-50",
            openUp ? "bottom-full mb-2" : "top-full mt-2"
          )}
        >
          {/* Quick Select Pills */}
          <div className="flex items-center gap-1.5 mb-2">
            <button
              type="button"
              onClick={() => pickDate(todayIso)}
              className={cn(
                "flex-1 h-6.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors",
                value === todayIso
                  ? "bg-[var(--sp-purple)] text-white"
                  : "bg-[var(--sp-gray)] text-[var(--sp-ink)] hover:bg-[var(--sp-purple-soft)]"
              )}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => pickDate(tomorrowIso)}
              className={cn(
                "flex-1 h-6.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors",
                value === tomorrowIso
                  ? "bg-[var(--sp-purple)] text-white"
                  : "bg-[var(--sp-gray)] text-[var(--sp-ink)] hover:bg-[var(--sp-purple-soft)]"
              )}
            >
              Tomorrow
            </button>
          </div>

          {/* Month Header */}
          <div className="flex items-center justify-between mb-1.5 px-1">
            <span className="text-xs font-semibold text-[var(--sp-ink)]">{monthLabel}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                }
                className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--sp-gray)] text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)] cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2} />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                }
                className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--sp-gray)] text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)] cursor-pointer transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} />
              </button>
            </div>
          </div>

          {/* Weekday Row */}
          <div className="grid grid-cols-7 gap-0.5 text-center mb-0.5">
            {WEEKDAYS.map((w) => (
              <span key={w} className="text-[10px] font-medium text-[var(--sp-ink-muted)] py-0.5">
                {w}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-0.5 text-center tabular-nums">
            {cells.map((cell) => {
              const isPast = Boolean(min && cell.iso < min)
              const isSelected = value === cell.iso
              const isToday = todayIso === cell.iso
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={isPast}
                  onClick={() => pickDate(cell.iso)}
                  className={cn(
                    "h-7 w-7 mx-auto rounded-full text-[11px] font-medium transition-colors cursor-pointer",
                    isSelected
                      ? "bg-[var(--sp-purple)] text-white font-semibold"
                      : isToday
                      ? "bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] font-semibold"
                      : cell.inMonth
                      ? "text-[var(--sp-ink)] hover:bg-[var(--sp-gray)]"
                      : "text-[var(--sp-ink-muted)]/60 hover:bg-[var(--sp-gray)]",
                    isPast && "opacity-30 cursor-not-allowed hover:bg-transparent"
                  )}
                >
                  {cell.day}
                </button>
              )
            })}
          </div>

          {/* Footer */}
          <div className="mt-2 pt-2 border-t border-[var(--sp-hairline)] flex items-center justify-between text-[11px] px-1">
            <button
              type="button"
              onClick={() => {
                onChange("")
                setOpen(false)
              }}
              className="text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)] font-medium cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => pickDate(todayIso)}
              className="text-[var(--sp-purple)] hover:text-[var(--sp-purple-deep)] font-semibold cursor-pointer"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
