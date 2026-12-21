"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { GuardianLogo } from "@/components/ui/guardian-logo"
import { hodSignUp } from "@/app/actions/auth"

export default function HodSignupPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState("")
  const [hodId, setHodId] = useState("")
  const [department, setDepartment] = useState("Computer Science")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)
    const fd = new FormData()
    fd.append("fullName", fullName)
    fd.append("hodId", hodId)
    fd.append("department", department)
    fd.append("email", email)
    fd.append("password", password)

    const res = await hodSignUp(fd)
    if (res.error) {
      setError(res.error)
      setIsLoading(false)
    } else {
      router.push("/hod/login")
    }
  }

  return (
    <div className="min-h-screen portal-student bg-[var(--sp-gray)] text-[var(--sp-ink)] flex items-center justify-center p-4">
      <div className="w-full max-w-md sp-card p-7 sm:p-8 space-y-6 sp-enter">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="inline-flex items-center sp-pill-surface px-3.5 py-1.5">
            <GuardianLogo />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Create HOD Account</h1>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
              Register as Head of Department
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
            placeholder="Full Name (e.g. Dr. Rajesh Deshmukh)"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="HOD ID (e.g. HOD-CS-02)"
              value={hodId}
              onChange={(e) => setHodId(e.target.value)}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
            <input
              type="text"
              required
              placeholder="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
            />
          </div>
          <input
            type="email"
            required
            placeholder="Official Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
          />
          <input
            type="password"
            required
            placeholder="Password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 px-4 rounded-2xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] focus:outline-none focus:border-[var(--sp-purple)]"
          />

          <button
            type="submit"
            disabled={isLoading}
            className="sp-press w-full h-11 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <span>{isLoading ? "Creating account..." : "Create HOD Account"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs text-[var(--sp-ink-secondary)]">
          Already registered?{" "}
          <Link href="/hod/login" className="font-semibold text-[var(--sp-purple)] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  )
}
