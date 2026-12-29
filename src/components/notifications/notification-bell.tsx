"use client"

import React, { useState, useEffect, useRef } from "react"
import {
  AlertCircle,
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  FileText,
  XCircle,
} from "lucide-react"
import Link from "next/link"
import { getNotifications, getUnreadNotificationCount, markNotificationAsRead, markAllNotificationsAsRead } from "@/app/actions/notifications"
import { usePathname, useRouter } from "next/navigation"
import { useBackToClose } from "@/lib/use-back-to-close"

type Notification = {
  id: string
  type: string
  title: string
  message: string
  gate_pass_id?: string | null
  is_read: boolean
  created_at: string
}

export function NotificationBell({ initialUnreadCount = 0 }: { initialUnreadCount?: number }) {
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const navSkipBackRef = useRef(false)
  useBackToClose(isOpen, () => setIsOpen(false), navSkipBackRef)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    // Gentle fallback poll (realtime sync already refreshes student notifications)
    const interval = setInterval(async () => {
      const res = await getUnreadNotificationCount()
      if (res.success) {
        setUnreadCount(res.count)
      }
    }, 120000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const toggleDropdown = async () => {
    const nextIsOpen = !isOpen
    setIsOpen(nextIsOpen)
    
    if (nextIsOpen) {
      setIsLoading(true)
      const res = await getNotifications()
      if (res.success && res.data) {
        setNotifications(res.data)
      }
      setIsLoading(false)
    }
  }

  const handleMarkAsRead = async (id: string) => {
    await markNotificationAsRead(id)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const handleMarkAllAsRead = async () => {
    await markAllNotificationsAsRead()
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    setUnreadCount(0)
  }

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.is_read) {
      handleMarkAsRead(notification.id)
    }
    navSkipBackRef.current = true
    setIsOpen(false)

    // Route directly to the specific gate pass when gate_pass_id is present
    if (notification.gate_pass_id) {
      if (pathname?.startsWith('/tg')) {
        router.push(`/tg/requests/${notification.gate_pass_id}`)
        return
      }
      if (pathname?.startsWith('/hod')) {
        router.push(`/hod/requests/${notification.gate_pass_id}`)
        return
      }
      if (pathname?.startsWith('/guard')) {
        router.push('/guard/history')
        return
      }
      router.push(`/student/passes/${notification.gate_pass_id}`)
      return
    }

    // Fallback route based on type when no gate_pass_id
    if (['new_student_request'].includes(notification.type)) {
      router.push('/tg/students')
    } else if (['account_under_review', 'account_approved', 'account_declined', 'account_blocked', 'account_unblocked'].includes(notification.type)) {
      router.push('/student/dashboard')
    } else if (['new_request'].includes(notification.type)) {
      router.push('/tg/requests')
    } else if (['approved', 'declined', 'hod_approved', 'hod_rejected', 'tg_approved', 'tg_rejected'].includes(notification.type)) {
      router.push('/student/passes')
    }
  }

  function formatRelativeTime(dateString: string) {
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
    const daysDifference = Math.round((new Date(dateString).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    if (daysDifference === 0) {
      const minutesDifference = Math.round((new Date(dateString).getTime() - new Date().getTime()) / (1000 * 60))
      if (minutesDifference > -60) {
        return rtf.format(minutesDifference, 'minute')
      }
      return rtf.format(Math.round(minutesDifference / 60), 'hour')
    }
    return rtf.format(daysDifference, 'day')
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={toggleDropdown}
        aria-label="Notifications"
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-full text-[var(--color-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-background)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-portal)] cursor-pointer"
      >
        <Bell className="w-[18px] h-[18px]" strokeWidth={1.6} />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 inline-flex items-center justify-center min-w-[16px] h-4 px-1 text-[10px] font-semibold leading-none text-white bg-[var(--color-portal)] rounded-full ring-2 ring-[var(--color-surface)] tabular-nums">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="sp-enter absolute right-0 mt-2.5 w-[340px] max-w-[90vw] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-[0_18px_44px_rgba(0,0,0,0.14)] z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--color-border)]">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--color-text)]">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[var(--sp-purple-soft,rgba(137,66,254,0.12))] text-[var(--color-portal)] text-[11px] font-semibold tabular-nums">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="text-xs font-medium text-[var(--color-portal)] hover:opacity-80 flex items-center gap-1 cursor-pointer transition-opacity"
              >
                <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.9} />
                Mark read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto p-2 space-y-1">
            {isLoading ? (
              <div className="flex justify-center py-8 text-xs text-[var(--color-secondary)]">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--color-background)] text-[var(--color-secondary)] mb-2">
                  <Bell className="w-5 h-5" strokeWidth={1.6} />
                </span>
                <p className="text-sm font-medium text-[var(--color-text)]">All caught up</p>
                <p className="text-xs text-[var(--color-secondary)] mt-0.5">No notifications yet.</p>
              </div>
            ) : (
              notifications.slice(0, 6).map((notif) => {
                const isApprovedNotif =
                  notif.type === "approved" ||
                  notif.type === "account_approved" ||
                  notif.type === "hod_approved" ||
                  notif.type === "tg_approved"
                const isRejectedNotif =
                  notif.type === "declined" ||
                  notif.type === "account_declined" ||
                  notif.type === "hod_rejected" ||
                  notif.type === "tg_rejected"
                const iconEl = isApprovedNotif ? (
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--sp-purple-soft,rgba(137,66,254,0.12))] text-[var(--color-portal)] shrink-0">
                      <CheckCircle2 className="w-4 h-4" strokeWidth={1.85} />
                    </span>
                  ) : isRejectedNotif ? (
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 shrink-0">
                      <XCircle className="w-4 h-4" strokeWidth={1.85} />
                    </span>
                  ) : notif.type === "new_request" || notif.type === "new_student_request" ? (
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--color-background)] text-[var(--color-text)] shrink-0">
                      <FileText className="w-4 h-4" strokeWidth={1.75} />
                    </span>
                  ) : (
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                      <AlertCircle className="w-4 h-4" strokeWidth={1.75} />
                    </span>
                  )

                return (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleNotificationClick(notif)}
                    className={`sp-table-row w-full text-left flex items-start gap-3 p-3 rounded-xl transition-colors cursor-pointer group ${
                      !notif.is_read
                        ? "bg-[var(--sp-purple-soft,rgba(137,66,254,0.08))]"
                        : ""
                    }`}
                  >
                    {iconEl}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-xs truncate ${
                            !notif.is_read
                              ? "font-semibold text-[var(--color-text)]"
                              : "font-medium text-[var(--color-text)]/85"
                          }`}
                        >
                          {notif.title}
                        </p>
                        <span className="text-[10px] font-mono text-[var(--color-secondary)] whitespace-nowrap tabular-nums">
                          {formatRelativeTime(notif.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--color-secondary)] line-clamp-2 mt-0.5 leading-snug">
                        {notif.message}
                      </p>
                    </div>
                    {!notif.is_read && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-portal)] shrink-0 mt-1.5" />
                    )}
                  </button>
                )
              })
            )}
          </div>

          <div className="p-2 border-t border-[var(--color-border)] bg-[var(--color-background)]/40">
            <Link
              href={
                pathname?.startsWith('/tg')
                  ? '/tg/notifications'
                  : pathname?.startsWith('/hod')
                  ? '/hod/notifications'
                  : pathname?.startsWith('/guard')
                  ? '/guard/notifications'
                  : '/student/notifications'
              }
              onClick={() => {
                navSkipBackRef.current = true
                setIsOpen(false)
              }}
              className="flex items-center justify-center gap-1 h-8 rounded-xl text-xs font-medium text-[var(--color-text)] hover:text-[var(--color-portal)] hover:bg-[var(--color-surface)] transition-colors"
            >
              <span>View all notifications</span>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.85} />
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
