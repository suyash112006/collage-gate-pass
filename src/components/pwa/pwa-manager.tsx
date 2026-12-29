"use client"

import React, { useEffect, useState } from "react"
import { Download, RefreshCw, Share, X } from "lucide-react"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

const INSTALL_DISMISS_KEY = "guardian_pwa_install_dismissed_at"
const DISMISS_TTL_MS = 1000 * 60 * 60 * 24 * 7 // 7 days

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [showInstallBanner, setShowInstallBanner] = useState(false)
  const [showIosHint, setShowIosHint] = useState(false)
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return

    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean((navigator as unknown as { standalone?: boolean }).standalone)

    const dismissedAt = Number(window.localStorage.getItem(INSTALL_DISMISS_KEY) || "0")
    const recentlyDismissed = dismissedAt > 0 && Date.now() - dismissedAt < DISMISS_TTL_MS

    // iOS Safari install guidance (no beforeinstallprompt support)
    const isIos =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    if (isIos && !isStandalone && !recentlyDismissed) {
      setShowIosHint(true)
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      if (isStandalone || recentlyDismissed) return
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setShowInstallBanner(true)
    }

    const handleAppInstalled = () => {
      setDeferredPrompt(null)
      setShowInstallBanner(false)
      setShowIosHint(false)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall)
    window.addEventListener("appinstalled", handleAppInstalled)

    // Service Worker registration + update detection (Mobile & PC)
    let updateInterval: number | null = null
    let refreshing = false

    const handleControllerChange = () => {
      if (refreshing) return
      refreshing = true
      window.location.reload()
    }

    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange)

      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((registration) => {
          // If an updated worker is already waiting
          if (registration.waiting && navigator.serviceWorker.controller) {
            setWaitingWorker(registration.waiting)
          }

          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing
            if (!newWorker) return
            newWorker.addEventListener("statechange", () => {
              if (
                newWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                setWaitingWorker(newWorker)
              }
            })
          })

          // Proactively check for new app deployments every 5 minutes
          const checkForUpdate = () => {
            registration.update().catch(() => {})
          }
          updateInterval = window.setInterval(checkForUpdate, 1000 * 60 * 5)

          const handleVisibility = () => {
            if (document.visibilityState === "visible") {
              checkForUpdate()
            }
          }
          document.addEventListener("visibilitychange", handleVisibility)

          return () => {
            document.removeEventListener("visibilitychange", handleVisibility)
          }
        })
        .catch(() => {})
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall)
      window.removeEventListener("appinstalled", handleAppInstalled)
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange)
      }
      if (updateInterval) window.clearInterval(updateInterval)
    }
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === "accepted") {
      setShowInstallBanner(false)
      setDeferredPrompt(null)
    } else {
      dismissInstall()
    }
  }

  const dismissInstall = () => {
    setShowInstallBanner(false)
    setShowIosHint(false)
    try {
      window.localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now()))
    } catch {
      // ignore storage errors
    }
  }

  const handleUpdateNow = () => {
    if (!waitingWorker) return
    setIsUpdating(true)
    waitingWorker.postMessage({ type: "SKIP_WAITING" })
  }

  // Update popup takes priority over Install banner
  if (waitingWorker) {
    return (
      <div
        role="dialog"
        aria-live="polite"
        aria-label="App update available"
        className="fixed bottom-4 inset-x-3 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[360px] z-[60] rounded-2xl bg-white dark:bg-[#1c1c26] border border-[#8942FE]/30 shadow-[0_18px_48px_rgba(0,0,0,0.2)] p-4 sp-enter"
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#8942FE]/12 text-[#8942FE] shrink-0">
            <RefreshCw className={`w-5 h-5 ${isUpdating ? "animate-spin" : ""}`} strokeWidth={1.9} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-zinc-900 dark:text-white leading-tight">
              Update Available
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1 leading-snug">
              A new version of Guardian is ready. Tap update to get the latest fixes and features.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWaitingWorker(null)}
            aria-label="Dismiss update"
            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-3.5 flex items-center gap-2 justify-end">
          <button
            type="button"
            onClick={() => setWaitingWorker(null)}
            className="h-9 px-4 rounded-full text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            Later
          </button>
          <button
            type="button"
            disabled={isUpdating}
            onClick={handleUpdateNow}
            className="sp-press inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#8942FE] hover:bg-[#7431e8] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isUpdating ? "animate-spin" : ""}`} />
            {isUpdating ? "Updating..." : "Update Now"}
          </button>
        </div>
      </div>
    )
  }

  if (showInstallBanner && deferredPrompt) {
    return (
      <div
        role="region"
        aria-label="Install Guardian app"
        className="fixed bottom-4 inset-x-3 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[360px] z-[60] rounded-2xl bg-white dark:bg-[#1c1c26] border border-zinc-200 dark:border-white/15 shadow-[0_18px_48px_rgba(0,0,0,0.16)] p-4 sp-enter"
      >
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon-192x192.png"
            alt="Guardian"
            className="w-10 h-10 rounded-xl shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-zinc-900 dark:text-white leading-tight">
              Install Guardian App
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1 leading-snug">
              Install on your device for instant gate pass access and push notifications.
            </p>
          </div>
          <button
            type="button"
            onClick={dismissInstall}
            aria-label="Dismiss install prompt"
            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-3.5 flex items-center gap-2 justify-end">
          <button
            type="button"
            onClick={dismissInstall}
            className="h-9 px-4 rounded-full text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={handleInstallClick}
            className="sp-press inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#8942FE] hover:bg-[#7431e8] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Install App
          </button>
        </div>
      </div>
    )
  }

  if (showIosHint) {
    return (
      <div
        role="region"
        aria-label="Install Guardian on iOS"
        className="fixed bottom-4 inset-x-3 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[360px] z-[60] rounded-2xl bg-white dark:bg-[#1c1c26] border border-zinc-200 dark:border-white/15 shadow-[0_18px_48px_rgba(0,0,0,0.16)] p-4 sp-enter"
      >
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon-192x192.png"
            alt="Guardian"
            className="w-10 h-10 rounded-xl shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-zinc-900 dark:text-white leading-tight">
              Install Guardian App
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1 leading-snug inline-flex items-center flex-wrap gap-1">
              Tap <Share className="w-3.5 h-3.5 inline text-[#8942FE]" /> Share →{" "}
              <span className="font-semibold text-zinc-900 dark:text-white">
                Add to Home Screen
              </span>{" "}
              for full app access & notifications.
            </p>
          </div>
          <button
            type="button"
            onClick={dismissInstall}
            aria-label="Dismiss iOS install hint"
            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    )
  }

  return null
}
