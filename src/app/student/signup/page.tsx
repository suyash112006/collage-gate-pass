"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Eye, EyeOff } from "lucide-react"
import { GuardianLogo } from "@/components/ui/guardian-logo"
import { StudentSelect } from "@/components/student/student-select"
import { studentSignUp, fetchAvailableTGs } from "@/app/actions/auth"

const DEPARTMENTS = [
  { value: "Computer Science", label: "Computer Science" },
  { value: "Computer Engineering", label: "Computer Engineering" },
  { value: "Information Technology", label: "Information Technology" },
  { value: "Artificial Intelligence & Data Science", label: "AI & Data Science" },
  { value: "Electronics & Telecommunication", label: "Electronics & Telecom" },
  { value: "Mechanical Engineering", label: "Mechanical Engineering" },
  { value: "Civil Engineering", label: "Civil Engineering" },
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

export default function StudentSignupPage() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [studentId, setStudentId] = useState("")
  const [roll, setRoll] = useState("")
  const [department, setDepartment] = useState("Computer Science")
  const [year, setYear] = useState("3")
  const [division, setDivision] = useState("A")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [tgId, setTgId] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tgs, setTgs] = useState<Array<{ tg_id: string; full_name: string; department: string }>>([])

  useEffect(() => {
    async function loadTGs() {
      const { data } = await fetchAvailableTGs()
      if (data && data.length > 0) {
        setTgs(data)
        setTgId(data[0].tg_id)
      }
    }
    loadTGs()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!name.trim() || !studentId.trim() || !roll.trim() || !email.includes("@") || !tgId) {
      setError("Please fill in all required student details and select a Teacher Guardian.")
      return
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      setError("Phone number must be 10 digits.")
      return
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.")
      return
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setIsLoading(true)
    const fd = new FormData()
    fd.append("name", name.trim())
    fd.append("email", email.trim())
    fd.append("phone", phone.trim())
    fd.append("password", password)
    fd.append("studentId", studentId.trim())
    fd.append("roll", roll.trim())
    fd.append("department", department)
    fd.append("year", year)
    fd.append("division", division)
    fd.append("tgId", tgId)

    const result = await studentSignUp(fd)
    setIsLoading(false)

    if (result.error) {
      setError(result.error)
    } else if (result.success) {
      router.push("/student/login")
    }
  }

  return (
    <div className="min-h-screen portal-student bg-[var(--sp-gray)] text-[var(--sp-ink)] flex items-center justify-center p-4 py-8">
      <div className="w-full max-w-md sp-card p-7 sm:p-8 space-y-6 sp-enter">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="inline-flex items-center sp-pill-surface px-3.5 py-1.5">
            <GuardianLogo />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Create Student Account</h1>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
              Register to apply for and manage campus gate passes
            </p>
          </div>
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
            placeholder="Full Name (e.g. Aarav Sharma)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isLoading}
            className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Student ID (e.g. STU-2026-02)"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              disabled={isLoading}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
            <input
              type="text"
              required
              placeholder="Roll No (e.g. CS-45)"
              value={roll}
              onChange={(e) => setRoll(e.target.value)}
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

          <StudentSelect
            value={tgId}
            onChange={setTgId}
            placeholder="Select Teacher Guardian"
            options={tgs.map((tg) => ({
              value: tg.tg_id,
              label: `${tg.full_name} (${tg.department})`,
            }))}
            disabled={isLoading || tgs.length === 0}
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="tel"
              required
              placeholder="Phone (10 digits)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isLoading}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
            <input
              type="email"
              required
              placeholder="College Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
          </div>

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              placeholder="Password (min 8 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              className="w-full h-11 pl-4 pr-11 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)] cursor-pointer"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <input
            type={showPassword ? "text" : "password"}
            required
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={isLoading}
            className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
          />

          <button
            type="submit"
            disabled={isLoading}
            className="sp-press w-full h-11 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <span>{isLoading ? "Creating account..." : "Create Student Account"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs text-[var(--sp-ink-secondary)]">
          Already registered?{" "}
          <Link href="/student/login" className="font-semibold text-[var(--sp-purple)] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  )
}
