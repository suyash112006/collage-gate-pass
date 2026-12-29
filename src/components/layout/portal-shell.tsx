"use client"

import React, { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  FilePlus,
  FileText,
  Bell,
  User,
  Settings,
  LogOut,
  Search,
  Sun,
  Moon,
  ChevronDown,
  Menu,
  X,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  Building2,
  BarChart3,
  QrCode,
  LogIn,
  History,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react"
import { GuardianLogo } from "@/components/ui/guardian-logo"
import { Avatar } from "@/components/ui/avatar"
import { NotificationBell } from "@/components/notifications/notification-bell"
import { PushManager } from "@/components/push/push-manager"
import { useTheme, useIsMounted } from "@/components/theme/theme-provider"
import type { PortalRole } from "@/lib/gate-pass-status"
import { useBackToClose } from "@/lib/use-back-to-close"

export type PortalIconName =
  | "dashboard"
  | "create"
  | "passes"
  | "pending"
  | "approved"
  | "rejected"
  | "students"
  | "department"
  | "analytics"
  | "scan"
  | "entry"
  | "exit"
  | "history"
  | "notifications"
  | "profile"
  | "settings"
  | "shield"

const ICON_MAP: Record<PortalIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  create: FilePlus,
  passes: FileText,
  pending: Clock,
  approved: CheckCircle2,
  rejected: XCircle,
  students: Users,
  department: Building2,
  analytics: BarChart3,
  scan: QrCode,
  entry: LogIn,
  exit: LogOut,
  history: History,
  notifications: Bell,
  profile: User,
  settings: Settings,
  shield: ShieldCheck,
}

export interface PortalNavItem {
  label: string
  href: string
  icon?: PortalIconName
  badge?: boolean
}

export interface PortalShellProps {
  children: React.ReactNode
  role: PortalRole
  unreadCount: number
  userName: string
  userEmail?: string
  homeHref: string
  searchHref: string
  profileHref: string
  settingsHref: string
  topNavItems: PortalNavItem[]
  railNavItems: PortalNavItem[]
  onLogout: () => void
  realtimeSync?: React.ReactNode
  roleBadge?: string
}

// Per-role module memory so the floating liquid pill glides smoothly across Next.js page remounts
const pillMemory: Record<
  string,
  { top: { left: number; width: number } | null; rail: { top: number } | null }
> = {}

function getRoleMemory(role: string) {
  if (!pillMemory[role]) {
    pillMemory[role] = { top: null, rail: null }
  }
  return pillMemory[role]
}

export function PortalShell({
  children,
  role,
  unreadCount,
  userName,
  userEmail = "Account",
  homeHref,
  searchHref,
  profileHref,
  settingsHref,
  topNavItems,
  railNavItems,
  onLogout,
  realtimeSync,
  roleBadge,
}: PortalShellProps) {
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()
  const mounted = useIsMounted()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const navSkipBackRef = useRef(false)
  useBackToClose(drawerOpen, () => setDrawerOpen(false), navSkipBackRef)
  useBackToClose(dropdownOpen, () => setDropdownOpen(false), navSkipBackRef)

  useEffect(() => {
    setDrawerOpen(false)
    setDropdownOpen(false)
  }, [pathname])
  const dropdownRef = useRef<HTMLDivElement>(null)
  const topNavRef = useRef<HTMLElement>(null)
  const topItemRefs = useRef<(HTMLAnchorElement | null)[]>([])

  const mem = getRoleMemory(role)

  const [topPill, setTopPill] = useState<{
    left: number
    width: number
    ready: boolean
    animate: boolean
  }>(() =>
    mem.top
      ? { left: mem.top.left, width: mem.top.width, ready: true, animate: true }
      : { left: 0, width: 0, ready: false, animate: false }
  )

  const railNavRef = useRef<HTMLElement>(null)
  const railItemRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const [railPill, setRailPill] = useState<{
    top: number
    ready: boolean
    animate: boolean
  }>(() =>
    mem.rail
      ? { top: mem.rail.top, ready: true, animate: true }
      : { top: 0, ready: false, animate: false }
  )

  const isNavActive = (href: string) =>
    pathname === href || (href !== homeHref && pathname.startsWith(href))

  const foundTopIndex = topNavItems.findIndex((item) => isNavActive(item.href))
  const foundRailIndex = railNavItems.findIndex((item) => isNavActive(item.href))
  const activeTopIndex = foundTopIndex >= 0 ? foundTopIndex : 0
  const activeRailIndex = foundRailIndex >= 0 ? foundRailIndex : 0
  const hasTopMatch = foundTopIndex >= 0
  const hasRailMatch = foundRailIndex >= 0

  useEffect(() => {
    const roleMem = getRoleMemory(role)
    const raf = requestAnimationFrame(() => {
      const topEl = topItemRefs.current[activeTopIndex]
      if (topEl) {
        const nextTop = { left: topEl.offsetLeft, width: topEl.offsetWidth }
        const hadPrev = roleMem.top !== null
        roleMem.top = nextTop
        setTopPill({ ...nextTop, ready: true, animate: hadPrev })
      }
      const railEl = railItemRefs.current[activeRailIndex]
      if (railEl) {
        const nextRail = { top: railEl.offsetTop }
        const hadPrev = roleMem.rail !== null
        roleMem.rail = nextRail
        setRailPill({ ...nextRail, ready: true, animate: hadPrev })
      }
    })

    const handleResize = () => {
      const rMem = getRoleMemory(role)
      const topEl = topItemRefs.current[activeTopIndex]
      if (topEl) {
        const nextTop = { left: topEl.offsetLeft, width: topEl.offsetWidth }
        rMem.top = nextTop
        setTopPill({ ...nextTop, ready: true, animate: false })
      }
      const railEl = railItemRefs.current[activeRailIndex]
      if (railEl) {
        const nextRail = { top: railEl.offsetTop }
        rMem.rail = nextRail
        setRailPill({ ...nextRail, ready: true, animate: false })
      }
    }

    window.addEventListener("resize", handleResize)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", handleResize)
    }
  }, [activeTopIndex, activeRailIndex, role])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [drawerOpen])

  const isLightActive = mounted ? theme === "light" : true

  return (
    <div className="min-h-screen portal-student bg-[var(--sp-gray)] text-[var(--sp-ink)] transition-colors duration-200">
      {realtimeSync}

      <div className="w-full px-3 sm:px-4 lg:px-5">
        {/* Top Navigation Bar — Fixed in place while content scrolls */}
        <header className="fixed top-0 inset-x-0 z-40 px-3 sm:px-4 lg:px-5 py-3 bg-[var(--sp-gray)]/90 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 w-full">
            {/* Left: Mobile menu + Brand mark */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline)] text-[var(--sp-ink)] cursor-pointer transition-colors hover:bg-[var(--sp-purple-soft)] touch-manipulation"
              >
                <Menu className="w-5 h-5" strokeWidth={1.6} />
              </button>

              <Link
                href={homeHref}
                className="sp-press inline-flex items-center gap-2 sp-pill-surface pl-1.5 pr-4 py-1.5 hover:border-[var(--sp-hairline-strong)] transition-colors"
              >
                <GuardianLogo />
                {roleBadge && (
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]">
                    {roleBadge}
                  </span>
                )}
              </Link>
            </div>

            {/* Center: Floating Pill Nav with liquid sliding indicator */}
            <nav
              ref={topNavRef}
              aria-label="Primary navigation"
              className="hidden lg:flex relative items-center gap-1 p-1.5 sp-pill-surface"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-full sp-liquid-pill"
                style={{
                  width: `${topPill.width}px`,
                  transform: `translateX(${topPill.left}px)`,
                  opacity: topPill.ready && hasTopMatch ? 1 : 0,
                  transition: topPill.animate ? undefined : "none",
                }}
              />
              {topNavItems.map((item, idx) => {
                const active = isNavActive(item.href)
                return (
                  <Link
                    key={item.href}
                    prefetch={true}
                    ref={(el) => {
                      topItemRefs.current[idx] = el
                    }}
                    href={item.href}
                    className={`relative z-10 px-4 py-2 rounded-full text-sm font-medium transition-colors duration-200 whitespace-nowrap ${
                      active
                        ? "text-white dark:text-black"
                        : "text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>

            {/* Right: Action Icons + Profile Pill */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden sm:flex items-center gap-1 p-1.5 sp-pill-surface shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
                <Link
                  href={searchHref}
                  aria-label="Search passes"
                  className="sp-press inline-flex items-center justify-center w-9 h-9 rounded-full text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)] hover:bg-[var(--sp-gray)] transition-colors"
                >
                  <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
                </Link>
                <span className="h-4 w-px bg-[var(--sp-hairline)]" aria-hidden="true" />
                <div className="inline-flex items-center justify-center">
                  <NotificationBell initialUnreadCount={unreadCount} />
                </div>
              </div>

              {/* Profile Dropdown Pill */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((open) => !open)}
                  className="sp-press flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 sp-pill-surface shadow-[0_2px_10px_rgba(0,0,0,0.03)] text-left cursor-pointer transition-colors hover:border-[var(--sp-hairline-strong)]"
                >
                  <div className="relative shrink-0">
                    <Avatar
                      name={userName}
                      size="sm"
                      className="w-9 h-9 rounded-full !bg-none !bg-[var(--sp-black)] dark:!bg-[var(--sp-lavender)] !text-white dark:!text-black !border-0 text-xs font-semibold"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--sp-white)]"
                    />
                  </div>
                  <div className="hidden md:block max-w-[144px]">
                    <p className="text-[13px] font-semibold text-[var(--sp-ink)] leading-tight truncate">
                      {userName}
                    </p>
                    <p className="text-[11px] text-[var(--sp-ink-secondary)] leading-tight truncate mt-0.5">
                      {userEmail}
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[var(--sp-ink-secondary)] hidden md:block transition-transform duration-200 ${
                      dropdownOpen ? "rotate-180" : ""
                    }`}
                    strokeWidth={1.8}
                  />
                </button>

                {dropdownOpen && (
                  <div className="sp-enter absolute right-0 mt-2.5 w-60 rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] shadow-[0_18px_44px_rgba(0,0,0,0.14)] p-2 z-[60]">
                    <div className="flex items-center gap-3 px-2.5 py-2.5 mb-1.5 rounded-xl bg-[var(--sp-gray)] dark:bg-white/5">
                      <Avatar
                        name={userName}
                        size="sm"
                        className="w-8 h-8 rounded-full !bg-none !bg-[var(--sp-black)] dark:!bg-[var(--sp-lavender)] !text-white dark:!text-black !border-0 text-[11px] font-semibold shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--sp-ink)] truncate">{userName}</p>
                        <p className="text-[11px] text-[var(--sp-ink-secondary)] truncate">{userEmail}</p>
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      <Link
                        href={profileHref}
                        onClick={() => {
                          if (profileHref !== pathname) navSkipBackRef.current = true
                          setDropdownOpen(false)
                        }}
                        className="group flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium text-[var(--sp-ink)] hover:bg-[var(--sp-purple-soft)] hover:text-[var(--sp-purple-deep)] dark:hover:text-[var(--sp-lavender)] transition-colors"
                      >
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink-secondary)] group-hover:bg-[var(--sp-white)] group-hover:text-[var(--sp-purple)] transition-colors">
                          <User className="w-3.5 h-3.5" strokeWidth={1.8} />
                        </span>
                        Profile
                      </Link>
                      <Link
                        href={settingsHref}
                        onClick={() => {
                          if (settingsHref !== pathname) navSkipBackRef.current = true
                          setDropdownOpen(false)
                        }}
                        className="group flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium text-[var(--sp-ink)] hover:bg-[var(--sp-purple-soft)] hover:text-[var(--sp-purple-deep)] dark:hover:text-[var(--sp-lavender)] transition-colors"
                      >
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink-secondary)] group-hover:bg-[var(--sp-white)] group-hover:text-[var(--sp-purple)] transition-colors">
                          <Settings className="w-3.5 h-3.5" strokeWidth={1.8} />
                        </span>
                        Settings
                      </Link>
                    </div>

                    <div className="my-2 px-1 py-2 border-y border-[var(--sp-hairline)] [&>div]:w-full [&_button]:w-full [&_button]:rounded-xl">
                      <PushManager />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        navSkipBackRef.current = true
                        setDropdownOpen(false)
                        onLogout()
                      }}
                      className="group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 transition-transform duration-150 group-hover:translate-x-0.5">
                        <LogOut className="w-3.5 h-3.5" strokeWidth={1.85} />
                      </span>
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Desktop Vertical Icon Rail — Fixed on left side */}
        <aside className="hidden lg:flex fixed left-5 top-[76px] bottom-4 z-30 flex-col items-center justify-between gap-2 w-[56px]">
          <div className="flex flex-col items-center gap-2.5 min-h-0">
            {/* Theme Capsule with colored Sun / Moon floating droplet */}
            <div className="relative flex flex-col items-center gap-1 p-1.5 sp-pill-surface shrink-0">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-1.5 top-1.5 w-9 h-9 rounded-full sp-liquid-theme ${
                  isLightActive ? "sp-liquid-theme-sun" : "sp-liquid-theme-moon"
                }`}
                style={{
                  transform: isLightActive ? "translateY(0px)" : "translateY(40px)",
                }}
              />
              <button
                type="button"
                onClick={() => setTheme("light")}
                aria-label="Light mode"
                className={`relative z-10 inline-flex items-center justify-center w-9 h-9 rounded-full cursor-pointer transition-colors duration-250 ${
                  isLightActive
                    ? "sp-sun-active"
                    : "text-[var(--sp-ink-secondary)] hover:text-amber-500"
                }`}
              >
                <Sun className="w-[17px] h-[17px]" strokeWidth={isLightActive ? 2 : 1.6} />
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                aria-label="Dark mode"
                className={`relative z-10 inline-flex items-center justify-center w-9 h-9 rounded-full cursor-pointer transition-colors duration-250 ${
                  !isLightActive
                    ? "sp-moon-active"
                    : "text-[var(--sp-ink-secondary)] hover:text-[var(--sp-purple)]"
                }`}
              >
                <Moon className="w-[17px] h-[17px]" strokeWidth={!isLightActive ? 2 : 1.6} />
              </button>
            </div>

            {/* Primary Nav Icon Capsule with liquid floating indicator */}
            <nav
              ref={railNavRef}
              aria-label="Quick navigation"
              className="relative flex flex-col items-center gap-1 p-1.5 bg-[var(--sp-white)] border border-[var(--sp-hairline)] rounded-full overflow-y-auto no-scrollbar max-h-[calc(100vh-240px)]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1.5 top-0 w-10 h-10 rounded-full sp-liquid-pill"
                style={{
                  transform: `translateY(${railPill.top}px)`,
                  opacity: railPill.ready && hasRailMatch ? 1 : 0,
                  transition: railPill.animate ? undefined : "none",
                }}
              />
              {railNavItems.map((item, idx) => {
                const Icon = item.icon ? ICON_MAP[item.icon] : LayoutDashboard
                const active = isNavActive(item.href)
                return (
                  <Link
                    key={item.href}
                    prefetch={true}
                    ref={(el) => {
                      railItemRefs.current[idx] = el
                    }}
                    href={item.href}
                    title={item.label}
                    aria-label={item.label}
                    className={`relative z-10 inline-flex items-center justify-center w-10 h-10 rounded-full shrink-0 transition-colors duration-200 ${
                      active
                        ? "text-white dark:text-black"
                        : "text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                    }`}
                  >
                    <Icon
                      className={`w-[18px] h-[18px] ${active ? "sp-icon-settle" : ""}`}
                      strokeWidth={1.6}
                    />
                    {item.badge && unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[var(--sp-purple)] ring-2 ring-[var(--sp-white)]" />
                    )}
                  </Link>
                )
              })}
            </nav>
          </div>

          {/* Bottom Sign-out Pill */}
          <div className="flex flex-col items-center p-1.5 sp-pill-surface shrink-0">
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              className="group sp-press relative inline-flex items-center justify-center w-9 h-9 rounded-full text-[var(--sp-ink-secondary)] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/12 transition-colors duration-200 cursor-pointer"
            >
              <LogOut
                className="w-[17px] h-[17px] transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={1.7}
              />
              <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1 rounded-full bg-red-600 text-white text-[11px] font-medium whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-[opacity,transform] duration-200 z-40 shadow-sm">
                Sign out
              </span>
            </button>
          </div>
        </aside>

        {/* Main Workspace Area — Scrolls independently inside fixed shell */}
        <main key={pathname} className="w-full pt-[72px] lg:pt-[76px] lg:pl-[72px] pb-6 min-w-0 sp-enter">
          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <>
          <div
            className="drawer-overlay"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div
            className="fixed inset-y-0 left-0 w-[280px] max-w-[82vw] bg-[var(--sp-white)] border-r border-[var(--sp-hairline)] z-50 flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label={`${role} navigation`}
          >
            <div className="flex items-center justify-between px-5 h-16 border-b border-[var(--sp-hairline)]">
              <GuardianLogo iconClassName="w-8 h-8" textClassName="text-sm" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[var(--sp-ink-secondary)] hover:bg-[var(--sp-gray)] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {railNavItems.map((item) => {
                const Icon = item.icon ? ICON_MAP[item.icon] : LayoutDashboard
                const active = isNavActive(item.href)
                return (
                  <Link
                    key={item.href}
                    prefetch={true}
                    href={item.href}
                    onClick={() => {
                      if (item.href === pathname) {
                        setDrawerOpen(false)
                      } else {
                        navSkipBackRef.current = true
                        setDrawerOpen(false)
                      }
                    }}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium transition-colors ${
                      active
                        ? "sp-nav-active"
                        : "text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)] hover:bg-[var(--sp-gray)]"
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.6} />
                    <span>{item.label}</span>
                    {item.badge && unreadCount > 0 && (
                      <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-medium bg-[var(--sp-purple)] text-white tabular-nums">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </Link>
                )
              })}
            </nav>

            <div className="px-4 py-3 border-t border-[var(--sp-hairline)] space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    mounted && theme === "light"
                      ? "sp-nav-active"
                      : "bg-[var(--sp-gray)] text-[var(--sp-ink-secondary)]"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" strokeWidth={1.6} /> Light
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    mounted && theme === "dark"
                      ? "sp-nav-active"
                      : "bg-[var(--sp-gray)] text-[var(--sp-ink-secondary)]"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" strokeWidth={1.6} /> Dark
                </button>
              </div>
              <PushManager />
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 h-10 rounded-full text-sm font-medium text-red-600 border border-[var(--sp-hairline)] hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.6} />
                Sign out
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
