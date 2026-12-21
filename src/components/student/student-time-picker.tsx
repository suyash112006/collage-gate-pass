"use client"

import React, { useEffect, useRef, useState } from "react"
import { Clock } from "lucide-react"
import { cn } from "@/lib/utils"

interface StudentTimePickerProps {
  id?: string
  name: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  required?: boolean
  placeholder?: string
}

const HOURS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"]
const MINUTES = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"]
const PRESETS = [
  { label: "9:00 AM", value: "09:00" },
  { label: "11:00 AM", value: "11:00" },
  { label: "1:00 PM", value: "13:00" },
  { label: "2:30 PM", value: "14:30" },
  { label: "4:30 PM", value: "16:30" },
  { label: "6:00 PM", value: "18:00" },
]

function parseTime24(value: string): { hour12: string; minute: string; period: "AM" | "PM" } {
  if (!value || !value.includes(":")) return { hour12: "10", minute: "30", period: "AM" }
  const [hRaw, mRaw] = value.split(":").map((x) => parseInt(x, 10))
  const h = Number.isNaN(hRaw) ? 10 : hRaw
  const m = Number.isNaN(mRaw) ? 0 : mRaw
  const period: "AM" | "PM" = h >= 12 ? "PM" : "AM"
  const h12 = h % 12 === 0 ? 12 : h % 12
  return {
    hour12: String(h12).padStart(2, "0"),
    minute: String(m).padStart(2, "0"),
    period,
  }
}

function toTime24(hour12: string, minute: string, period: "AM" | "PM"): string {
  let h = parseInt(hour12, 10)
  if (period === "PM" && h !== 12) h += 12
  if (period === "AM" && h === 12) h = 0
  return `${String(h).padStart(2, "0")}:${minute}`
}

function formatTime12(value: string): string {
  if (!value || !value.includes(":")) return ""
  const { hour12, minute, period } = parseTime24(value)
  return `${parseInt(hour12, 10)}:${minute} ${period}`
}

export function StudentTimePicker({
  id,
  name,
  value,
  onChange,
  disabled = false,
  required = false,
  placeholder = "Select time",
}: StudentTimePickerProps) {
  const [open, setOpen] = useState(false)
  const [openUp, setOpenUp] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const parsed = parseTime24(value)

  const toggleOpen = () => {
    if (disabled) return
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setOpenUp(window.innerHeight - rect.bottom < 305 && rect.top > 305)
    }
    setOpen((o) => !o)
  }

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

  const update = (h: string, m: string, p: "AM" | "PM") => {
    onChange(toTime24(h, m, p))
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
          {value ? formatTime12(value) : placeholder}
        </span>
        <Clock
          className={cn("w-4 h-4 shrink-0", open ? "text-[var(--sp-purple)]" : "text-[var(--sp-ink-secondary)]")}
          strokeWidth={1.7}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose time"
          className={cn(
            "sp-enter absolute left-0 sm:left-auto sm:right-0 w-[260px] rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] shadow-[0_16px_40px_rgba(0,0,0,0.14)] p-2.5 z-50",
            openUp ? "bottom-full mb-2" : "top-full mt-2"
          )}
        >
          {/* Quick Presets */}
          <div className="mb-3">
            <span className="text-[11px] font-medium text-[var(--sp-ink-muted)] block mb-1.5">
              Quick pick
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => {
                    onChange(preset.value)
                    setOpen(false)
                  }}
                  className={cn(
                    "h-7 rounded-full text-[11px] font-medium tabular-nums cursor-pointer transition-colors",
                    value === preset.value
                      ? "bg-[var(--sp-purple)] text-white"
                      : "bg-[var(--sp-gray)] text-[var(--sp-ink)] hover:bg-[var(--sp-purple-soft)]"
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hour / Minute / AM-PM Columns */}
          <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[var(--sp-hairline)]">
            {/* Hours */}
            <div>
              <span className="text-[10px] font-medium text-[var(--sp-ink-muted)] block text-center mb-1">
                Hour
              </span>
              <div className="h-28 overflow-y-auto space-y-0.5 pr-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {HOURS.map((h) => {
                  const active = parsed.hour12 === h
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => update(h, parsed.minute, parsed.period)}
                      className={cn(
                        "w-full h-7 rounded-lg text-xs font-medium tabular-nums cursor-pointer transition-colors",
                        active
                          ? "bg-[var(--sp-purple)] text-white font-semibold"
                          : "text-[var(--sp-ink)] hover:bg-[var(--sp-gray)]"
                      )}
                    >
                      {h}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Minutes */}
            <div>
              <span className="text-[10px] font-medium text-[var(--sp-ink-muted)] block text-center mb-1">
                Min
              </span>
              <div className="h-28 overflow-y-auto space-y-0.5 pr-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {MINUTES.map((m) => {
                  const active = parsed.minute === m
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => update(parsed.hour12, m, parsed.period)}
                      className={cn(
                        "w-full h-7 rounded-lg text-xs font-medium tabular-nums cursor-pointer transition-colors",
                        active
                          ? "bg-[var(--sp-purple)] text-white font-semibold"
                          : "text-[var(--sp-ink)] hover:bg-[var(--sp-gray)]"
                      )}
                    >
                      {m}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* AM / PM */}
            <div className="flex flex-col">
              <span className="text-[10px] font-medium text-[var(--sp-ink-muted)] block text-center mb-1">
                Period
              </span>
              <div className="space-y-1.5">
                {(["AM", "PM"] as const).map((p) => {
                  const active = parsed.period === p
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => update(parsed.hour12, parsed.minute, p)}
                      className={cn(
                        "w-full h-9 rounded-xl text-xs font-semibold cursor-pointer transition-colors",
                        active
                          ? "bg-[var(--sp-black)] text-white dark:bg-[var(--sp-lavender)] dark:text-black"
                          : "bg-[var(--sp-gray)] text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                      )}
                    >
                      {p}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[var(--sp-hairline)] flex items-center justify-between text-xs">
            <span className="font-mono font-semibold text-[var(--sp-ink)] tabular-nums">
              {value ? formatTime12(value) : "—"}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3.5 py-1 rounded-full bg-[var(--sp-purple)] text-white font-semibold cursor-pointer hover:opacity-90 transition-opacity"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
