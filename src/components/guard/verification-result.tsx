"use client"

import React from "react"
import { CheckCircle2, Clock, XCircle, AlertTriangle } from "lucide-react"
import { Avatar } from "@/components/ui/avatar"
import { StatusBadge } from "@/components/portal"
import type { VerificationResultCode } from "@/app/actions/guard"

export interface ScannedPassData {
  verificationResult: VerificationResultCode
  canApproveEntry: boolean
  canDeclineEntry: boolean
  canApproveReturn: boolean
  pass: {
    id: string
    passCode: string
    reason: string
    destination: string
    passDate: string
    returnDate: string
    leavingTime: string
    expectedReturnTime: string
    status: string
    qrToken?: string | null
    entryAt?: string | null
    returnAt?: string | null
    student: {
      id: string
      name: string
      studentId: string
      rollNo: string
      department: string
      year: string
      division: string
      phone: string | null
    }
  }
}

const RESULT_BANNER: Record<
  VerificationResultCode,
  { title: string; subtitle: string; style: string; icon: React.ReactNode }
> = {
  VALID: {
    title: "APPROVED",
    subtitle: "Valid HOD-authorized gate pass. Student cleared.",
    style:
      "bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-600/20",
    icon: <CheckCircle2 className="w-10 h-10 shrink-0 text-white" />,
  },
  PENDING: {
    title: "PENDING",
    subtitle: "This gate pass has not completed TG and HOD authorization.",
    style: "bg-amber-500 border-amber-400 text-white shadow-lg shadow-amber-500/20",
    icon: <Clock className="w-10 h-10 shrink-0 text-white" />,
  },
  REJECTED: {
    title: "REJECTED",
    subtitle: "This request was rejected and is not valid for campus exit.",
    style: "bg-red-600 border-red-500 text-white shadow-lg shadow-red-600/20",
    icon: <XCircle className="w-10 h-10 shrink-0 text-white" />,
  },
  EXPIRED: {
    title: "REJECTED — EXPIRED",
    subtitle: "Pass validity window has elapsed.",
    style: "bg-red-600 border-red-500 text-white shadow-lg shadow-red-600/20",
    icon: <AlertTriangle className="w-10 h-10 shrink-0 text-white" />,
  },
  ALREADY_USED: {
    title: "REJECTED — ALREADY USED",
    subtitle: "This gate pass has already been verified at the gate.",
    style: "bg-red-600 border-red-500 text-white shadow-lg shadow-red-600/20",
    icon: <XCircle className="w-10 h-10 shrink-0 text-white" />,
  },
}

export function VerificationResult({ data }: { data: ScannedPassData }) {
  const banner = RESULT_BANNER[data.verificationResult]
  const { pass } = data

  return (
    <div className="sp-card p-5 sm:p-6 space-y-5 sp-enter">
      {/* Big Verification Status Banner (Green / Red) */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 ${banner.style}`}
      >
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          {banner.icon}
          <div className="min-w-0">
            <p className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
              {banner.title}
            </p>
            <p className="text-xs sm:text-sm text-white/90 mt-1">{banner.subtitle}</p>
          </div>
        </div>
        <div className="shrink-0 self-start sm:self-center">
          <StatusBadge
            status={pass.status}
            className="bg-white/95 text-black border-0 shadow-sm"
          />
        </div>
      </div>

      {/* Student & Pass Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] space-y-3">
          <div className="flex items-center gap-3">
            <Avatar
              name={pass.student.name}
              size="md"
              className="w-12 h-12 rounded-full !bg-none !bg-[var(--sp-black)] dark:!bg-[var(--sp-lavender)] !text-white dark:!text-black !border-0 text-sm font-bold shrink-0"
            />
            <div className="min-w-0">
              <p className="text-base font-bold text-[var(--sp-ink)] truncate">
                {pass.student.name}
              </p>
              <p className="text-xs text-[var(--sp-ink-secondary)]">
                {pass.student.rollNo} · {pass.student.department}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--sp-hairline)] text-xs">
            <div>
              <span className="text-[var(--sp-ink-secondary)]">Student ID</span>
              <p className="font-mono font-semibold text-[var(--sp-ink)] mt-0.5">
                {pass.student.studentId}
              </p>
            </div>
            <div>
              <span className="text-[var(--sp-ink-secondary)]">Pass ID</span>
              <p className="font-mono font-semibold text-[var(--sp-ink)] mt-0.5">
                {pass.passCode}
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] space-y-2.5 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-[var(--sp-ink-secondary)]">Reason</span>
            <span className="font-semibold text-[var(--sp-ink)] text-right">{pass.reason}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[var(--sp-ink-secondary)]">Destination</span>
            <span className="font-semibold text-[var(--sp-ink)] text-right">
              {pass.destination}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[var(--sp-ink-secondary)]">Departure Time</span>
            <span className="font-semibold text-[var(--sp-ink)] tabular-nums">
              {pass.leavingTime} ({pass.passDate})
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[var(--sp-ink-secondary)]">Expected Return</span>
            <span className="font-semibold text-[var(--sp-ink)] tabular-nums">
              {pass.expectedReturnTime} ({pass.returnDate})
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
