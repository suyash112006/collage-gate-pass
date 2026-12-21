"use client"

import { useState, useTransition } from "react"
import { reviewGatePass } from "@/app/actions/gate-pass"
import { useRouter } from "next/navigation"
import { CheckCircle2, XCircle, AlertCircle, Send } from "lucide-react"
import { ConfirmationModal } from "@/components/portal"
import { normalizeGatePassStatus } from "@/lib/gate-pass-status"

export function ReviewControls({
  passId,
  initialStatus,
}: {
  passId: string
  initialStatus: string
}) {
  const router = useRouter()
  const [optimisticStatus, setOptimisticStatus] = useState<string | null>(null)
  const currentStatus = optimisticStatus || initialStatus
  const norm = normalizeGatePassStatus(currentStatus)

  const [isPending, startTransition] = useTransition()
  const [modalMode, setModalMode] = useState<"approve" | "reject" | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [successNote, setSuccessNote] = useState<string | null>(null)

  const isPendingTg = norm === "PENDING_TG"
  const isForwardedOrDone =
    norm === "TG_APPROVED" ||
    norm === "PENDING_HOD" ||
    norm === "HOD_APPROVED" ||
    norm === "QR_GENERATED" ||
    norm === "ENTRY_APPROVED" ||
    norm === "OUTSIDE_CAMPUS" ||
    norm === "RETURN_APPROVED" ||
    norm === "COMPLETED"

  const handleConfirm = (remark: string) => {
    if (!modalMode) return
    const decision = modalMode === "approve" ? "approved" : "declined"
    setError(null)

    startTransition(async () => {
      const result = await reviewGatePass(passId, decision, remark)
      if (result.error) {
        setError(result.error)
      } else {
        setOptimisticStatus(decision === "approved" ? "PENDING_HOD" : "TG_REJECTED")
        setSuccessNote(
          decision === "approved"
            ? "Approved and forwarded to HOD for final authorization."
            : "Gate pass rejected and student notified."
        )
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

      {successNote && (
        <div className="rounded-2xl bg-emerald-500/10 p-4 border border-emerald-500/20 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
            {successNote}
          </p>
        </div>
      )}

      {!isPendingTg && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)]">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              isForwardedOrDone
                ? "bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]"
                : "bg-red-500/10 text-red-600 dark:text-red-400"
            }`}
          >
            {isForwardedOrDone ? (
              <Send className="w-4 h-4" />
            ) : (
              <XCircle className="w-4 h-4" />
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--sp-ink)]">
              {isForwardedOrDone
                ? "Forwarded to HOD Portal"
                : "Rejected at TG Review"}
            </p>
            <p className="text-xs text-[var(--sp-ink-secondary)]">
              {isForwardedOrDone
                ? "QR codes are issued only after final HOD approval."
                : "The student has been notified of the rejection."}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <p className="text-xs text-[var(--sp-ink-secondary)]">
          Stage 1 TG Decision • Approving forwards this pass to the HOD queue.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          {(isPendingTg || isForwardedOrDone) && (
            <button
              type="button"
              onClick={() => setModalMode("reject")}
              disabled={isPending}
              className="sp-press inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              Reject
            </button>
          )}
          {(isPendingTg || norm === "TG_REJECTED") && (
            <button
              type="button"
              onClick={() => setModalMode("approve")}
              disabled={isPending}
              className="sp-press inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              Approve &amp; Forward to HOD
            </button>
          )}
        </div>
      </div>

      <ConfirmationModal
        open={modalMode !== null}
        title={
          modalMode === "approve"
            ? "Approve & Forward to HOD"
            : "Reject Gate Pass Request"
        }
        description={
          modalMode === "approve"
            ? "This will approve Stage 1 TG review and forward the request to the HOD Portal."
            : "The student will be notified that their request was rejected."
        }
        confirmLabel={modalMode === "approve" ? "Approve & Forward" : "Reject Request"}
        variant={modalMode === "approve" ? "primary" : "danger"}
        remarkLabel="TG Remarks (Optional)"
        remarkPlaceholder={
          modalMode === "approve"
            ? "Add optional notes for the HOD..."
            : "Provide a clear reason for rejection..."
        }
        isLoading={isPending}
        onConfirm={handleConfirm}
        onClose={() => setModalMode(null)}
      />
    </div>
  )
}
