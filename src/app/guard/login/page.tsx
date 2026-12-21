"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff } from "lucide-react"
import { AuthLayout } from "@/components/layout/auth-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { login } from "@/app/actions/auth"

export default function GuardLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!email || !password) {
      setError("Email and password are required.")
      return
    }
    setIsLoading(true)
    const fd = new FormData()
    fd.append("email", email)
    fd.append("password", password)

    const res = await login(fd, "guard")
    if (res.error) {
      setError(res.error)
      setIsLoading(false)
    } else if (res.roleMismatch) {
      setError("This account is not registered as a Gate Guard.")
      setIsLoading(false)
    } else if (res.success) {
      router.push("/guard/dashboard")
    }
  }

  return (
    <AuthLayout title="Gate Guard Portal" subtitle="Sign in to scan QR passes and log gate activity" portal="guard">
      <form className="space-y-5" onSubmit={handleSubmit}>
        {error && (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="guard@demo.edu"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="pr-10"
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
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-[var(--sp-ink)] cursor-pointer">
            <input type="checkbox" className="rounded border-[var(--sp-hairline-strong)]" />
            Remember me
          </label>
          <span className="text-[var(--sp-ink-secondary)]">Entrance Security</span>
        </div>

        <Button type="submit" isLoading={isLoading} className="w-full h-11 rounded-full">
          Sign in
        </Button>

        <p className="text-center text-xs text-[var(--sp-ink-secondary)]">
          Don&apos;t have an account?{" "}
          <Link href="/guard/signup" className="font-semibold text-[var(--sp-purple)] hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
