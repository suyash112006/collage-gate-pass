"use client"

import React, { useState } from "react"
import { AuthLayout } from "@/components/layout/auth-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff } from "lucide-react"

import { login } from "@/app/actions/auth"

import { useRouter } from "next/navigation"

export default function StudentLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [roleMismatch, setRoleMismatch] = useState(false)
  
  const [emailError, setEmailError] = useState(false)
  const [passwordError, setPasswordError] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setEmailError(false)
    setPasswordError(false)

    let hasError = false
    if (!email || !email.includes("@")) {
      setEmailError(true)
      hasError = true
    }
    if (!password) {
      setPasswordError(true)
      hasError = true
    }

    if (hasError) return

    setIsLoading(true)
    
    const formData = new FormData()
    formData.append('email', email)
    formData.append('password', password)
    
    const result = await login(formData, 'student')
    
    if (result.error) {
      setIsLoading(false)
      setError(result.error)
    } else if (result.roleMismatch) {
      setIsLoading(false)
      setRoleMismatch(true)
    } else if (result.success) {
      router.push('/student/dashboard')
    }
  }

  if (roleMismatch) {
    return (
      <AuthLayout title="Student Portal" subtitle="Sign in to your account to manage gate passes">
        <div className="rounded-xl border border-border/50 bg-card p-6 text-center space-y-4">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <h3 className="text-xl font-semibold text-[var(--color-text)]">Teacher Guardian Account</h3>
          <p className="text-sm text-[var(--color-secondary)]">
            This account belongs to a Teacher Guardian. Please use the Teacher Guardian Portal to continue.
          </p>
          <div className="pt-4">
            <Button 
              className="w-full" 
              onClick={() => router.push('/tg/login')}
            >
              Go to Teacher Guardian Portal
            </Button>
            <Button 
              variant="ghost" 
              className="w-full mt-2" 
              onClick={() => {
                setRoleMismatch(false)
                setEmail("")
                setPassword("")
              }}
            >
              Try another account
            </Button>
          </div>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Student Portal" subtitle="Sign in to your account to manage gate passes">
      <form className="space-y-6" onSubmit={handleSubmit}>
        {error && (
          <div className="rounded-md bg-red-50 p-4 border border-red-200">
            <div className="flex">
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">{error}</h3>
              </div>
            </div>
          </div>
        )}

        <div>
          <Label htmlFor="email" className={emailError ? "text-[var(--color-declined)]" : ""}>
            Email address
          </Label>
          <div className="mt-1">
            <Input 
              id="email" 
              name="email" 
              type="email" 
              autoComplete="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={emailError}
              disabled={isLoading}
            />
            {emailError && <p className="mt-1 text-xs text-[var(--color-declined)]">Please enter a valid email address.</p>}
          </div>
        </div>

        <div>
          <Label htmlFor="password" className={passwordError ? "text-[var(--color-declined)]" : ""}>
            Password
          </Label>
          <div className="mt-1">
            <Input 
              id="password" 
              name="password" 
              type={showPassword ? "text" : "password"}
              autoComplete="current-password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={passwordError}
              disabled={isLoading}
              rightElement={
                <button 
                  type="button" 
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
            {passwordError && <p className="mt-1 text-xs text-[var(--color-declined)]">This field is required.</p>}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              className="h-4 w-4 rounded border-[var(--sp-hairline-strong)] accent-[var(--sp-purple)]"
              disabled={isLoading}
            />
            <label htmlFor="remember-me" className="ml-2 block text-sm text-[var(--sp-ink)]">
              Remember me
            </label>
          </div>

          <div className="text-sm">
            <a href="/student/forgot-password" className="font-medium text-[var(--sp-purple)] hover:text-[var(--sp-purple-deep)]">
              Forgot your password?
            </a>
          </div>
        </div>

        <div>
          <Button
            type="submit"
            className="w-full h-11 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white font-medium"
            isLoading={isLoading}
          >
            Sign in
          </Button>
        </div>
        
        <div className="mt-6 text-center text-sm">
          <span className="text-[var(--sp-ink-secondary)]">Don&apos;t have an account? </span>
          <a href="/student/signup" className="font-medium text-[var(--sp-purple)] hover:text-[var(--sp-purple-deep)]">
            Create an account
          </a>
        </div>
      </form>
    </AuthLayout>
  )
}
