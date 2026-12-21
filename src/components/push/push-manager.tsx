'use client'

import React, { useState, useEffect } from 'react'
import { savePushSubscription, deletePushSubscription, checkPushSubscription } from '@/app/actions/push'
import { Bell, BellOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

const base64ToUint8Array = (base64: string) => {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/')

  const rawData = window.atob(b64)
  const outputArray = new Uint8Array(rawData.length)

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function PushManager() {
  const [isSupported, setIsSupported] = useState(false)
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [hint, setHint] = useState<string | null>(null)

  useEffect(() => {
    async function init() {
      if (typeof window === 'undefined') return

      if (!window.isSecureContext) {
        setHint('Push notifications require an HTTPS connection.')
        setIsLoading(false)
        return
      }

      const isIos =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      const isStandalone =
        window.matchMedia?.('(display-mode: standalone)').matches ||
        Boolean((navigator as unknown as { standalone?: boolean }).standalone)

      if (
        !('serviceWorker' in navigator) ||
        !('PushManager' in window) ||
        !('Notification' in window)
      ) {
        if (isIos && !isStandalone) {
          setHint('On iOS, tap Share → Add to Home Screen, then open the app to enable notifications.')
        }
        setIsLoading(false)
        return
      }

      setIsSupported(true)

      if (Notification.permission === 'denied') {
        setHint('Notifications are blocked. Allow them in your browser site settings.')
      }

      try {
        const registration = await navigator.serviceWorker.register('/sw.js')
        const subscription = await registration.pushManager.getSubscription()

        if (subscription) {
          const { subscribed } = await checkPushSubscription(subscription.endpoint)
          setIsSubscribed(subscribed || false)
        } else {
          setIsSubscribed(false)
        }
      } catch (error) {
        console.error('Service Worker registration failed:', error)
        setIsSupported(false)
      }
      setIsLoading(false)
    }

    init()
  }, [])

  const subscribeButtonOnClick = async () => {
    setHint(null)
    if (!('Notification' in window)) {
      setHint('Notifications are not supported in this browser.')
      return
    }

    if (Notification.permission === 'denied') {
      setHint('Notifications are blocked. Enable them in your browser site settings and try again.')
      return
    }

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
    if (!vapidKey) {
      setHint('Push notifications are not configured (missing VAPID key).')
      return
    }

    setIsLoading(true)
    try {
      // Request permission directly inside user click gesture for mobile browsers
      const permission = await Notification.requestPermission()
      if (permission === 'granted') {
        const registration = await navigator.serviceWorker.ready
        const applicationServerKey = base64ToUint8Array(vapidKey)
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        })

        const result = await savePushSubscription(JSON.parse(JSON.stringify(subscription)))
        if (result.success) {
          setIsSubscribed(true)
          setHint(null)
        } else {
          setHint(result.error || 'Could not save push subscription.')
        }
      } else if (permission === 'denied') {
        setHint('Permission denied. Allow notifications in your browser site settings.')
      } else {
        setHint('Notification permission was dismissed. Tap Enable Push to try again.')
      }
    } catch (error) {
      console.error('Failed to subscribe:', error)
      setHint('Could not enable push notifications on this device.')
    }
    setIsLoading(false)
  }

  const unsubscribeButtonOnClick = async () => {
    setHint(null)
    setIsLoading(true)
    try {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription()
      if (subscription) {
        await deletePushSubscription(subscription.endpoint)
        await subscription.unsubscribe()
        setIsSubscribed(false)
      }
    } catch (error) {
      console.error('Failed to unsubscribe:', error)
      setHint('Could not disable push notifications.')
    }
    setIsLoading(false)
  }

  if (!isSupported && !hint) {
    return null
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      {isSupported && (
        <div className="flex items-center">
          {isLoading ? (
            <Button variant="outline" size="sm" disabled className="w-full sm:w-auto">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading...
            </Button>
          ) : isSubscribed ? (
            <Button
              variant="outline"
              size="sm"
              onClick={unsubscribeButtonOnClick}
              className="w-full sm:w-auto text-gray-600 hover:text-red-600"
            >
              <BellOff className="mr-2 h-4 w-4" />
              Disable Push
            </Button>
          ) : (
            <button
              type="button"
              onClick={subscribeButtonOnClick}
              className="sp-press w-full sm:w-auto inline-flex items-center justify-center gap-2 h-9 px-4 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              Enable Push
            </button>
          )}
        </div>
      )}
      {hint && (
        <p className="text-[11px] text-[var(--sp-ink-secondary)] leading-snug max-w-xs">
          {hint}
        </p>
      )}
    </div>
  )
}
