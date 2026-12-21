"use client"

import React, { useState } from "react"
import { Avatar } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import {
  Building,
  Check,
  CheckCircle2,
  Edit2,
  Hash,
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react"
import { updateTgProfile } from "@/app/actions/tg-profile"

type TgProfileProps = {
  tgData: {
    department: string
    teacher_id: string
  }
  tgName: string
  tgEmail: string
  tgPhone: string
}

export function TgProfileClient({ tgData, tgName, tgEmail, tgPhone }: TgProfileProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const [formData, setFormData] = useState({
    full_name: tgName,
    email: tgEmail,
    teacher_id: tgData.teacher_id,
    phone: tgPhone === "Not provided" ? "" : tgPhone,
    department: tgData.department,
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSave = async () => {
    setIsLoading(true)
    setError(null)
    setSaved(false)

    const submitData = new FormData()
    submitData.append("full_name", formData.full_name)
    submitData.append("phone", formData.phone)
    submitData.append("teacher_id", formData.teacher_id)
    submitData.append("department", formData.department)

    const result = await updateTgProfile(submitData)

    if (result.error) {
      setError(result.error)
      setIsLoading(false)
    } else {
      setIsEditing(false)
      setIsLoading(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch w-full">
      {/* Left Column (4 cols): Matte Black TG ID Card + Account Status & Edit CTA */}
      <section className="xl:col-span-4 flex flex-col gap-4 min-w-0">
        <div className="rounded-[24px] bg-[var(--sp-black)] dark:bg-[#222230] dark:border dark:border-white/12 text-white p-6 sp-id-grid sp-enter sp-delay-1 flex flex-col justify-between min-h-[250px]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-black text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Active TG
            </span>
            <div className="flex -space-x-1.5" aria-hidden="true">
              <span className="w-4 h-4 rounded-full bg-[var(--sp-purple)]" />
              <span className="w-4 h-4 rounded-full bg-[var(--sp-lavender)] opacity-90" />
            </div>
          </div>

          <div className="flex items-center gap-4 my-6">
            <Avatar
              name={formData.full_name}
              size="lg"
              className="w-14 h-14 text-lg !bg-none !bg-white/15 !text-white !border !border-white/20 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-white truncate">{formData.full_name}</h2>
              <p className="text-xs text-white/70 truncate mt-0.5">{formData.department}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/15 text-xs tabular-nums">
            <div>
              <p className="text-white/55">Teacher ID</p>
              <p className="font-mono text-white font-medium mt-0.5">{formData.teacher_id}</p>
            </div>
            <div className="text-right">
              <p className="text-white/55">Authority</p>
              <p className="font-mono text-white font-medium mt-0.5">Stage 1 Review</p>
            </div>
          </div>
        </div>

        <div className="sp-card p-5 flex-1 flex flex-col justify-between gap-4 sp-enter sp-delay-2">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] shrink-0">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-sm font-semibold text-[var(--sp-ink)]">Faculty verification</p>
              <p className="text-xs text-[var(--sp-ink-secondary)]">
                Authorizations forward directly to HOD
              </p>
            </div>
          </div>

          {!isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="sp-cta-btn w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full text-white text-sm font-semibold cursor-pointer"
            >
              <Edit2 className="relative z-10 w-4 h-4" strokeWidth={1.85} />
              <span className="relative z-10">Edit profile</span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false)
                  setError(null)
                }}
                disabled={isLoading}
                className="sp-press inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] text-xs font-semibold text-[var(--sp-ink)] cursor-pointer hover:bg-[var(--sp-gray)] disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.9} />
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isLoading}
                className="sp-cta-btn inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-full text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                <Check className="relative z-10 w-3.5 h-3.5" strokeWidth={2} />
                <span className="relative z-10">{isLoading ? "Saving..." : "Save"}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Right Column (8 cols): Personal & Faculty Details Bento Card */}
      <section className="xl:col-span-8 sp-card p-6 flex flex-col gap-5 sp-enter sp-delay-2">
        <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[var(--sp-hairline)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--sp-ink)]">
              Teacher Guardian information
            </h2>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
              {isEditing ? "Update your details and click Save" : "Your official faculty record"}
            </p>
          </div>
          {saved && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
              Saved
            </span>
          )}
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 text-red-700 dark:text-red-300 text-xs font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm flex-1">
          <div className="sp-tile p-4 space-y-2">
            <span className="text-xs font-medium text-[var(--sp-ink-secondary)] flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                <User className="w-3.5 h-3.5" strokeWidth={1.85} />
              </span>
              Full name
            </span>
            {isEditing ? (
              <Input
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                className="h-9 rounded-xl bg-[var(--sp-white)] border-[var(--sp-hairline)] text-sm"
              />
            ) : (
              <p className="text-sm font-semibold text-[var(--sp-ink)]">{formData.full_name}</p>
            )}
          </div>

          <div className="sp-tile p-4 space-y-2">
            <span className="text-xs font-medium text-[var(--sp-ink-secondary)] flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                <Mail className="w-3.5 h-3.5" strokeWidth={1.85} />
              </span>
              Email address
            </span>
            <p className="text-sm font-semibold text-[var(--sp-ink)] truncate">{formData.email}</p>
          </div>

          <div className="sp-tile p-4 space-y-2">
            <span className="text-xs font-medium text-[var(--sp-ink-secondary)] flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                <Phone className="w-3.5 h-3.5" strokeWidth={1.85} />
              </span>
              Phone number
            </span>
            {isEditing ? (
              <Input
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Add phone number"
                className="h-9 rounded-xl bg-[var(--sp-white)] border-[var(--sp-hairline)] text-sm"
              />
            ) : (
              <p className="text-sm font-semibold text-[var(--sp-ink)]">
                {formData.phone || "Not provided"}
              </p>
            )}
          </div>

          <div className="sp-tile p-4 space-y-2">
            <span className="text-xs font-medium text-[var(--sp-ink-secondary)] flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                <Hash className="w-3.5 h-3.5" strokeWidth={1.85} />
              </span>
              Teacher ID
            </span>
            {isEditing ? (
              <Input
                name="teacher_id"
                value={formData.teacher_id}
                onChange={handleChange}
                className="h-9 rounded-xl bg-[var(--sp-white)] border-[var(--sp-hairline)] text-sm font-mono"
              />
            ) : (
              <p className="text-sm font-mono font-semibold text-[var(--sp-ink)]">
                {formData.teacher_id}
              </p>
            )}
          </div>

          <div className="sp-tile p-4 space-y-2 sm:col-span-2">
            <span className="text-xs font-medium text-[var(--sp-ink-secondary)] flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                <Building className="w-3.5 h-3.5" strokeWidth={1.85} />
              </span>
              Department
            </span>
            {isEditing ? (
              <Input
                name="department"
                value={formData.department}
                onChange={handleChange}
                className="h-9 rounded-xl bg-[var(--sp-white)] border-[var(--sp-hairline)] text-sm"
              />
            ) : (
              <p className="text-sm font-semibold text-[var(--sp-ink)]">{formData.department}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
