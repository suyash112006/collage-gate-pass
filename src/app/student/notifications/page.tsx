import React from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { NotificationList, AppNotification } from "@/components/notifications/notification-list"
import { getNotifications } from "@/app/actions/notifications"

export default async function StudentNotificationsPage() {
  const { data, success } = await getNotifications()
  const notifications = success && data ? data : []

  return (
    <DashboardLayout userRole="STUDENT">
      <div className="space-y-4 w-full">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Notifications
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            Stay updated on your gate pass approvals and account notices
          </p>
        </div>
        <NotificationList
          initialNotifications={notifications as unknown as AppNotification[]}
          role="student"
        />
      </div>
    </DashboardLayout>
  )
}
