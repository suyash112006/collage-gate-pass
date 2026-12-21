import React from 'react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { NotificationList, AppNotification } from '@/components/notifications/notification-list'
import { getNotifications } from '@/app/actions/notifications'

export default async function TgNotificationsPage() {
  const { data, success } = await getNotifications()
  const notifications = success && data ? data : []

  return (
    <DashboardLayout userRole="TG">
      <div className="space-y-4 w-full">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Notifications
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            Updates on your assigned student requests.
          </p>
        </div>
        <NotificationList initialNotifications={notifications as unknown as AppNotification[]} role="tg" />
      </div>
    </DashboardLayout>
  )
}
