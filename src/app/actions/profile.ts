"use server"

import { createClient, getAuthUser } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function updateStudentProfile(formData: FormData) {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()

  if (authError || !authData.user) {
    return { error: "Not authenticated" }
  }

  const { data: profileRow, error: roleError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single()

  if (roleError || !profileRow || profileRow.role !== "student") {
    return { error: "Unauthorized: Student access required." }
  }

  const phoneRaw = formData.get("phone")
  const fullNameRaw = formData.get("full_name")

  try {
    // Only allow students to update non-identity contact fields.
    // Protected institutional fields (email, student_id, roll_no, department, year, division)
    // require administrator modification to prevent spoofing and mass assignment.
    const profileUpdate: Record<string, string> = {}
    if (typeof phoneRaw === "string") profileUpdate.phone = phoneRaw.trim()
    if (typeof fullNameRaw === "string" && fullNameRaw.trim()) {
      profileUpdate.full_name = fullNameRaw.trim()
    }

    if (Object.keys(profileUpdate).length > 0) {
      const { error: profileError } = await supabase
        .from("profiles")
        .update(profileUpdate)
        .eq("id", authData.user.id)

      if (profileError) throw profileError
    }

    revalidatePath("/student/profile")
    return { success: true }
  } catch (error: unknown) {
    return { error: (error as Error).message || "Failed to update profile" }
  }
}
