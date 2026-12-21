import React from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { createClient, getAuthUser } from "@/lib/supabase/server"
import { getMyPassQuota } from "@/app/actions/gate-pass"
import { CreatePassForm } from "./create-pass-form"
import { redirect } from "next/navigation"

export default async function CreateGatePassPage() {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()

  if (authError || !authData.user) {
    redirect("/student/login")
  }

  const { data: studentData, error: studentError } = await supabase
    .from("students")
    .select(`
      student_id,
      roll_no,
      department,
      year,
      division,
      profiles (
        full_name,
        phone
      )
    `)
    .eq("user_id", authData.user.id)
    .single()

  if (studentError || !studentData) {
    return (
      <DashboardLayout userRole="STUDENT">
        <div className="sp-card p-6 text-sm font-medium text-red-700 dark:text-red-300">
          Student profile not found. Please contact administration.
        </div>
      </DashboardLayout>
    )
  }

  type ProfileType = { full_name: string; phone: string | null }
  const profileRaw = studentData.profiles as unknown as ProfileType | ProfileType[] | null
  const profile = Array.isArray(profileRaw) ? profileRaw[0] : profileRaw

  const flattenedStudentData = {
    full_name: profile?.full_name || "",
    student_id: studentData.student_id,
    roll_no: studentData.roll_no,
    department: studentData.department,
    year: studentData.year,
    division: studentData.division,
    phone: profile?.phone || null,
  }

  const quotaRes = await getMyPassQuota()
  const passQuota = quotaRes.success ? quotaRes.data : null

  return (
    <DashboardLayout userRole="STUDENT">
      <div className="space-y-4 w-full">
        <div>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            Create gate pass
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            Submit a new campus exit request to your Teacher Guardian
          </p>
        </div>

        <CreatePassForm studentData={flattenedStudentData} passQuota={passQuota} />
      </div>
    </DashboardLayout>
  )
}
