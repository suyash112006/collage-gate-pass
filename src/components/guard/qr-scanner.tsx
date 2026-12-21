"use client"

import React, { useEffect, useRef, useState, useCallback } from "react"
import jsQR from "jsqr"
import { Camera, CameraOff, Search, QrCode } from "lucide-react"

interface QRScannerProps {
  onScan: (payload: string) => void
  isLoading?: boolean
}

export function QRScanner({ onScan, isLoading = false }: QRScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)
  const lastScannedRef = useRef<string>("")

  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [manualInput, setManualInput] = useState("")

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = 0
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraActive(false)
  }, [])

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [stopCamera])

  const scanFrame = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !streamRef.current) return

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext("2d", { willReadFrequently: true })
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        })
        if (code?.data && code.data !== lastScannedRef.current) {
          lastScannedRef.current = code.data
          stopCamera()
          onScan(code.data)
          return
        }
      }
    }

    rafRef.current = requestAnimationFrame(scanFrame)
  }, [onScan, stopCamera])

  const startCamera = async () => {
    setCameraError(null)
    lastScannedRef.current = ""
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is not supported in this browser. Use manual entry below.")
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      })
      streamRef.current = stream
      setCameraActive(true)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        rafRef.current = requestAnimationFrame(scanFrame)
      }
    } catch {
      setCameraError("Unable to access camera. Check browser permissions or enter Pass ID manually.")
      stopCamera()
    }
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualInput.trim()) return
    onScan(manualInput.trim())
  }

  return (
    <div className="sp-card sp-enter p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] flex items-center justify-center">
            <QrCode className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[var(--sp-ink)]">QR Gate Scanner</h2>
            <p className="text-xs text-[var(--sp-ink-secondary)]">
              Scan student QR pass or enter Pass ID / QR token manually
            </p>
          </div>
        </div>

        {cameraActive && (
          <button
            type="button"
            onClick={stopCamera}
            className="sp-press inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer bg-red-600 hover:bg-red-700 text-white"
          >
            <CameraOff className="w-3.5 h-3.5" />
            Stop Camera
          </button>
        )}
      </div>

      {/* Camera Viewport */}
      <div className="relative rounded-2xl overflow-hidden bg-[var(--sp-gray)] dark:bg-black/60 border border-[var(--sp-hairline)] min-h-[220px] aspect-video max-h-[320px] flex items-center justify-center">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover ${cameraActive ? "block" : "hidden"}`}
        />
        <canvas ref={canvasRef} className="hidden" />

        {cameraActive && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-44 h-44 rounded-2xl border-2 border-[var(--sp-purple)] shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
          </div>
        )}

        {!cameraActive && (
          <div className="text-center px-6 py-6 space-y-3">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] flex items-center justify-center text-[var(--sp-purple)]">
              <Camera className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--sp-ink)]">
                Camera is idle
              </p>
              <p className="text-xs text-[var(--sp-ink-secondary)]">
                Open camera to scan a student QR pass, or enter the Pass ID below.
              </p>
            </div>
            <button
              type="button"
              onClick={startCamera}
              className="sp-press inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              Open Camera
            </button>
          </div>
        )}
      </div>

      {cameraError && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300">
          {cameraError}
        </div>
      )}

      {/* Manual Lookup Fallback */}
      <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--sp-ink-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Enter Pass ID, UUID, or QR Token (e.g. GP-...)"
            className="w-full h-11 pl-10 pr-4 rounded-full bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] placeholder:text-[var(--sp-ink-secondary)] focus:outline-none focus:border-[var(--sp-purple)]"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading || !manualInput.trim()}
          className="sp-press h-11 px-6 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          {isLoading ? "Verifying..." : "Verify Pass"}
        </button>
      </form>
    </div>
  )
}
