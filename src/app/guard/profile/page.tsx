import React from "react"
import { redirect } from "next/navigation"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import { GuardProfileClient } from "./guard-profile-client"

export default async function GuardProfilePage() {
  const supabase = await createClient()
  const { data: authData } = await getAuthUser()
  if (!authData?.user) redirect("/guard/login")

  const [{ data: profile }, { data: guard }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, email, phone")
      .eq("id", authData.user.id)
      .single(),
    supabase
      .from("guards")
      .select("guard_id, gate_name, shift")
      .eq("user_id", authData.user.id)
      .single(),
  ])

  return (
    <DashboardLayout userRole="GUARD">
      <div className="space-y-4 w-full">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Profile
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            Entrance security personnel details, shift schedule, and gate assignment
          </p>
        </div>

        <GuardProfileClient
          initialData={{
            full_name: profile?.full_name || "Gate Guard",
            email: profile?.email || authData.user.email || "guard@demo.edu",
            phone: profile?.phone || "Not provided",
            guard_id: guard?.guard_id || "GRD-01",
            gate_name: guard?.gate_name || "Main Campus Gate",
            shift: guard?.shift || "Day Shift (07:00 - 19:00)",
          }}
        />
      </div>
    </DashboardLayout>
  )
}
