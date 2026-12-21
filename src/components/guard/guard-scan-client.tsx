"use client"

import React, { useState, useTransition } from "react"
import { QrCode } from "lucide-react"
import { QRScanner } from "@/components/guard/qr-scanner"
import { VerificationResult, type ScannedPassData } from "@/components/guard/verification-result"
import { verifyGatePassQr } from "@/app/actions/guard"

export function GuardScanClient() {
  const [isPending, startTransition] = useTransition()
  const [isScanningAnim, setIsScanningAnim] = useState(false)
  const [scanData, setScanData] = useState<ScannedPassData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleScan = (payload: string, options?: { fromCamera?: boolean }) => {
    setError(null)
    setScanData(null)
    const fromCamera = Boolean(options?.fromCamera)
    if (!fromCamera) {
      setIsScanningAnim(true)
    }

    return new Promise<void>((resolve) => {
      startTransition(async () => {
        const res = await (fromCamera
          ? verifyGatePassQr(payload)
          : Promise.all([
              verifyGatePassQr(payload),
              new Promise((r) => setTimeout(r, 1200)),
            ]).then(([v]) => v))

        setIsScanningAnim(false)

        if (res.error || !res.data) {
          setScanData(null)
          setError(res.error || "Unable to verify gate pass.")
        } else {
          setScanData(res.data)
        }
        resolve()
      })
    })
  }

  return (
    <div className="space-y-5">
      <QRScanner onScan={handleScan} isLoading={isPending || isScanningAnim} />

      {isScanningAnim && (
        <div className="sp-card p-8 flex flex-col items-center justify-center text-center gap-4 sp-enter">
          <div className="relative w-20 h-20 rounded-2xl bg-[var(--sp-purple-soft)] border border-[var(--sp-purple)]/30 flex items-center justify-center overflow-hidden">
            <QrCode className="w-10 h-10 text-[var(--sp-purple)]" strokeWidth={1.6} />
            <span
              aria-hidden="true"
              className="sp-qr-sweep absolute inset-x-2 top-0 h-0.5 rounded-full bg-[var(--sp-purple)] shadow-[0_0_10px_rgba(137,66,254,0.9)]"
            />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--sp-ink)]">
              Scanning QR pass...
            </p>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
              Verifying authorization and pass validity
            </p>
          </div>
        </div>
      )}

      {!isScanningAnim && error && (
        <div className="sp-card p-5 border-red-500/30 text-sm font-medium text-red-600 dark:text-red-400 sp-enter">
          {error}
        </div>
      )}

      {!isScanningAnim && scanData && <VerificationResult data={scanData} />}
    </div>
  )
}
