import React from "react"
import { Check, Clock, XCircle, QrCode, LogOut, ShieldCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import { normalizeGatePassStatus } from "@/lib/gate-pass-status"

export interface ApprovalTimelineProps {
  status: string
  createdAt?: string
  tgReviewedAt?: string | null
  hodReviewedAt?: string | null
  qrGeneratedAt?: string | null
  entryAt?: string | null
  returnAt?: string | null
  className?: string
}

interface TimelineStep {
  key: string
  label: string
  state: "done" | "current" | "rejected" | "upcoming"
  timestamp?: string | null
  icon: React.ReactNode
}

function formatShortDateTime(ts?: string | null) {
  if (!ts) return null
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return null
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d)
}

export function ApprovalTimeline({
  status,
  createdAt,
  tgReviewedAt,
  hodReviewedAt,
  qrGeneratedAt,
  entryAt,
  returnAt,
  className,
}: ApprovalTimelineProps) {
  const norm = normalizeGatePassStatus(status)

  const tgDone =
    norm !== "PENDING_TG" && norm !== "TG_REJECTED" && norm !== "EXPIRED"
  const hodDone =
    norm === "HOD_APPROVED" ||
    norm === "QR_GENERATED" ||
    norm === "ENTRY_APPROVED" ||
    norm === "OUTSIDE_CAMPUS" ||
    norm === "RETURN_APPROVED" ||
    norm === "COMPLETED"
  const qrDone =
    norm === "QR_GENERATED" ||
    norm === "ENTRY_APPROVED" ||
    norm === "OUTSIDE_CAMPUS" ||
    norm === "RETURN_APPROVED" ||
    norm === "COMPLETED"
  const exitDone =
    norm === "ENTRY_APPROVED" ||
    norm === "OUTSIDE_CAMPUS" ||
    norm === "RETURN_APPROVED" ||
    norm === "COMPLETED"
  const returnDone = norm === "RETURN_APPROVED" || norm === "COMPLETED"

  const steps: TimelineStep[] = [
    {
      key: "submitted",
      label: "Submitted",
      state: "done",
      timestamp: createdAt,
      icon: <Check className="w-3.5 h-3.5" />,
    },
    {
      key: "tg",
      label: norm === "TG_REJECTED" ? "TG Rejected" : "TG Review",
      state:
        norm === "TG_REJECTED"
          ? "rejected"
          : tgDone
          ? "done"
          : norm === "PENDING_TG"
          ? "current"
          : "upcoming",
      timestamp: tgReviewedAt,
      icon:
        norm === "TG_REJECTED" ? (
          <XCircle className="w-3.5 h-3.5" />
        ) : tgDone ? (
          <Check className="w-3.5 h-3.5" />
        ) : (
          <Clock className="w-3.5 h-3.5" />
        ),
    },
    {
      key: "hod",
      label: norm === "HOD_REJECTED" ? "HOD Rejected" : "HOD Review",
      state:
        norm === "HOD_REJECTED"
          ? "rejected"
          : hodDone
          ? "done"
          : norm === "PENDING_HOD" || norm === "TG_APPROVED"
          ? "current"
          : "upcoming",
      timestamp: hodReviewedAt,
      icon:
        norm === "HOD_REJECTED" ? (
          <XCircle className="w-3.5 h-3.5" />
        ) : hodDone ? (
          <Check className="w-3.5 h-3.5" />
        ) : (
          <Clock className="w-3.5 h-3.5" />
        ),
    },
    {
      key: "qr",
      label: norm === "EXPIRED" ? "Expired" : "QR Issued",
      state:
        norm === "EXPIRED"
          ? "rejected"
          : qrDone
          ? "done"
          : "upcoming",
      timestamp: qrGeneratedAt,
      icon: <QrCode className="w-3.5 h-3.5" />,
    },
    {
      key: "exit",
      label: "Gate Exit",
      state: exitDone ? "done" : qrDone ? "current" : "upcoming",
      timestamp: entryAt,
      icon: <LogOut className="w-3.5 h-3.5" />,
    },
    {
      key: "return",
      label: "Returned",
      state: returnDone ? "done" : exitDone ? "current" : "upcoming",
      timestamp: returnAt,
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
    },
  ]

  return (
    <div
      className={cn(
        "sp-card sp-enter p-4 sm:p-5",
        className
      )}
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {steps.map((step, idx) => {
          const ts = formatShortDateTime(step.timestamp)
          const isFinalSuccess =
            (step.key === "return" || step.key === "qr") && step.state === "done"
          return (
            <div
              key={step.key}
              className="relative flex flex-col items-center text-center sp-stagger"
              style={{ "--stagger-index": idx } as React.CSSProperties}
            >
              {idx < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden lg:block absolute top-4 left-[calc(50%+20px)] right-[calc(-50%+20px)] h-[2px] bg-[var(--sp-hairline-strong)] overflow-hidden"
                >
                  {step.state === "done" && (
                    <span
                      className={cn(
                        "block h-full w-full origin-left sp-progress-grow",
                        step.key === "qr" ? "bg-emerald-500" : "bg-[var(--sp-purple)]"
                      )}
                      style={{ animationDelay: `${idx * 90}ms` }}
                    />
                  )}
                </div>
              )}
              <div
                className={cn(
                  "relative z-10 w-8 h-8 rounded-full flex items-center justify-center border transition-all duration-250",
                  isFinalSuccess &&
                    "bg-emerald-500 border-emerald-500 text-white shadow-[0_0_0_4px_rgba(16,185,129,0.18)]",
                  !isFinalSuccess &&
                    step.state === "done" &&
                    "bg-[var(--sp-purple)] border-[var(--sp-purple)] text-white shadow-[0_4px_12px_rgba(137,66,254,0.28)]",
                  step.state === "current" &&
                    "bg-[var(--sp-purple-soft)] border-[var(--sp-purple)] text-[var(--sp-purple)] dark:text-[var(--sp-lavender)] ring-4 ring-[var(--sp-purple)]/20 sp-icon-settle",
                  step.state === "rejected" &&
                    "bg-red-500/15 border-red-500 text-red-600 dark:text-red-400 ring-4 ring-red-500/15",
                  step.state === "upcoming" &&
                    "bg-[var(--sp-white)] dark:bg-white/5 border-[var(--sp-purple)]/30 text-[var(--sp-purple)]/70 dark:text-[var(--sp-lavender)]/75"
                )}
              >
                <span
                  className={cn(
                    "inline-flex items-center justify-center",
                    step.state !== "upcoming" && "sp-icon-settle"
                  )}
                  style={
                    step.state !== "upcoming"
                      ? { animationDelay: `${idx * 90 + 80}ms` }
                      : undefined
                  }
                >
                  {step.icon}
                </span>
              </div>
              <p className="mt-2 text-xs font-semibold text-[var(--sp-ink)]">{step.label}</p>
              {ts && (
                <p className="mt-0.5 text-[10px] text-[var(--sp-ink-secondary)] tabular-nums">{ts}</p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
