"use client"

import React, { useState } from "react"
import { Avatar } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import {
  Check,
  CheckCircle2,
  Clock,
  Edit2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react"
import { updateGuardProfile } from "@/app/actions/staff-profile"

interface GuardProfileClientProps {
  initialData: {
    full_name: string
    email: string
    phone: string
    guard_id: string
    gate_name: string
    shift: string
  }
}

export function GuardProfileClient({ initialData }: GuardProfileClientProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const [formData, setFormData] = useState({
    full_name: initialData.full_name,
    email: initialData.email,
    phone: initialData.phone === "Not provided" ? "" : initialData.phone,
    guard_id: initialData.guard_id,
    gate_name: initialData.gate_name,
    shift: initialData.shift,
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSave = async () => {
    setIsLoading(true)
    setError(null)
    setSaved(false)

    const fd = new FormData()
    fd.append("full_name", formData.full_name)
    fd.append("phone", formData.phone)
    fd.append("guard_id", formData.guard_id)
    fd.append("gate_name", formData.gate_name)
    fd.append("shift", formData.shift)

    const res = await updateGuardProfile(fd)
    setIsLoading(false)

    if (res.error) {
      setError(res.error)
    } else {
      setIsEditing(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch w-full">
      {/* Left Column (4 cols): Matte Black Guard ID Card + Edit CTA */}
      <section className="xl:col-span-4 flex flex-col gap-4 min-w-0">
        <div className="rounded-[24px] bg-[var(--sp-black)] dark:bg-[#222230] dark:border dark:border-white/12 text-white p-6 sp-id-grid sp-enter sp-delay-1 flex flex-col justify-between min-h-[250px]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-black text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              On Duty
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
              <p className="text-xs text-white/70 truncate mt-0.5">{formData.gate_name}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/15 text-xs tabular-nums">
            <div>
              <p className="text-white/55">Guard ID</p>
              <p className="font-mono text-white font-medium mt-0.5">{formData.guard_id}</p>
            </div>
            <div className="text-right">
              <p className="text-white/55">Access</p>
              <p className="font-mono text-white font-medium mt-0.5">Gate Scanner</p>
            </div>
          </div>
        </div>

        <div className="sp-card p-5 flex-1 flex flex-col justify-between gap-4 sp-enter sp-delay-2">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] shrink-0">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-sm font-semibold text-[var(--sp-ink)]">Entrance Verification</p>
              <p className="text-xs text-[var(--sp-ink-secondary)]">
                Every QR exit and return scan is logged with guard ID &amp; timestamp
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

      {/* Right Column (8 cols): Details Card */}
      <section className="xl:col-span-8 sp-card p-6 flex flex-col gap-5 sp-enter sp-delay-2">
        <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[var(--sp-hairline)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--sp-ink)]">
              Gate Guard information
            </h2>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
              {isEditing ? "Update your details and click Save" : "Official campus security assignment and contact details"}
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
                <MapPin className="w-3.5 h-3.5" strokeWidth={1.85} />
              </span>
              Assigned gate
            </span>
            {isEditing ? (
              <Input
                name="gate_name"
                value={formData.gate_name}
                onChange={handleChange}
                className="h-9 rounded-xl bg-[var(--sp-white)] border-[var(--sp-hairline)] text-sm"
              />
            ) : (
              <p className="text-sm font-semibold text-[var(--sp-ink)]">{formData.gate_name}</p>
            )}
          </div>

          <div className="sp-tile p-4 space-y-2">
            <span className="text-xs font-medium text-[var(--sp-ink-secondary)] flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.85} />
              </span>
              Shift timing
            </span>
            {isEditing ? (
              <Input
                name="shift"
                value={formData.shift}
                onChange={handleChange}
                className="h-9 rounded-xl bg-[var(--sp-white)] border-[var(--sp-hairline)] text-sm"
              />
            ) : (
              <p className="text-sm font-semibold text-[var(--sp-ink)]">{formData.shift}</p>
            )}
          </div>

          <div className="sp-tile p-4 space-y-2 sm:col-span-2">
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
        </div>
      </section>
    </div>
  )
}
