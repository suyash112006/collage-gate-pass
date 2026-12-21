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
  Layers,
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react"
import { updateStudentProfile } from "@/app/actions/profile"

type StudentProfileProps = {
  studentData: {
    department: string
    year: string
    division: string
    student_id: string
    roll_no: string
  }
  studentName: string
  studentEmail: string
  studentPhone: string
}

export function StudentProfileClient({
  studentData,
  studentName,
  studentEmail,
  studentPhone,
}: StudentProfileProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const [formData, setFormData] = useState({
    full_name: studentName,
    email: studentEmail,
    student_id: studentData.student_id,
    roll_no: studentData.roll_no,
    phone: studentPhone === "Not provided" ? "" : studentPhone,
    department: studentData.department,
    year: studentData.year,
    division: studentData.division,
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
    submitData.append("student_id", formData.student_id)
    submitData.append("roll_no", formData.roll_no)
    submitData.append("phone", formData.phone)
    submitData.append("department", formData.department)
    submitData.append("year", formData.year)
    submitData.append("division", formData.division)

    const result = await updateStudentProfile(submitData)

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
      {/* Left Column (4 cols): Matte Black Student ID Card + Account Status */}
      <section className="xl:col-span-4 flex flex-col gap-4 min-w-0">
        <div className="rounded-[24px] bg-[var(--sp-black)] dark:bg-[#222230] dark:border dark:border-white/12 text-white p-6 sp-id-grid sp-enter sp-delay-1 flex flex-col justify-between min-h-[250px]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-black text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Active student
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
              className="w-16 h-16 rounded-full !bg-none !bg-[var(--sp-purple)] !text-white !border-0 text-xl font-semibold shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-xl font-semibold text-white truncate">{formData.full_name}</h2>
              <p className="text-xs text-white/65 truncate mt-0.5">{formData.department}</p>
              <p className="text-xs text-white/50 truncate mt-0.5">
                {formData.year} Year · Division {formData.division}
              </p>
            </div>
          </div>

          <dl className="pt-4 border-t border-white/15 grid grid-cols-2 gap-4 text-xs">
            <div>
              <dt className="text-white/50">Student ID</dt>
              <dd className="font-mono text-white mt-0.5 tabular-nums">{formData.student_id}</dd>
            </div>
            <div>
              <dt className="text-white/50">Roll number</dt>
              <dd className="font-mono text-white mt-0.5 tabular-nums">{formData.roll_no}</dd>
            </div>
          </dl>
        </div>

        {/* Account Verification Card */}
        <div className="sp-card p-5 flex-1 flex flex-col justify-between gap-4 sp-enter sp-delay-2">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] shrink-0">
              <ShieldCheck className="w-4 h-4" strokeWidth={1.85} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[var(--sp-ink)]">Verified portal access</h3>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5 leading-relaxed">
                Your profile is linked to your Teacher Guardian and used on every digital gate pass you submit.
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

      {/* Right Column (8 cols): Personal & Academic Details Bento Card */}
      <section className="xl:col-span-8 sp-card p-6 flex flex-col gap-5 sp-enter sp-delay-2">
        <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[var(--sp-hairline)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--sp-ink)]">Personal information</h2>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
              {isEditing ? "Update your details and click Save" : "Your official student record"}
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
                className="h-10 text-sm rounded-xl"
                placeholder="Full name"
              />
            ) : (
              <p className="text-base font-semibold text-[var(--sp-ink)]">{formData.full_name}</p>
            )}
          </div>

          <div className="sp-tile p-4 space-y-2">
            <span className="text-xs font-medium text-[var(--sp-ink-secondary)] flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                <Mail className="w-3.5 h-3.5" strokeWidth={1.85} />
              </span>
              Email address
            </span>
            <p className="text-base font-semibold text-[var(--sp-ink)] truncate">{studentEmail}</p>
          </div>

          <div className="sp-tile p-4 space-y-2">
            <span className="text-xs font-medium text-[var(--sp-ink-secondary)] flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                <Hash className="w-3.5 h-3.5" strokeWidth={1.85} />
              </span>
              Student ID / roll number
            </span>
            {isEditing ? (
              <div className="flex items-center gap-2.5">
                <Input
                  name="student_id"
                  value={formData.student_id}
                  onChange={handleChange}
                  className="h-10 text-sm font-mono rounded-xl"
                  placeholder="STU-001"
                />
                <Input
                  name="roll_no"
                  value={formData.roll_no}
                  onChange={handleChange}
                  className="h-10 text-sm font-mono rounded-xl"
                  placeholder="R-01"
                />
              </div>
            ) : (
              <p className="font-mono text-base font-semibold text-[var(--sp-ink)] tabular-nums">
                {formData.student_id} / {formData.roll_no}
              </p>
            )}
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
                className="h-10 text-sm rounded-xl"
                placeholder="Phone number"
              />
            ) : (
              <p className="text-base font-semibold text-[var(--sp-ink)] tabular-nums">
                {formData.phone || "Not provided"}
              </p>
            )}
          </div>

          <div className="sp-tile p-4 space-y-2">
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
                className="h-10 text-sm rounded-xl"
                placeholder="Department"
              />
            ) : (
              <p className="text-base font-semibold text-[var(--sp-ink)]">{formData.department}</p>
            )}
          </div>

          <div className="sp-tile p-4 space-y-2">
            <span className="text-xs font-medium text-[var(--sp-ink-secondary)] flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                <Layers className="w-3.5 h-3.5" strokeWidth={1.85} />
              </span>
              Year and division
            </span>
            {isEditing ? (
              <div className="flex items-center gap-2.5">
                <Input
                  name="year"
                  value={formData.year}
                  onChange={handleChange}
                  className="h-10 text-sm rounded-xl"
                  placeholder="Year"
                />
                <Input
                  name="division"
                  value={formData.division}
                  onChange={handleChange}
                  className="h-10 text-sm rounded-xl"
                  placeholder="Div"
                />
              </div>
            ) : (
              <p className="text-base font-semibold text-[var(--sp-ink)]">
                {formData.year} Year / Division {formData.division}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
