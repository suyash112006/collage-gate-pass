import React from "react"
import { redirect } from "next/navigation"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import { HodProfileClient } from "./hod-profile-client"

export default async function HodProfilePage() {
  const supabase = await createClient()
  const { data: authData } = await getAuthUser()
  if (!authData?.user) redirect("/hod/login")

  const [{ data: profile }, { data: hod }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, email, phone")
      .eq("id", authData.user.id)
      .single(),
    supabase
      .from("hods")
      .select("hod_id, department")
      .eq("user_id", authData.user.id)
      .single(),
  ])

  return (
    <DashboardLayout userRole="HOD">
      <div className="space-y-4 w-full">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Profile
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            Head of Department credentials, authority level, and department assignment
          </p>
        </div>

        <HodProfileClient
          initialData={{
            full_name: profile?.full_name || "Head of Department",
            email: profile?.email || authData.user.email || "hod@demo.edu",
            phone: profile?.phone || "Not provided",
            hod_id: hod?.hod_id || "HOD-01",
            department: hod?.department || "Computer Science",
          }}
        />
      </div>
    </DashboardLayout>
  )
}
