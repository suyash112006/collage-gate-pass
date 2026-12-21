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

export default function TgLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [roleMismatch, setRoleMismatch] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!email || !email.includes("@") || !password) {
      setError("Valid email and password are required.")
      return
    }

    setIsLoading(true)
    const fd = new FormData()
    fd.append("email", email)
    fd.append("password", password)

    const result = await login(fd, "tg")
    if (result.error) {
      setIsLoading(false)
      setError(result.error)
    } else if (result.roleMismatch) {
      setIsLoading(false)
      setRoleMismatch(true)
    } else if (result.success) {
      router.push("/tg/dashboard")
    }
  }

  if (roleMismatch) {
    return (
      <AuthLayout title="Teacher Guardian Portal" subtitle="Sign in to manage student gate passes" portal="tg">
        <div className="text-center space-y-4">
          <h3 className="text-lg font-semibold text-[var(--sp-ink)]">Wrong Portal</h3>
          <p className="text-sm text-[var(--sp-ink-secondary)]">
            This account does not belong to a Teacher Guardian.
          </p>
          <Button className="w-full rounded-full" onClick={() => router.push("/")}>
            Choose Portal
          </Button>
          <Button
            variant="ghost"
            className="w-full rounded-full"
            onClick={() => {
              setRoleMismatch(false)
              setEmail("")
              setPassword("")
            }}
          >
            Try another account
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Teacher Guardian Portal" subtitle="Sign in to your account to review gate passes" portal="tg">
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
            placeholder="tg@demo.edu"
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
          <Link href="/tg/forgot-password" className="font-medium text-[var(--sp-purple)] hover:underline">
            Forgot your password?
          </Link>
        </div>

        <Button type="submit" isLoading={isLoading} className="w-full h-11 rounded-full">
          Sign in
        </Button>

        <p className="text-center text-xs text-[var(--sp-ink-secondary)]">
          Don&apos;t have an account?{" "}
          <Link href="/tg/signup" className="font-semibold text-[var(--sp-purple)] hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
