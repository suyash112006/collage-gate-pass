"use client"

import React from "react"
import { PortalShell, type PortalNavItem } from "./portal-shell"
import { StudentRealtimeSync } from "@/components/realtime/student-realtime-sync"

interface StudentShellProps {
  children: React.ReactNode
  unreadCount: number
  userName: string
  userEmail?: string
  onLogout: () => void
}

const topNavItems: PortalNavItem[] = [
  { label: "Overview", href: "/student/dashboard" },
  { label: "Create pass", href: "/student/create-pass" },
  { label: "My passes", href: "/student/passes" },
  { label: "Notifications", href: "/student/notifications" },
  { label: "Profile", href: "/student/profile" },
  { label: "Settings", href: "/student/settings" },
]

const railNavItems: PortalNavItem[] = [
  { label: "Overview", href: "/student/dashboard", icon: "dashboard" },
  { label: "Create pass", href: "/student/create-pass", icon: "create" },
  { label: "My passes", href: "/student/passes", icon: "passes" },
  { label: "Notifications", href: "/student/notifications", icon: "notifications", badge: true },
  { label: "Profile", href: "/student/profile", icon: "profile" },
  { label: "Settings", href: "/student/settings", icon: "settings" },
]

export function StudentShell({
  children,
  unreadCount,
  userName,
  userEmail = "Student account",
  onLogout,
}: StudentShellProps) {
  return (
    <PortalShell
      role="STUDENT"
      roleBadge="STU"
      unreadCount={unreadCount}
      userName={userName}
      userEmail={userEmail}
      homeHref="/student/dashboard"
      searchHref="/student/passes"
      profileHref="/student/profile"
      settingsHref="/student/settings"
      topNavItems={topNavItems}
      railNavItems={railNavItems}
      onLogout={onLogout}
      realtimeSync={<StudentRealtimeSync />}
    >
      {children}
    </PortalShell>
  )
}
