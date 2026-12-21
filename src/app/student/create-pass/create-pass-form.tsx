"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { StudentSelect } from "@/components/student/student-select"
import { StudentDatePicker } from "@/components/student/student-date-picker"
import { StudentTimePicker } from "@/components/student/student-time-picker"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { ErrorState } from "@/components/ui/error-state"
import { createGatePass } from "@/app/actions/gate-pass"
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  HeartPulse,
  Home,
  Landmark,
  MapPin,
  MoreHorizontal,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react"

type StudentData = {
  full_name: string
  student_id: string
  roll_no: string
  department: string
  year: string
  division: string
  phone: string | null
}

const COMMON_REASONS = [
  { value: "Going to Library", label: "Going to Library", icon: <BookOpen className="w-4 h-4" strokeWidth={1.75} /> },
  { value: "Medical Appointment", label: "Medical Appointment", icon: <HeartPulse className="w-4 h-4" strokeWidth={1.75} /> },
  { value: "Home Visit", label: "Home Visit", icon: <Home className="w-4 h-4" strokeWidth={1.75} /> },
  { value: "Bank Work", label: "Bank Work", icon: <Landmark className="w-4 h-4" strokeWidth={1.75} /> },
  { value: "Family Function", label: "Family Function", icon: <Users className="w-4 h-4" strokeWidth={1.75} /> },
  { value: "Other", label: "Other", icon: <MoreHorizontal className="w-4 h-4" strokeWidth={1.75} /> },
]

type PassQuota = {
  monthlyUsed: number
  monthlyLimit: number
  semesterUsed: number
  semesterLimit: number
} | null

export function CreatePassForm({
  studentData,
  passQuota = null,
}: {
  studentData: StudentData
  passQuota?: PassQuota
}) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedReason, setSelectedReason] = useState<string>(COMMON_REASONS[0].value)
  const [customReason, setCustomReason] = useState<string>("")
  const [destination, setDestination] = useState<string>("")
  const [passDate, setPassDate] = useState<string>("")
  const [returnDate, setReturnDate] = useState<string>("")
  const [leavingTime, setLeavingTime] = useState<string>("")
  const [returnTime, setReturnTime] = useState<string>("")

  const previewReason = selectedReason === "Other" ? (customReason || "Custom reason") : selectedReason

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)
    const finalReason = selectedReason === "Other" ? customReason : selectedReason
    formData.set("reason", finalReason)

    const pDate = formData.get("pass_date") as string
    const rDate = formData.get("return_date") as string
    const lTime = formData.get("leaving_time") as string
    const eTime = formData.get("expected_return_time") as string

    if (!finalReason || !finalReason.trim()) {
      setError("Please specify a reason for your gate pass.")
      setIsLoading(false)
      return
    }

    if (rDate === pDate && eTime <= lTime) {
      setError("Expected return time must be later than leaving time on the same day.")
      setIsLoading(false)
      return
    }

    try {
      const result = await createGatePass(formData)
      if (result.error) {
        setError(result.error)
      } else {
        router.push("/student/dashboard")
        router.refresh()
      }
    } catch (err) {
      console.error("Submission failed:", err)
      setError("An unexpected error occurred while submitting your request.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch w-full">
      {/* Left Column: Student ID Card + Live Pass Preview */}
      <section className="xl:col-span-4 flex flex-col gap-4 min-w-0">
        <div className="rounded-[24px] bg-[var(--sp-black)] dark:bg-[#222230] dark:border dark:border-white/12 text-white p-6 sp-id-grid sp-enter sp-delay-1">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-1 rounded-full bg-white text-black text-xs font-semibold">
              Applicant
            </span>
            <div className="flex -space-x-1.5" aria-hidden="true">
              <span className="w-4 h-4 rounded-full bg-[var(--sp-purple)]" />
              <span className="w-4 h-4 rounded-full bg-[var(--sp-lavender)] opacity-90" />
            </div>
          </div>

          <div className="mt-6">
            <p className="text-xl font-semibold leading-tight">{studentData.full_name}</p>
            <p className="text-xs text-white/65 mt-1">{studentData.department}</p>
          </div>

          <dl className="mt-5 pt-4 border-t border-white/15 grid grid-cols-2 gap-4 text-xs">
            <div>
              <dt className="text-white/50">Student ID</dt>
              <dd className="font-mono text-white mt-0.5 tabular-nums">{studentData.student_id}</dd>
            </div>
            <div>
              <dt className="text-white/50">Roll number</dt>
              <dd className="font-mono text-white mt-0.5 tabular-nums">{studentData.roll_no}</dd>
            </div>
            <div>
              <dt className="text-white/50">Year / division</dt>
              <dd className="text-white mt-0.5">
                {studentData.year} Yr · Div {studentData.division}
              </dd>
            </div>
            {studentData.phone && (
              <div>
                <dt className="text-white/50">Phone</dt>
                <dd className="font-mono text-white mt-0.5 tabular-nums">{studentData.phone}</dd>
              </div>
            )}
          </dl>
        </div>

        {/* Live Request Preview */}
        <div className="sp-card p-5 flex-1 flex flex-col justify-between sp-enter sp-delay-2">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-[var(--sp-ink)] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[var(--sp-purple)]" strokeWidth={1.75} />
                Live pass preview
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] text-[11px] font-medium">
                Draft
              </span>
            </div>

            <div className="sp-tile p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--sp-ink-secondary)]">Reason</span>
                <span className="font-semibold text-[var(--sp-ink)] truncate">{previewReason}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--sp-ink-secondary)]">Destination</span>
                <span className="font-medium text-[var(--sp-ink)] truncate">
                  {destination || "Not set"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--sp-ink-secondary)] inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[var(--sp-purple)]" strokeWidth={1.75} />
                  Dates
                </span>
                <span className="font-mono font-medium text-[var(--sp-ink)] tabular-nums">
                  {passDate ? (returnDate && returnDate !== passDate ? `${passDate} to ${returnDate}` : passDate) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--sp-ink-secondary)] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[var(--sp-purple)]" strokeWidth={1.75} />
                  Window
                </span>
                <span className="font-mono font-medium text-[var(--sp-ink)] tabular-nums">
                  {leavingTime || "--:--"} to {returnTime || "--:--"}
                </span>
              </div>
            </div>
          </div>

          {passQuota && (
            <div className="mt-4 pt-3 border-t border-[var(--sp-hairline)] grid grid-cols-2 gap-2.5 text-xs">
              <div className="sp-tile p-2.5">
                <span className="text-[11px] text-[var(--sp-ink-secondary)] block">Monthly quota</span>
                <span
                  className={`font-mono font-semibold tabular-nums mt-0.5 block ${
                    passQuota.monthlyLimit > 0 && passQuota.monthlyUsed >= passQuota.monthlyLimit
                      ? "text-red-600 dark:text-red-400"
                      : "text-[var(--sp-ink)]"
                  }`}
                >
                  {passQuota.monthlyUsed} / {passQuota.monthlyLimit === 0 ? "∞" : passQuota.monthlyLimit}
                </span>
              </div>
              <div className="sp-tile p-2.5">
                <span className="text-[11px] text-[var(--sp-ink-secondary)] block">Semester quota</span>
                <span
                  className={`font-mono font-semibold tabular-nums mt-0.5 block ${
                    passQuota.semesterLimit > 0 && passQuota.semesterUsed >= passQuota.semesterLimit
                      ? "text-red-600 dark:text-red-400"
                      : "text-[var(--sp-ink)]"
                  }`}
                >
                  {passQuota.semesterUsed} / {passQuota.semesterLimit === 0 ? "∞" : passQuota.semesterLimit}
                </span>
              </div>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-[var(--sp-hairline)] flex items-start gap-2 text-xs text-[var(--sp-ink-secondary)]">
            <CheckCircle2 className="w-4 h-4 text-[var(--sp-purple)] shrink-0 mt-0.5" strokeWidth={1.75} />
            <p className="leading-relaxed">
              Sent directly to your assigned Teacher Guardian. You receive a notification once reviewed.
            </p>
          </div>
        </div>
      </section>

      {/* Right Column: Full-Width Request Form Card */}
      <section className="xl:col-span-8 sp-card p-6 flex flex-col justify-between sp-enter sp-delay-2">
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div className="flex items-center justify-between pb-3.5 border-b border-[var(--sp-hairline)]">
              <div>
                <h2 className="text-base font-semibold text-[var(--sp-ink)]">Request details</h2>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                  Fill in your exit schedule and destination accurately
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-[11px] font-medium text-[var(--sp-ink-secondary)]">
                Required fields marked
              </span>
            </div>

            {error && <ErrorState message={error} />}

            {/* Reason + Destination side by side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="reason-select" className="text-xs font-medium text-[var(--sp-ink)]">
                  Reason *
                </Label>
                <StudentSelect
                  id="reason-select"
                  value={selectedReason}
                  onChange={setSelectedReason}
                  options={COMMON_REASONS}
                  disabled={isLoading}
                />
                {selectedReason === "Other" && (
                  <Input
                    className="mt-2 rounded-2xl"
                    placeholder="Enter custom reason"
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    required
                    disabled={isLoading}
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="destination" className="text-xs font-medium text-[var(--sp-ink)]">
                  Destination *
                </Label>
                <Input
                  id="destination"
                  name="destination"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  disabled={isLoading}
                  placeholder="Central Library, City Hospital"
                  className="rounded-2xl"
                  rightElement={<MapPin className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.6} />}
                />
              </div>
            </div>

            {/* Schedule 4-column compact row on desktop */}
            <div className="sp-tile p-4 space-y-3">
              <span className="text-xs font-semibold text-[var(--sp-ink)]">Exit and return schedule</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="pass_date" className="text-xs font-medium text-[var(--sp-ink-secondary)]">
                    Leaving date *
                  </Label>
                  <StudentDatePicker
                    id="pass_date"
                    name="pass_date"
                    required
                    value={passDate}
                    onChange={(val) => {
                      setPassDate(val)
                      if (!returnDate || (val && returnDate < val)) setReturnDate(val)
                    }}
                    disabled={isLoading}
                    min={new Date().toISOString().split("T")[0]}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="leaving_time" className="text-xs font-medium text-[var(--sp-ink-secondary)]">
                    Leaving time *
                  </Label>
                  <StudentTimePicker
                    id="leaving_time"
                    name="leaving_time"
                    required
                    value={leavingTime}
                    onChange={setLeavingTime}
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="return_date" className="text-xs font-medium text-[var(--sp-ink-secondary)]">
                    Return date *
                  </Label>
                  <StudentDatePicker
                    id="return_date"
                    name="return_date"
                    required
                    value={returnDate}
                    onChange={setReturnDate}
                    disabled={isLoading}
                    min={passDate || new Date().toISOString().split("T")[0]}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="expected_return_time" className="text-xs font-medium text-[var(--sp-ink-secondary)]">
                    Return time *
                  </Label>
                  <StudentTimePicker
                    id="expected_return_time"
                    name="expected_return_time"
                    required
                    value={returnTime}
                    onChange={setReturnTime}
                    disabled={isLoading}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="additional_info" className="text-xs font-medium text-[var(--sp-ink)]">
                Additional information (optional)
              </Label>
              <Textarea
                id="additional_info"
                name="additional_info"
                disabled={isLoading}
                placeholder="Optional context for your Teacher Guardian"
                className="rounded-2xl min-h-[108px]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--sp-hairline)] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              disabled={isLoading}
              className="sp-press h-11 px-6 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] text-sm font-semibold text-[var(--sp-ink)] cursor-pointer hover:bg-[var(--sp-gray)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="sp-cta-btn group inline-flex items-center gap-2.5 h-11 px-7 rounded-full text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <Send className="relative z-10 w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.85} />
              <span className="relative z-10">{isLoading ? "Submitting..." : "Submit request"}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
