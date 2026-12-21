"use client"

import React, { useState, useTransition } from "react"
import { CheckCircle2, Clock, XCircle, AlertTriangle } from "lucide-react"
import { Avatar } from "@/components/ui/avatar"
import { StatusBadge, ConfirmationModal } from "@/components/portal"
import { recordGuardAction, type VerificationResultCode } from "@/app/actions/guard"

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
    title: "APPROVED — VALID PASS",
    subtitle: "HOD authorized pass verified. Student cleared for gate action.",
    style:
      "bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-600/20",
    icon: <CheckCircle2 className="w-9 h-9 shrink-0 text-white" />,
  },
  PENDING: {
    title: "PENDING APPROVAL",
    subtitle: "This gate pass has not completed TG and HOD authorization.",
    style: "bg-amber-500 border-amber-400 text-white shadow-lg shadow-amber-500/20",
    icon: <Clock className="w-9 h-9 shrink-0 text-white" />,
  },
  REJECTED: {
    title: "REJECTED PASS",
    subtitle: "This request was rejected and is not valid for campus exit.",
    style: "bg-red-600 border-red-500 text-white shadow-lg shadow-red-600/20",
    icon: <XCircle className="w-9 h-9 shrink-0 text-white" />,
  },
  EXPIRED: {
    title: "REJECTED — EXPIRED PASS",
    subtitle: "Pass validity window has elapsed.",
    style: "bg-red-600 border-red-500 text-white shadow-lg shadow-red-600/20",
    icon: <AlertTriangle className="w-9 h-9 shrink-0 text-white" />,
  },
  ALREADY_USED: {
    title: "REJECTED — ALREADY USED",
    subtitle: "This gate pass has already been verified at the gate.",
    style: "bg-red-600 border-red-500 text-white shadow-lg shadow-red-600/20",
    icon: <XCircle className="w-9 h-9 shrink-0 text-white" />,
  },
}

export function VerificationResult({
  data,
  onActionComplete,
}: {
  data: ScannedPassData
  onActionComplete: (passId: string) => void
}) {
  const [isPending, startTransition] = useTransition()
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [declineOpen, setDeclineOpen] = useState(false)

  const banner = RESULT_BANNER[data.verificationResult]
  const { pass } = data

  const executeAction = (
    action: "ENTRY_APPROVED" | "ENTRY_DECLINED" | "RETURN_APPROVED",
    remarks?: string
  ) => {
    setActionError(null)
    setActionSuccess(null)
    startTransition(async () => {
      const res = await recordGuardAction(pass.id, action, remarks)
      if (res.error) {
        setActionError(res.error)
      } else {
        setDeclineOpen(false)
        setActionSuccess(
          action === "ENTRY_APPROVED"
            ? "Gate pass approved and logged."
            : "Gate pass rejected and logged."
        )
        onActionComplete(pass.id)
      }
    })
  }

  return (
    <div className="sp-card p-5 sm:p-6 space-y-5 sp-enter">
      {/* Big Verification Status Banner (Green / Red) */}
      <div className={`rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 ${banner.style}`}>
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          {banner.icon}
          <div className="min-w-0">
            <p className="text-xl sm:text-2xl font-bold tracking-tight leading-tight">
              {banner.title}
            </p>
            <p className="text-xs sm:text-sm text-white/90 mt-1">{banner.subtitle}</p>
          </div>
        </div>
        <div className="shrink-0 self-start sm:self-center">
          <StatusBadge status={pass.status} className="bg-white/95 text-black border-0 shadow-sm" />
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-xs font-medium text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {actionSuccess}
        </div>
      )}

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

      {/* Guard Actions: Approve / Rejected */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        {data.canDeclineEntry && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => setDeclineOpen(true)}
            className="sp-press w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-base font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <XCircle className="w-5 h-5" />
            Rejected
          </button>
        )}

        {data.canApproveEntry && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => executeAction("ENTRY_APPROVED")}
            className="sp-press w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-base font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-5 h-5" />
            Approve
          </button>
        )}
      </div>

      <ConfirmationModal
        open={declineOpen}
        title="Reject Gate Pass"
        description="This will reject the gate pass at the entrance and record it in the audit log."
        confirmLabel="Reject"
        variant="danger"
        remarkLabel="Reason (Optional)"
        remarkPlaceholder="Add security note..."
        isLoading={isPending}
        onConfirm={(remark) => executeAction("ENTRY_DECLINED", remark)}
        onClose={() => setDeclineOpen(false)}
      />
    </div>
  )
}
