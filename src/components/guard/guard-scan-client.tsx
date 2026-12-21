"use client"

import React, { useState, useTransition } from "react"
import { QRScanner } from "@/components/guard/qr-scanner"
import { VerificationResult, type ScannedPassData } from "@/components/guard/verification-result"
import { verifyGatePassQr } from "@/app/actions/guard"

export function GuardScanClient() {
  const [isPending, startTransition] = useTransition()
  const [scanData, setScanData] = useState<ScannedPassData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleScan = (payload: string) => {
    setError(null)
    startTransition(async () => {
      const res = await verifyGatePassQr(payload)
      if (res.error || !res.data) {
        setScanData(null)
        setError(res.error || "Unable to verify gate pass.")
      } else {
        setScanData(res.data)
      }
    })
  }

  return (
    <div className="space-y-5">
      <QRScanner onScan={handleScan} isLoading={isPending} />

      {error && (
        <div className="sp-card p-5 border-red-500/30 text-sm font-medium text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {scanData && (
        <VerificationResult
          data={scanData}
          onActionComplete={(passId) => handleScan(passId)}
        />
      )}
    </div>
  )
}
