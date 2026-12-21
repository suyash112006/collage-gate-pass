import React from "react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Shield, GraduationCap, ShieldCheck, Building2, ArrowRight, LogOut } from "lucide-react"
import { logout } from "@/app/actions/auth"
import { AuthLayout } from "@/components/layout/auth-layout"

const ROLE_CONFIG = {
  student: {
    label: "Student",
    portalName: "Student Portal",
    href: "/student/dashboard",
    Icon: GraduationCap,
  },
  tg: {
    label: "Teacher Guardian",
    portalName: "Teacher Guardian Portal",
    href: "/tg/dashboard",
    Icon: Shield,
  },
  hod: {
    label: "Head of Department",
    portalName: "HOD Portal",
    href: "/hod/dashboard",
    Icon: Building2,
  },
  guard: {
    label: "Gate Guard",
    portalName: "Gate Guard Portal",
    href: "/guard/dashboard",
    Icon: ShieldCheck,
  },
} as const

export default async function UnauthorizedPage() {
  const supabase = await createClient()
  const { data: authData } = await supabase.auth.getUser()

  if (!authData.user) {
    redirect("/")
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single()

  const role = profile?.role as keyof typeof ROLE_CONFIG | undefined

  if (!role || !(role in ROLE_CONFIG)) {
    redirect("/")
  }

  const cfg = ROLE_CONFIG[role]
  const Icon = cfg.Icon

  return (
    <AuthLayout
      title="Wrong Portal"
      subtitle={`Signed in as ${cfg.label}`}
    >
      <div className="text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-red-500/12 text-red-600 dark:text-red-400 flex items-center justify-center">
          <Icon className="w-7 h-7" strokeWidth={1.75} />
        </div>

        <div className="sp-tile p-4 text-xs sm:text-sm text-[var(--sp-ink-secondary)] leading-relaxed">
          You are currently signed in as <span className="font-semibold text-[var(--sp-ink)]">{cfg.label}</span>. This section is restricted to a different portal role.
        </div>

        <div className="space-y-2.5 pt-1">
          <Link
            href={cfg.href}
            className="sp-press w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-sm font-semibold transition-colors"
          >
            Go to {cfg.portalName}
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </Link>

          <form action={logout}>
            <button
              type="submit"
              className="sp-press w-full inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] hover:bg-[var(--sp-gray)] text-[var(--sp-ink)] text-sm font-medium transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-[var(--sp-ink-secondary)]" strokeWidth={1.75} />
              Sign out
            </button>
          </form>
        </div>
      </div>
    </AuthLayout>
  )
}
