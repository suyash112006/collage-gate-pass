"use client"

import React, { useEffect, useRef, useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

export interface StudentSelectOption {
  value: string
  label: string
  icon?: React.ReactNode
}

interface StudentSelectProps {
  id?: string
  value: string
  onChange: (value: string) => void
  options: StudentSelectOption[]
  disabled?: boolean
  className?: string
  placeholder?: string
}

export function StudentSelect({
  id,
  value,
  onChange,
  options,
  disabled = false,
  className,
  placeholder = "Select option",
}: StudentSelectProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const selectedOption = options.find((opt) => opt.value === value)

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    function handleEsc(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handleOutside)
    document.addEventListener("keydown", handleEsc)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      document.removeEventListener("keydown", handleEsc)
    }
  }, [])

  return (
    <div className={cn("relative w-full", className)} ref={containerRef}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-2xl border px-3.5 text-sm text-left cursor-pointer transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
          open
            ? "bg-[var(--sp-white)] border-[var(--sp-purple-deep)] shadow-[inset_0_0_0_0.75px_var(--sp-purple)]"
            : "bg-[var(--sp-gray)] dark:bg-white/10 border-[var(--sp-hairline-strong)] hover:border-[var(--sp-ink)]/25"
        )}
      >
        <span className="flex items-center gap-2.5 min-w-0 truncate text-[var(--sp-ink)]">
          {selectedOption?.icon && (
            <span className="text-[var(--sp-purple)] shrink-0">{selectedOption.icon}</span>
          )}
          <span className="truncate">{selectedOption?.label || placeholder}</span>
        </span>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-[var(--sp-ink-secondary)] shrink-0 transition-transform duration-200",
            open && "rotate-180 text-[var(--sp-purple)]"
          )}
          strokeWidth={1.75}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-labelledby={id}
          className="sp-enter absolute left-0 right-0 mt-2 rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] shadow-[0_14px_34px_rgba(0,0,0,0.12)] p-1.5 z-50 max-h-64 overflow-y-auto"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-colors text-left",
                  isSelected
                    ? "bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]"
                    : "text-[var(--sp-ink)] hover:bg-[var(--sp-gray)] dark:hover:bg-white/10"
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {opt.icon && (
                    <span
                      className={cn(
                        "shrink-0",
                        isSelected ? "text-[var(--sp-purple)]" : "text-[var(--sp-ink-secondary)]"
                      )}
                    >
                      {opt.icon}
                    </span>
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && (
                  <Check className="w-4 h-4 text-[var(--sp-purple)] shrink-0" strokeWidth={2.2} />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
