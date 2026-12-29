"use server"

import { createClient, getAuthUser } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function updateTgProfile(formData: FormData) {
  const supabase = await createClient()
  const { data: authData, error: authError } = await getAuthUser()
  
  if (authError || !authData.user) {
    return { error: "Authentication required" }
  }

  const { data: profileRow, error: roleError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single()

  if (roleError || !profileRow || profileRow.role !== "tg") {
    return { error: "Unauthorized: Teacher Guardian access required." }
  }

  const phoneRaw = formData.get("phone")
  const fullNameRaw = formData.get("full_name")

  try {
    // Only allow TGs to update non-identity contact fields (full_name, phone).
    // Institutional identifiers (teacher_id, department) are administrator-managed.
    const updateData: { phone?: string; full_name?: string } = {}
    if (typeof phoneRaw === "string") updateData.phone = phoneRaw.trim()
    if (typeof fullNameRaw === "string" && fullNameRaw.trim()) {
      updateData.full_name = fullNameRaw.trim()
    }

    if (Object.keys(updateData).length > 0) {
      const { error: profileError } = await supabase
        .from("profiles")
        .update(updateData)
        .eq("id", authData.user.id)

      if (profileError) throw profileError
    }

    revalidatePath("/tg/profile")
    return { success: true }
  } catch (error: unknown) {
    console.error("Error updating TG profile:", error)
    return { error: (error as Error).message || "Failed to update profile" }
  }
}
