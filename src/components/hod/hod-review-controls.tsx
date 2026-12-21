"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, XCircle, AlertCircle, QrCode, Clock } from "lucide-react"
import { ConfirmationModal } from "@/components/portal"
import { reviewHodGatePass } from "@/app/actions/hod"
import { normalizeGatePassStatus } from "@/lib/gate-pass-status"

export function HodReviewControls({
  passId,
  initialStatus,
  qrToken,
}: {
  passId: string
  initialStatus: string
  qrToken?: string | null
}) {
  const router = useRouter()
  const [optimisticStatus, setOptimisticStatus] = useState<string | null>(null)
  const [issuedToken, setIssuedToken] = useState<string | null>(qrToken || null)
  const currentStatus = optimisticStatus || initialStatus
  const norm = normalizeGatePassStatus(currentStatus)

  const [isPending, startTransition] = useTransition()
  const [modalMode, setModalMode] = useState<"approve" | "reject" | null>(null)
  const [error, setError] = useState<string | null>(null)

  const isPendingTg = norm === "PENDING_TG"
  const canReview = norm === "PENDING_HOD" || norm === "TG_APPROVED"
  const isApproved =
    norm === "HOD_APPROVED" ||
    norm === "QR_GENERATED" ||
    norm === "ENTRY_APPROVED" ||
    norm === "OUTSIDE_CAMPUS" ||
    norm === "RETURN_APPROVED" ||
    norm === "COMPLETED"

  const handleConfirm = (remark: string) => {
    if (!modalMode) return
    setError(null)
    startTransition(async () => {
      const res = await reviewHodGatePass(passId, modalMode, remark)
      if (res.error) {
        setError(res.error)
      } else {
        setOptimisticStatus(modalMode === "approve" ? "QR_GENERATED" : "HOD_REJECTED")
        if (res.qrToken) setIssuedToken(res.qrToken)
        setModalMode(null)
        router.refresh()
      }
    })
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-2xl bg-red-500/10 p-4 border border-red-500/20 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-700 dark:text-red-300">Action Failed</p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {isApproved && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                Final HOD Approval Granted — QR Issued
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                QR code is now active in the Student Portal and verifiable by Gate Guards.
              </p>
            </div>
          </div>
          {issuedToken && (
            <span className="hidden sm:inline-flex font-mono text-xs font-semibold px-3 py-1.5 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline)] text-[var(--sp-ink)]">
              {issuedToken}
            </span>
          )}
        </div>
      )}

      {isPendingTg && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25">
          <span className="w-10 h-10 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              Pending Teacher Guardian Review
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
              Strict workflow active: HOD final approval and QR generation unlock once the assigned TG approves this pass.
            </p>
          </div>
        </div>
      )}

      {(norm === "HOD_REJECTED" || norm === "TG_REJECTED") && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-500/20">
          <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
          <p className="text-sm font-semibold text-red-700 dark:text-red-300">
            {norm === "TG_REJECTED"
              ? "Rejected by Teacher Guardian — Workflow closed."
              : "Rejected by HOD — Student has been notified."}
          </p>
        </div>
      )}

      {canReview && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <p className="text-xs text-[var(--sp-ink-secondary)]">
            Final Authorization • Approving generates a unique QR code for campus exit.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setModalMode("reject")}
              disabled={isPending}
              className="sp-press inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              Reject
            </button>
            <button
              type="button"
              onClick={() => setModalMode("approve")}
              disabled={isPending}
              className="sp-press inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              Final Approve &amp; Generate QR
            </button>
          </div>
        </div>
      )}

      <ConfirmationModal
        open={modalMode !== null}
        title={
          modalMode === "approve"
            ? "Grant Final HOD Approval"
            : "Reject Gate Pass Application"
        }
        description={
          modalMode === "approve"
            ? "This will generate a unique QR pass, unlock it in the Student Portal, and enable Gate Guard verification."
            : "This will reject the TG-approved pass and notify the student."
        }
        confirmLabel={modalMode === "approve" ? "Final Approve" : "Reject Pass"}
        variant={modalMode === "approve" ? "primary" : "danger"}
        remarkLabel="HOD Remarks (Optional)"
        remarkPlaceholder={
          modalMode === "approve"
            ? "Add optional authorization note..."
            : "Provide reason for rejection..."
        }
        isLoading={isPending}
        onConfirm={handleConfirm}
        onClose={() => setModalMode(null)}
      />
    </div>
  )
}
