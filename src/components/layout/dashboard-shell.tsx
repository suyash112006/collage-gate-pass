"use client"

import React, { useCallback } from "react"
import { useRouter } from "next/navigation"
import { StudentShell } from "./student-shell"
import { PortalShell, type PortalNavItem } from "./portal-shell"
import { logout } from "@/app/actions/auth"
import type { PortalRole } from "@/lib/gate-pass-status"

interface DashboardShellProps {
  children: React.ReactNode
  userRole: PortalRole
  unreadCount: number
  userName?: string
  userEmail?: string
}

const TG_TOP_NAV: PortalNavItem[] = [
  { label: "Dashboard", href: "/tg/dashboard" },
  { label: "Applications", href: "/tg/requests" },
  { label: "Students", href: "/tg/students" },
  { label: "Notifications", href: "/tg/notifications" },
  { label: "Profile", href: "/tg/profile" },
  { label: "Settings", href: "/tg/settings" },
]

const TG_RAIL_NAV: PortalNavItem[] = [
  { label: "Dashboard", href: "/tg/dashboard", icon: "dashboard" },
  { label: "All Applications", href: "/tg/requests", icon: "passes" },
  { label: "Student Records", href: "/tg/students", icon: "students" },
  { label: "Notifications", href: "/tg/notifications", icon: "notifications", badge: true },
  { label: "Profile", href: "/tg/profile", icon: "profile" },
  { label: "Settings", href: "/tg/settings", icon: "settings" },
]

const HOD_TOP_NAV: PortalNavItem[] = [
  { label: "Dashboard", href: "/hod/dashboard" },
  { label: "All Passes", href: "/hod/passes" },
  { label: "Department", href: "/hod/department" },
  { label: "Notifications", href: "/hod/notifications" },
  { label: "Profile", href: "/hod/profile" },
  { label: "Settings", href: "/hod/settings" },
]

const HOD_RAIL_NAV: PortalNavItem[] = [
  { label: "Dashboard", href: "/hod/dashboard", icon: "dashboard" },
  { label: "All Gate Passes", href: "/hod/passes", icon: "passes" },
  { label: "Department Overview", href: "/hod/department", icon: "department" },
  { label: "Notifications", href: "/hod/notifications", icon: "notifications", badge: true },
  { label: "Profile", href: "/hod/profile", icon: "profile" },
  { label: "Settings", href: "/hod/settings", icon: "settings" },
]

const GUARD_TOP_NAV: PortalNavItem[] = [
  { label: "Dashboard", href: "/guard/dashboard" },
  { label: "Scan QR", href: "/guard/scan" },
  { label: "Activity Logs", href: "/guard/history" },
  { label: "Notifications", href: "/guard/notifications" },
  { label: "Profile", href: "/guard/profile" },
  { label: "Settings", href: "/guard/settings" },
]

const GUARD_RAIL_NAV: PortalNavItem[] = [
  { label: "Dashboard", href: "/guard/dashboard", icon: "dashboard" },
  { label: "Scan QR Code", href: "/guard/scan", icon: "scan" },
  { label: "Verification History", href: "/guard/history", icon: "history" },
  { label: "Notifications", href: "/guard/notifications", icon: "notifications", badge: true },
  { label: "Profile", href: "/guard/profile", icon: "profile" },
  { label: "Settings", href: "/guard/settings", icon: "settings" },
]

export function DashboardShell({
  children,
  userRole,
  unreadCount,
  userName = "User",
  userEmail,
}: DashboardShellProps) {
  const router = useRouter()

  const handleLogout = useCallback(async () => {
    await logout()
    const loginPath =
      userRole === "STUDENT"
        ? "/student/login"
        : userRole === "TG"
        ? "/tg/login"
        : userRole === "HOD"
        ? "/hod/login"
        : "/guard/login"
    router.push(loginPath)
  }, [router, userRole])

  if (userRole === "STUDENT") {
    return (
      <StudentShell
        unreadCount={unreadCount}
        userName={userName}
        userEmail={userEmail}
        onLogout={handleLogout}
      >
        {children}
      </StudentShell>
    )
  }

  if (userRole === "TG") {
    return (
      <PortalShell
        role="TG"
        roleBadge="TG"
        unreadCount={unreadCount}
        userName={userName}
        userEmail={userEmail || "Teacher Guardian"}
        homeHref="/tg/dashboard"
        searchHref="/tg/requests"
        profileHref="/tg/profile"
        settingsHref="/tg/settings"
        topNavItems={TG_TOP_NAV}
        railNavItems={TG_RAIL_NAV}
        onLogout={handleLogout}
      >
        {children}
      </PortalShell>
    )
  }

  if (userRole === "HOD") {
    return (
      <PortalShell
        role="HOD"
        roleBadge="HOD"
        unreadCount={unreadCount}
        userName={userName}
        userEmail={userEmail || "Head of Department"}
        homeHref="/hod/dashboard"
        searchHref="/hod/passes"
        profileHref="/hod/profile"
        settingsHref="/hod/settings"
        topNavItems={HOD_TOP_NAV}
        railNavItems={HOD_RAIL_NAV}
        onLogout={handleLogout}
      >
        {children}
      </PortalShell>
    )
  }

  return (
    <PortalShell
      role="GUARD"
      roleBadge="Guard"
      unreadCount={unreadCount}
      userName={userName}
      userEmail={userEmail || "Gate Security"}
      homeHref="/guard/dashboard"
      searchHref="/guard/history"
      profileHref="/guard/profile"
      settingsHref="/guard/settings"
      topNavItems={GUARD_TOP_NAV}
      railNavItems={GUARD_RAIL_NAV}
      onLogout={handleLogout}
    >
      {children}
    </PortalShell>
  )
}
