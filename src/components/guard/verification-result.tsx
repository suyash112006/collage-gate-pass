"use client"

import React, { useState, useTransition } from "react"
import { CheckCircle2, Clock, XCircle, AlertTriangle, LogOut, LogIn } from "lucide-react"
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
    title: "Valid Approved Pass",
    subtitle: "HOD authorized pass verified. Ready for gate action.",
    style:
      "bg-emerald-500/12 border-emerald-500/30 text-emerald-700 dark:text-emerald-300",
    icon: <CheckCircle2 className="w-6 h-6 shrink-0" />,
  },
  PENDING: {
    title: "Approval Pending",
    subtitle: "This gate pass has not completed TG and HOD authorization.",
    style: "bg-amber-500/12 border-amber-500/30 text-amber-700 dark:text-amber-300",
    icon: <Clock className="w-6 h-6 shrink-0" />,
  },
  REJECTED: {
    title: "Pass Rejected",
    subtitle: "This request was declined by TG or HOD.",
    style: "bg-red-500/12 border-red-500/30 text-red-700 dark:text-red-300",
    icon: <XCircle className="w-6 h-6 shrink-0" />,
  },
  EXPIRED: {
    title: "Pass Expired",
    subtitle: "Pass validity window has elapsed.",
    style: "bg-red-500/12 border-red-500/30 text-red-700 dark:text-red-300",
    icon: <AlertTriangle className="w-6 h-6 shrink-0" />,
  },
  ALREADY_USED: {
    title: "Already Verified",
    subtitle: "This pass has already completed exit and return.",
    style: "bg-red-500/12 border-red-500/30 text-red-700 dark:text-red-300",
    icon: <XCircle className="w-6 h-6 shrink-0" />,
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
            ? "Campus exit approved and logged."
            : action === "RETURN_APPROVED"
            ? "Campus return approved. Pass marked Completed."
            : "Exit declined and logged."
        )
        onActionComplete(pass.id)
      }
    })
  }

  return (
    <div className="sp-card p-5 sm:p-6 space-y-5 sp-enter">
      {/* Verification Status Banner */}
      <div className={`rounded-2xl border p-4 flex items-center gap-3.5 ${banner.style}`}>
        {banner.icon}
        <div className="flex-1 min-w-0">
          <p className="text-base font-bold leading-tight">{banner.title}</p>
          <p className="text-xs opacity-90 mt-0.5">{banner.subtitle}</p>
        </div>
        <StatusBadge status={pass.status} />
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

      {/* Guard Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        {data.canDeclineEntry && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => setDeclineOpen(true)}
            className="sp-press inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <XCircle className="w-4 h-4" />
            Decline Entry
          </button>
        )}

        {data.canApproveEntry && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => executeAction("ENTRY_APPROVED")}
            className="sp-press inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="w-4 h-4" />
            Approve Entry (Exit)
          </button>
        )}

        {data.canApproveReturn && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => executeAction("RETURN_APPROVED")}
            className="sp-press inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            Approve Return
          </button>
        )}
      </div>

      <ConfirmationModal
        open={declineOpen}
        title="Decline Gate Entry"
        description="This will block campus exit for this pass and record the refusal in the audit log."
        confirmLabel="Decline Entry"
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
