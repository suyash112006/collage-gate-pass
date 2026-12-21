import React from "react"

import { createClient, getAuthUser, getCurrentProfile } from "@/lib/supabase/server"
import { DashboardShell } from "./dashboard-shell"

import type { PortalRole } from "@/lib/gate-pass-status"

export async function DashboardLayout({ children, userRole }: { children: React.ReactNode; userRole: PortalRole }) {
  let unreadCount = 0
  let userName =
    userRole === "STUDENT"
      ? "Student"
      : userRole === "TG"
      ? "Teacher Guardian"
      : userRole === "HOD"
      ? "Head of Department"
      : "Gate Guard"
  let userEmail: string | undefined = undefined
  
  try {
    const supabase = await createClient()
    const { data: authData } = await getAuthUser()
    
    if (authData?.user) {
      userEmail = authData.user.email
      // Run cached profile lookup and unread count in parallel
      const [profile, notifResult] = await Promise.all([
        getCurrentProfile(),
        supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', authData.user.id)
          .eq('is_read', false)
      ])

      if (profile?.full_name) {
        userName = profile.full_name
      }
      if (profile?.email) {
        userEmail = profile.email
      }
      
      if (notifResult.count !== null && notifResult.count !== undefined) {
        unreadCount = notifResult.count
      }
    }
  } catch (error) {
    // Next.js throws this error to interrupt static generation and switch to dynamic rendering.
    // If we swallow it, the route fails to build correctly.
    const err = error as { digest?: string; message?: string };
    if (err?.digest === 'DYNAMIC_SERVER_USAGE' || err?.message?.includes('Dynamic server usage')) {
      throw error
    }
    console.error("Error fetching dashboard layout data:", error)
  }

  return (
    <DashboardShell userRole={userRole} unreadCount={unreadCount} userName={userName} userEmail={userEmail}>
      {children}
    </DashboardShell>
  )
}
