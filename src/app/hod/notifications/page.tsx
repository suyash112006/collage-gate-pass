import React from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { NotificationList, type AppNotification } from "@/components/notifications/notification-list"
import { getNotifications } from "@/app/actions/notifications"

export default async function HodNotificationsPage() {
  const { data, success } = await getNotifications()
  const notifications = success && data ? data : []

  return (
    <DashboardLayout userRole="HOD">
      <div className="space-y-4 w-full">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Notifications
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-1">
            Department gate pass updates and approval alerts.
          </p>
        </div>
        <NotificationList
          initialNotifications={notifications as unknown as AppNotification[]}
          role="hod"
        />
      </div>
    </DashboardLayout>
  )
}
