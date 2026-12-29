'use client'

import React, { useState, useTransition } from 'react'
import { markNotificationAsRead, markAllNotificationsAsRead } from '@/app/actions/notifications'
import { useRouter } from 'next/navigation'
import {
  CheckCheck,
  Bell,
  Clock,
  AlertCircle,
  FileText,
  ChevronRight,
  CheckCircle2,
  XCircle,
} from 'lucide-react'

export type AppNotification = {
  id: string
  gate_pass_id: string
  type: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}

function formatRelativeTime(dateString: string) {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return 'Just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  return `${Math.floor(diffInSeconds / 86400)}d ago`
}

export function NotificationList({
  initialNotifications,
  role,
}: {
  initialNotifications: AppNotification[]
  role: 'student' | 'tg' | 'hod' | 'guard'
}) {
  const [notifications, setNotifications] = useState<AppNotification[]>(initialNotifications)
  const [activeTab, setActiveTab] = useState<'all' | 'unread' | 'requests' | 'system'>('all')
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const unreadCount = notifications.filter((n) => !n.is_read).length
  const requestsCount = notifications.filter(
    (n) => n.type === 'new_request' || n.type === 'approved' || n.type === 'declined'
  ).length
  const systemCount = notifications.filter((n) => n.type === 'system').length

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'unread') return !n.is_read
    if (activeTab === 'requests')
      return n.type === 'new_request' || n.type === 'approved' || n.type === 'declined'
    if (activeTab === 'system') return n.type === 'system'
    return true
  })

  const handleMarkAsRead = (n: AppNotification) => {
    setNotifications((prev) =>
      prev.map((notif) => (notif.id === n.id ? { ...notif, is_read: true } : notif))
    )

    startTransition(async () => {
      await markNotificationAsRead(n.id)
      router.refresh()

      const accountTypes = [
        'account_blocked',
        'account_unblocked',
        'account_approved',
        'account_declined',
        'account_under_review',
      ]

      if (role === 'student') {
        if (accountTypes.includes(n.type) || !n.gate_pass_id) {
          router.push(`/student/notifications/${n.id}`)
        } else {
          router.push(`/student/passes/${n.gate_pass_id}`)
        }
      } else if (role === 'hod') {
        if (n.gate_pass_id) {
          router.push(`/hod/requests/${n.gate_pass_id}`)
        } else {
          router.push('/hod/passes')
        }
      } else if (role === 'guard') {
        router.push('/guard/history')
      } else {
        if (n.type === 'new_student_request' || !n.gate_pass_id) {
          router.push('/tg/students')
        } else {
          router.push(`/tg/requests/${n.gate_pass_id}`)
        }
      }
    })
  }

  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))

    startTransition(async () => {
      await markAllNotificationsAsRead()
      router.refresh()
    })
  }

  const getNotificationBadge = (type: string) => {
    switch (type) {
      case 'approved':
      case 'account_approved':
        return (
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--sp-purple-soft,rgba(137,66,254,0.1))] text-[var(--sp-purple,var(--color-portal))] shrink-0">
            <CheckCircle2 className="w-[18px] h-[18px]" strokeWidth={1.85} />
          </span>
        )
      case 'declined':
      case 'account_declined':
        return (
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 shrink-0">
            <XCircle className="w-[18px] h-[18px]" strokeWidth={1.85} />
          </span>
        )
      case 'new_request':
      case 'new_student_request':
        return (
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--color-background)] text-[var(--color-text)] shrink-0">
            <FileText className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
            <AlertCircle className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </span>
        )
    }
  }

  const tabs = [
    { id: 'all' as const, label: 'All', count: notifications.length },
    { id: 'unread' as const, label: 'Unread', count: unreadCount },
    { id: 'requests' as const, label: 'Requests', count: requestsCount },
    { id: 'system' as const, label: 'System', count: systemCount },
  ]

  return (
    <section className="sp-card p-5 space-y-5 sp-enter sp-delay-1">
      {/* Toolbar: Pill Tabs + Mark all read */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--sp-gray,var(--color-background))] dark:bg-white/5 overflow-x-auto max-w-full">
          {tabs.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`sp-press inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'sp-nav-active bg-[var(--color-text)] text-white'
                    : 'text-[var(--color-secondary)] hover:text-[var(--color-text)]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    active ? 'text-white/80 dark:text-black/75' : 'text-[var(--color-muted)]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={isPending}
            className="sp-press inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[var(--color-surface)] border border-[var(--sp-hairline-strong,var(--color-border))] text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-background)] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <CheckCheck className="h-3.5 w-3.5 text-[var(--color-portal)]" strokeWidth={1.9} />
            Mark all read
          </button>
        )}
      </div>

      {filteredNotifications.length === 0 ? (
        <div className="sp-tile py-14 px-6 text-center rounded-2xl bg-[var(--color-background)]">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-secondary)] mb-3">
            <Bell className="h-5 w-5" strokeWidth={1.6} />
          </span>
          <h3 className="text-sm font-semibold text-[var(--color-text)]">No notifications found</h3>
          <p className="text-xs text-[var(--color-secondary)] mt-1">
            There are no notifications in this category yet.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {filteredNotifications.map((n) => (
            <li
              key={n.id}
              onClick={() => handleMarkAsRead(n)}
              className={`sp-table-row group flex items-center gap-4 p-4 rounded-2xl border transition-colors cursor-pointer ${
                !n.is_read
                  ? 'bg-[var(--sp-purple-soft,rgba(137,66,254,0.08))] border-[var(--sp-purple,var(--color-portal))]/20 hover:border-[var(--sp-purple,var(--color-portal))]/40'
                  : 'bg-[var(--sp-gray,var(--color-background))]/55 dark:bg-white/[0.03] border-transparent hover:border-[var(--sp-purple,var(--color-portal))]/20'
              }`}
            >
              {getNotificationBadge(n.type)}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p
                    className={`text-sm truncate ${
                      !n.is_read
                        ? 'font-semibold text-[var(--color-text)]'
                        : 'font-medium text-[var(--color-text)]/85'
                    }`}
                  >
                    {n.title}
                  </p>
                  {!n.is_read && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--sp-purple,var(--color-portal))] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[var(--color-secondary)] mt-0.5 line-clamp-2">
                  {n.message}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-[var(--color-secondary)]">
                  <Clock className="w-3 h-3" strokeWidth={1.75} />
                  {formatRelativeTime(n.created_at)}
                </span>
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[var(--color-muted)] group-hover:text-[var(--sp-purple,var(--color-portal))] group-hover:bg-[var(--color-surface)] group-hover:translate-x-0.5 transition-[transform,color,background-color] duration-150">
                  <ChevronRight className="w-4 h-4" strokeWidth={1.85} />
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
