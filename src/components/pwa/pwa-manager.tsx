"use client"

import React, { useEffect, useState } from "react"
import { Bell, Download, RefreshCw, Share, X } from "lucide-react"
import { checkPushSubscription, savePushSubscription } from "@/app/actions/push"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

const INSTALL_DISMISS_KEY = "guardian_pwa_install_dismissed_at"
const DISMISS_TTL_MS = 1000 * 60 * 60 * 24 * 7 // 7 days

const base64ToUint8Array = (base64: string) => {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4)
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/")
  const rawData = window.atob(b64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [showInstallBanner, setShowInstallBanner] = useState(false)
  const [showIosHint, setShowIosHint] = useState(false)
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)

  // Notification check & popup state (checked on every refresh/reopen)
  const [showNotifPrompt, setShowNotifPrompt] = useState(false)
  const [notifDenied, setNotifDenied] = useState(false)
  const [notifMessage, setNotifMessage] = useState<string | null>(null)
  const [isEnablingNotif, setIsEnablingNotif] = useState(false)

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

    // Check notification status on mount & whenever app is reopened/focused
    const checkNotificationStatus = async (registration?: ServiceWorkerRegistration) => {
      if (!window.isSecureContext || !("Notification" in window)) return

      const perm = Notification.permission
      if (perm === "default") {
        setNotifDenied(false)
        setShowNotifPrompt(true)
        return
      }

      if (perm === "denied") {
        setNotifDenied(true)
        setShowNotifPrompt(true)
        return
      }

      // Permission is granted — verify push subscription is still active
      if (perm === "granted" && registration?.pushManager) {
        try {
          const sub = await registration.pushManager.getSubscription()
          if (!sub) {
            setNotifDenied(false)
            setShowNotifPrompt(true)
            return
          }
          const { subscribed } = await checkPushSubscription(sub.endpoint)
          if (!subscribed) {
            setNotifDenied(false)
            setShowNotifPrompt(true)
          } else {
            setShowNotifPrompt(false)
          }
        } catch {
          // Ignore transient offline errors
        }
      }
    }

    // Service Worker registration + update check + notification check
    let updateInterval: number | null = null
    let refreshing = false
    let cleanupVisibility: (() => void) | null = null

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
          // Immediately check for updates AND notification status on refresh/open
          registration.update().catch(() => {})
          checkNotificationStatus(registration)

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

          // Proactively re-check every 5 minutes
          const checkForUpdate = () => {
            registration.update().catch(() => {})
          }
          updateInterval = window.setInterval(checkForUpdate, 1000 * 60 * 5)

          const handleVisibility = () => {
            if (document.visibilityState === "visible") {
              checkForUpdate()
              checkNotificationStatus(registration)
            }
          }
          const handleFocus = () => {
            checkForUpdate()
            checkNotificationStatus(registration)
          }
          const handlePageShow = () => {
            checkForUpdate()
            checkNotificationStatus(registration)
          }
          document.addEventListener("visibilitychange", handleVisibility)
          window.addEventListener("focus", handleFocus)
          window.addEventListener("pageshow", handlePageShow)
          cleanupVisibility = () => {
            document.removeEventListener("visibilitychange", handleVisibility)
            window.removeEventListener("focus", handleFocus)
            window.removeEventListener("pageshow", handlePageShow)
          }
        })
        .catch(() => {
          checkNotificationStatus()
        })
    } else {
      checkNotificationStatus()
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall)
      window.removeEventListener("appinstalled", handleAppInstalled)
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange)
      }
      if (updateInterval) window.clearInterval(updateInterval)
      if (cleanupVisibility) cleanupVisibility()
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

  const handleEnableNotifications = async () => {
    setNotifMessage(null)
    if (!("Notification" in window)) {
      setNotifMessage("Notifications are not supported in this browser.")
      return
    }
    if (Notification.permission === "denied") {
      setNotifDenied(true)
      setNotifMessage("Blocked in browser settings. Enable Notifications in Site Settings and reload.")
      return
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
    if (!vapidKey) {
      setNotifMessage("Push key is not configured.")
      return
    }

    setIsEnablingNotif(true)
    try {
      const permission = await Notification.requestPermission()
      if (permission === "granted") {
        const registration = await navigator.serviceWorker.ready
        const existing = await registration.pushManager.getSubscription()
        const subscription =
          existing ||
          (await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: base64ToUint8Array(vapidKey),
          }))

        const result = await savePushSubscription(JSON.parse(JSON.stringify(subscription)))
        if (result.success) {
          setShowNotifPrompt(false)
          setNotifMessage(null)
        } else {
          // Still hide if user isn't logged in yet on login/public pages
          if (result.error === "Unauthorized") {
            setShowNotifPrompt(false)
          } else {
            setNotifMessage(result.error || "Could not save notification subscription.")
          }
        }
      } else if (permission === "denied") {
        setNotifDenied(true)
        setNotifMessage("Permission denied. Allow notifications in browser site settings.")
      } else {
        setNotifMessage("Tap Enable to receive instant gate pass alerts.")
      }
    } catch {
      setNotifMessage("Unable to enable push notifications on this device.")
    }
    setIsEnablingNotif(false)
  }

  // Priority 1: Update Available popup window
  if (waitingWorker) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]">
        <div
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          aria-label="App update available"
          className="w-full max-w-[380px] rounded-2xl bg-white dark:bg-[#1c1c26] border border-[#8942FE]/30 shadow-[0_24px_64px_rgba(0,0,0,0.3)] p-5 sp-enter"
        >
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#8942FE]/12 text-[#8942FE] shrink-0">
              <RefreshCw className={`w-5 h-5 ${isUpdating ? "animate-spin" : ""}`} strokeWidth={2} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-semibold text-zinc-900 dark:text-white leading-tight">
                Update Available
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1.5 leading-relaxed">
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
          <div className="mt-4 flex items-center gap-2 justify-end">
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
      </div>
    )
  }

  // Priority 2: Enable Notifications popup window (re-checked on refresh & reopen)
  if (showNotifPrompt) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]">
        <div
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          aria-label="Enable notifications"
          className="w-full max-w-[380px] rounded-2xl bg-white dark:bg-[#1c1c26] border border-[#8942FE]/30 shadow-[0_24px_64px_rgba(0,0,0,0.3)] p-5 sp-enter"
        >
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#8942FE]/12 text-[#8942FE] shrink-0">
              <Bell className="w-5 h-5" strokeWidth={2} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-semibold text-zinc-900 dark:text-white leading-tight">
                {notifDenied ? "Notifications Blocked" : "Enable Notifications"}
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1.5 leading-relaxed">
                {notifDenied
                  ? "Notifications are disabled for this app. Allow them in your browser or device settings to receive gate pass alerts."
                  : "Allow notifications to get instant gate pass approvals, rejections, and QR alerts on this device."}
              </p>
              {notifMessage && (
                <p className="text-[11px] font-medium text-[#8942FE] dark:text-[#c0a5ff] mt-2 leading-snug">
                  {notifMessage}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowNotifPrompt(false)}
              aria-label="Dismiss notification prompt"
              className="inline-flex items-center justify-center w-7 h-7 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-4 flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowNotifPrompt(false)}
              className="h-9 px-4 rounded-full text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              Not now
            </button>
            {!notifDenied && (
              <button
                type="button"
                disabled={isEnablingNotif}
                onClick={handleEnableNotifications}
                className="sp-press inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#8942FE] hover:bg-[#7431e8] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Bell className="w-3.5 h-3.5" />
                {isEnablingNotif ? "Enabling..." : "Allow Notifications"}
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Priority 3: Install App popup window (Chrome/Edge Android & PC)
  if (showInstallBanner && deferredPrompt) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install Guardian app"
          className="w-full max-w-[380px] rounded-2xl bg-white dark:bg-[#1c1c26] border border-[#8942FE]/30 shadow-[0_24px_64px_rgba(0,0,0,0.3)] p-5 sp-enter"
        >
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon-192x192.png"
              alt="Guardian"
              className="w-11 h-11 rounded-xl shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-semibold text-zinc-900 dark:text-white leading-tight">
                Install Guardian App
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1.5 leading-relaxed">
                Install Guardian on your device for instant gate pass access, faster loading, and push notifications.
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
          <div className="mt-4 flex items-center gap-2 justify-end">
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
      </div>
    )
  }

  // Priority 4: iOS Safari Add to Home Screen popup window
  if (showIosHint) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install Guardian on iOS"
          className="w-full max-w-[380px] rounded-2xl bg-white dark:bg-[#1c1c26] border border-[#8942FE]/30 shadow-[0_24px_64px_rgba(0,0,0,0.3)] p-5 sp-enter"
        >
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon-192x192.png"
              alt="Guardian"
              className="w-11 h-11 rounded-xl shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-semibold text-zinc-900 dark:text-white leading-tight">
                Install Guardian App
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1.5 leading-relaxed inline-flex items-center flex-wrap gap-1">
                Tap <Share className="w-3.5 h-3.5 inline text-[#8942FE]" /> Share →{" "}
                <span className="font-semibold text-zinc-900 dark:text-white">
                  Add to Home Screen
                </span>{" "}
                for full app access &amp; notifications.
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
          <div className="mt-4 flex items-center justify-end">
            <button
              type="button"
              onClick={dismissInstall}
              className="h-9 px-4 rounded-full bg-[#8942FE] hover:bg-[#7431e8] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}
