"use client"

import React, { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { UserPlus, X } from "lucide-react"
import { StudentSelect } from "@/components/student/student-select"
import { addStudentByStaff } from "@/app/actions/staff-students"
import { useBackToClose } from "@/lib/use-back-to-close"

const DEPARTMENTS = [
  { value: "Computer Science", label: "Computer Science" },
  { value: "Computer Engineering", label: "Computer Engineering" },
  { value: "Information Technology", label: "Information Technology" },
  { value: "Artificial Intelligence & Data Science", label: "AI & Data Science" },
  { value: "Electronics & Telecommunication", label: "Electronics & Telecom" },
  { value: "Mechanical Engineering", label: "Mechanical Engineering" },
  { value: "Civil Engineering", label: "Civil Engineering" },
  { value: "Other", label: "Other (Custom Department)" },
]

const YEARS = [
  { value: "1", label: "1st Year" },
  { value: "2", label: "2nd Year" },
  { value: "3", label: "3rd Year" },
  { value: "4", label: "4th Year" },
]

const DIVISIONS = [
  { value: "A", label: "Div A" },
  { value: "B", label: "Div B" },
  { value: "C", label: "Div C" },
]

export interface AddedStudentPayload {
  id: string
  student_id: string
  roll_no: string
  department: string
  year: string
  division: string
  status: string
  created_at: string
  full_name: string
  email: string
}

export function AddStudentModal({
  open,
  onClose,
  onAdded,
}: {
  open: boolean
  onClose: () => void
  onAdded: (student: AddedStudentPayload) => void
}) {
  const [fullName, setFullName] = useState("")
  const [studentId, setStudentId] = useState("")
  const [rollNo, setRollNo] = useState("")
  const [department, setDepartment] = useState("Computer Science")
  const [customDept, setCustomDept] = useState("")
  const [year, setYear] = useState("2")
  const [division, setDivision] = useState("A")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("Demo@1234")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useBackToClose(open, () => {
    if (!isLoading) onClose()
  })

  useEffect(() => {
    if (!open) return
    document.body.style.overflow = "hidden"
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) onClose()
    }
    document.addEventListener("keydown", handleEsc)
    return () => {
      document.body.style.overflow = ""
      document.removeEventListener("keydown", handleEsc)
    }
  }, [open, isLoading, onClose])

  if (!open || typeof document === "undefined") return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const finalDept = department === "Other" ? customDept.trim() : department
    if (!fullName.trim() || !studentId.trim() || !rollNo.trim() || !finalDept || !email.includes("@")) {
      setError("Please fill in all required fields with a valid email.")
      return
    }

    setIsLoading(true)
    const fd = new FormData()
    fd.append("fullName", fullName.trim())
    fd.append("studentId", studentId.trim())
    fd.append("rollNo", rollNo.trim())
    fd.append("department", finalDept)
    fd.append("year", year)
    fd.append("division", division)
    fd.append("phone", phone.trim())
    fd.append("email", email.trim())
    fd.append("password", password)

    const res = await addStudentByStaff(fd)
    setIsLoading(false)

    if (res.error || !res.data) {
      setError(res.error || "Failed to add student.")
    } else {
      onAdded(res.data)
      setFullName("")
      setStudentId("")
      setRollNo("")
      setCustomDept("")
      setPhone("")
      setEmail("")
      onClose()
    }
  }

  return createPortal(
    <div
      className="portal-student fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!isLoading) onClose()
      }}
    >
      <div
        className="sp-enter w-full max-w-lg rounded-3xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] shadow-[0_24px_64px_rgba(0,0,0,0.28)] p-6 space-y-5 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[var(--sp-ink)]">Add Student</h3>
              <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                Register a student from any department into the portal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[var(--sp-ink-secondary)] hover:bg-[var(--sp-gray)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div className="rounded-2xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <input
            type="text"
            required
            placeholder="Full Name (e.g. Riya Patil)"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            disabled={isLoading}
            className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Student ID (e.g. STU-IT-12)"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              disabled={isLoading}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
            <input
              type="text"
              required
              placeholder="Roll No (e.g. IT-12)"
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              disabled={isLoading}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
          </div>

          <StudentSelect
            value={department}
            onChange={setDepartment}
            options={DEPARTMENTS}
            disabled={isLoading}
          />

          {department === "Other" && (
            <input
              type="text"
              required
              placeholder="Enter Department Name"
              value={customDept}
              onChange={(e) => setCustomDept(e.target.value)}
              disabled={isLoading}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <StudentSelect
              value={year}
              onChange={setYear}
              options={YEARS}
              disabled={isLoading}
            />
            <StudentSelect
              value={division}
              onChange={setDivision}
              options={DIVISIONS}
              disabled={isLoading}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="tel"
              placeholder="Phone (optional)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isLoading}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
            <input
              type="email"
              required
              placeholder="Student Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
          </div>

          <input
            type="text"
            required
            placeholder="Initial Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
          />

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 rounded-full text-sm font-medium border border-[var(--sp-hairline)] text-[var(--sp-ink)] hover:bg-[var(--sp-gray)] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="sp-press px-5 py-2 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {isLoading ? "Adding..." : "Add Student"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}
