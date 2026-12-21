"use client"

import React, { useEffect, useRef, useState, useCallback } from "react"
import { createPortal } from "react-dom"
import jsQR from "jsqr"
import { Camera, Search, QrCode, X } from "lucide-react"
import { useBackToClose } from "@/lib/use-back-to-close"

interface QRScannerProps {
  onScan: (payload: string, options?: { fromCamera?: boolean }) => Promise<void> | void
  isLoading?: boolean
}

export function QRScanner({ onScan, isLoading = false }: QRScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number>(0)
  const lastScannedRef = useRef<string>("")
  const scanTimerRef = useRef<number | null>(null)

  const [cameraActive, setCameraActive] = useState(false)
  const [scanDetected, setScanDetected] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [manualInput, setManualInput] = useState("")

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = 0
    if (scanTimerRef.current) {
      window.clearTimeout(scanTimerRef.current)
      scanTimerRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setScanDetected(false)
    setCameraActive(false)
  }, [])

  useBackToClose(cameraActive, stopCamera)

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
          // Freeze the camera on the captured QR frame while running the 1.5s scan animation
          try {
            video.pause()
          } catch {
            // ignore
          }
          setScanDetected(true)

          // Run backend verification while showing 1.5s scan animation inside full-screen camera
          const verifyPromise = Promise.resolve(onScan(code.data, { fromCamera: true }))
          const animPromise = new Promise<void>((resolve) => {
            scanTimerRef.current = window.setTimeout(resolve, 1500)
          })

          Promise.all([verifyPromise, animPromise]).then(() => {
            stopCamera()
          })
          return
        }
      }
    }

    rafRef.current = requestAnimationFrame(scanFrame)
  }, [onScan, stopCamera])

  // Attach MediaStream to full-screen <video> once mounted
  useEffect(() => {
    if (!cameraActive || !streamRef.current) return
    const video = videoRef.current
    if (!video) return

    let cancelled = false
    video.srcObject = streamRef.current
    video
      .play()
      .then(() => {
        if (!cancelled) {
          rafRef.current = requestAnimationFrame(scanFrame)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError("Unable to start camera preview.")
          stopCamera()
        }
      })

    return () => {
      cancelled = true
    }
  }, [cameraActive, scanFrame, stopCamera])

  const startCamera = async () => {
    setCameraError(null)
    setScanDetected(false)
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
    } catch {
      setCameraError("Unable to access camera. Check browser permissions or enter Pass ID manually.")
      stopCamera()
    }
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualInput.trim()) return
    onScan(manualInput.trim(), { fromCamera: false })
  }

  return (
    <div className="sp-card sp-enter p-5 sm:p-6 space-y-5">
      <div className="flex items-center gap-2.5">
        <span className="w-9 h-9 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] flex items-center justify-center shrink-0">
          <QrCode className="w-4 h-4" />
        </span>
        <div>
          <h2 className="text-base font-bold text-[var(--sp-ink)]">QR Gate Scanner</h2>
          <p className="text-xs text-[var(--sp-ink-secondary)]">
            Scan student QR pass or enter Pass ID / QR token manually
          </p>
        </div>
      </div>

      {/* Idle Camera Box with Open Camera button */}
      <div className="relative w-full rounded-2xl overflow-hidden bg-[var(--sp-gray)] dark:bg-black/60 border border-[var(--sp-hairline)] min-h-[210px] sm:aspect-video sm:max-h-[300px] flex items-center justify-center">
        <canvas ref={canvasRef} className="hidden" />
        <div className="w-full text-center px-4 sm:px-6 py-6 space-y-3">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] flex items-center justify-center text-[var(--sp-purple)]">
            <Camera className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <div className="space-y-1 max-w-xs mx-auto">
            <p className="text-sm font-semibold text-[var(--sp-ink)]">
              Camera is idle
            </p>
            <p className="text-xs text-[var(--sp-ink-secondary)] leading-relaxed">
              Open camera to scan a student QR pass, or enter the Pass ID below.
            </p>
          </div>
          <button
            type="button"
            onClick={startCamera}
            className="sp-press inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-xs font-semibold transition-colors cursor-pointer touch-manipulation"
          >
            <Camera className="w-3.5 h-3.5" />
            Open Camera
          </button>
        </div>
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
            placeholder="Enter Pass ID or QR Token (e.g. GP-...)"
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

      {/* Full-Screen Camera Modal */}
      {cameraActive &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black flex flex-col justify-between overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Full-screen QR scanner"
          >
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Dark vignette with centered cutout feel */}
            <div className="pointer-events-none absolute inset-0 bg-black/35" />

            {/* Top bar */}
            <div className="relative z-10 flex items-center justify-between px-4 pt-4 sm:px-6 sm:pt-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white text-xs font-semibold">
                <QrCode className="w-4 h-4 text-[var(--sp-lavender)]" />
                Scan Student QR
              </div>
              <button
                type="button"
                onClick={stopCamera}
                aria-label="Close camera"
                className="sp-press inline-flex items-center justify-center w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white hover:bg-black/80 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Center QR target frame + 1.5s scan animation */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6">
              <div
                className={`relative w-64 h-64 sm:w-72 sm:h-72 rounded-3xl border-2 transition-colors duration-300 overflow-hidden ${
                  scanDetected
                    ? "border-emerald-400 bg-emerald-500/15 shadow-[0_0_40px_rgba(16,185,129,0.45)]"
                    : "border-white/70 bg-black/15 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
                }`}
              >
                {/* Corner accents */}
                <span className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-[var(--sp-purple)] rounded-tl-2xl" />
                <span className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-[var(--sp-purple)] rounded-tr-2xl" />
                <span className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-[var(--sp-purple)] rounded-bl-2xl" />
                <span className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-[var(--sp-purple)] rounded-br-2xl" />

                {/* Sweeping scan line */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-4 top-0 h-1 rounded-full ${
                    scanDetected
                      ? "bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.95)]"
                      : "bg-[var(--sp-purple)] shadow-[0_0_14px_rgba(137,66,254,0.9)]"
                  } animate-[qrSweepFull_1.2s_ease-in-out_infinite]`}
                />
              </div>

              <div className="mt-6 w-64 sm:w-72 px-4 py-3 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 text-center space-y-2">
                <p className="text-xs sm:text-sm font-semibold text-white">
                  {scanDetected
                    ? "QR Captured — Verifying Pass..."
                    : "Align student QR code inside the frame"}
                </p>
                {scanDetected && (
                  <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-400 animate-[qrFill1500_1.5s_ease-out_forwards]" />
                  </div>
                )}
              </div>
            </div>

            {/* Bottom bar */}
            <div className="relative z-10 pb-8 flex justify-center">
              <button
                type="button"
                onClick={stopCamera}
                className="sp-press px-6 py-2.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-semibold hover:bg-white/25 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
