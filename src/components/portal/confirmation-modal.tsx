"use client"

import React, { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { X, AlertTriangle, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useBackToClose } from "@/lib/use-back-to-close"

export interface ConfirmationModalProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: "primary" | "danger" | "success"
  requireRemark?: boolean
  remarkLabel?: string
  remarkPlaceholder?: string
  isLoading?: boolean
  onConfirm: (remark: string) => void | Promise<void>
  onClose: () => void
}

export function ConfirmationModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  requireRemark = false,
  remarkLabel = "Remarks",
  remarkPlaceholder = "Add remarks (optional)...",
  isLoading = false,
  onConfirm,
  onClose,
}: ConfirmationModalProps) {
  const [remark, setRemark] = useState("")
  useBackToClose(open, () => {
    if (!isLoading) onClose()
  })

  useEffect(() => {
    if (!open) setRemark("")
  }, [open])

  useEffect(() => {
    if (!open) return
    document.body.style.overflow = "hidden"
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) onClose()
    }
    document.addEventListener("keydown", handleEsc)
    return () => {
      document.body.style.overflow = ""
      document.removeEventListener("keydown", handleEsc)
    }
  }, [open, isLoading, onClose])

  if (!open || typeof document === "undefined") return null

  const canSubmit = !requireRemark || remark.trim().length > 0

  return createPortal(
    <div
      className="portal-student fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!isLoading) onClose()
      }}
    >
      <div
        className="sp-enter w-full max-w-md rounded-3xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] shadow-[0_24px_64px_rgba(0,0,0,0.28)] p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                variant === "danger"
                  ? "bg-red-500/15 text-red-600 dark:text-red-400"
                  : variant === "success"
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]"
              )}
            >
              {variant === "danger" ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </span>
            <div>
              <h3 className="text-base font-bold text-[var(--sp-ink)]">{title}</h3>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">{description}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[var(--sp-ink-secondary)] hover:bg-[var(--sp-gray)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--sp-ink)]">
            {remarkLabel}
            {requireRemark && <span className="text-red-500 ml-1">*</span>}
          </label>
          <textarea
            rows={3}
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder={remarkPlaceholder}
            disabled={isLoading}
            className="w-full rounded-2xl border border-[var(--sp-hairline)] bg-[var(--sp-gray)] dark:bg-white/5 px-3.5 py-2.5 text-sm text-[var(--sp-ink)] placeholder:text-[var(--sp-ink-secondary)] focus:outline-none focus:border-[var(--sp-purple)] resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-full text-sm font-medium border border-[var(--sp-hairline)] text-[var(--sp-ink)] hover:bg-[var(--sp-gray)] transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(remark.trim())}
            disabled={isLoading || !canSubmit}
            className={cn(
              "sp-press px-5 py-2 rounded-full text-sm font-semibold text-white transition-all cursor-pointer disabled:opacity-50",
              variant === "danger"
                ? "bg-red-600 hover:bg-red-700"
                : variant === "success"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : "bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)]"
            )}
          >
            {isLoading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
