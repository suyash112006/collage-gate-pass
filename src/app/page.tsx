import Link from "next/link"
import {
  GraduationCap,
  Shield,
  Building2,
  QrCode,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react"
import { GuardianLogo } from "@/components/ui/guardian-logo"
import { LandingThemeToggle } from "@/components/ui/landing-theme-toggle"

const PORTALS = [
  {
    title: "Student Portal",
    description: "Apply for gate passes, track approval stages, and display active QR codes.",
    href: "/student/login",
    icon: GraduationCap,
    badge: "Applicant",
    step: "Step 01",
    demoEmail: "student@demo.edu",
    featured: true,
  },
  {
    title: "Teacher Guardian",
    description: "Review student pass requests, add remarks, and forward approved passes to HOD.",
    href: "/tg/login",
    icon: Shield,
    badge: "Stage 1 Review",
    step: "Step 02",
    demoEmail: "tg@demo.edu",
    featured: false,
  },
  {
    title: "HOD Portal",
    description: "Conduct final department approvals, manage analytics, and issue gate QR passes.",
    href: "/hod/login",
    icon: Building2,
    badge: "Final Approval",
    step: "Step 03",
    demoEmail: "hod@demo.edu",
    featured: false,
  },
  {
    title: "Gate Guard Portal",
    description: "Scan student QR codes at the entrance and log campus exits and returns.",
    href: "/guard/login",
    icon: QrCode,
    badge: "Entrance Security",
    step: "Step 04",
    demoEmail: "guard@demo.edu",
    featured: false,
  },
]

export default function Home() {
  return (
    <div className="min-h-screen portal-student bg-[var(--sp-gray)] text-[var(--sp-ink)] flex flex-col justify-between px-4 sm:px-6 lg:px-8 py-5 transition-colors duration-200">
      {/* Top Floating Bar */}
      <header className="mx-auto w-full max-w-5xl flex items-center justify-between gap-3">
        <div className="inline-flex items-center sp-pill-surface pl-1.5 pr-4 py-1.5">
          <GuardianLogo />
        </div>

        <div className="hidden md:flex items-center gap-2 px-4 py-2 sp-pill-surface text-xs font-medium text-[var(--sp-ink-secondary)]">
          <ShieldCheck className="w-4 h-4 text-[var(--sp-purple)]" />
          <span>4-Portal Role-Based Campus Gate Pass System</span>
        </div>

        <LandingThemeToggle />
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl py-8 sm:py-10 space-y-6 sp-enter">
        {/* Hero Bento Card */}
        <section className="sp-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--sp-purple-soft)] text-xs font-semibold text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sp-purple)]" />
              CollegePass Unified Suite
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--sp-ink)] leading-[1.15]">
              CollegePass Management System
            </h1>
            <p className="text-sm sm:text-base text-[var(--sp-ink-secondary)] leading-relaxed">
              Seamless four-portal campus exit authorization — from Student application and Teacher Guardian review to HOD QR issuance and Gate Guard verification.
            </p>
          </div>

          {/* Visual Workflow Pipeline Diagram */}
          <div className="sp-tile p-3.5 sm:p-4 w-full min-w-0 lg:w-[360px] shrink-0 space-y-3 overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-ink-secondary)]">
                Approval Pipeline
              </p>
              <span className="text-[10px] font-mono font-semibold text-[var(--sp-purple)] shrink-0">
                4-Stage Flow
              </span>
            </div>

            <div className="relative space-y-2 min-w-0">
              {/* Row 1: Step 1 -> Step 2 */}
              <div className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-2">
                <div className="min-w-0 rounded-xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] px-2 sm:px-3 py-2 flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-[var(--sp-ink)] shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                  <span className="w-5 h-5 rounded-full bg-[var(--sp-purple)] text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span className="truncate">Student Applies</span>
                </div>

                {/* Horizontal connector 1 -> 2 */}
                <svg className="w-4 sm:w-5 h-4 shrink-0 text-[var(--sp-purple)]" viewBox="0 0 20 16" fill="none" aria-hidden="true">
                  <line x1="0" y1="8" x2="14" y2="8" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2" />
                  <path d="M12 4.5L16.5 8L12 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>

                <div className="min-w-0 rounded-xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] px-2 sm:px-3 py-2 flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-[var(--sp-ink)] shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                  <span className="w-5 h-5 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span className="truncate">TG Approves</span>
                </div>
              </div>

              {/* Serpentine Connector 2 -> 3 */}
              <div className="px-4 sm:px-6 flex items-center justify-center" aria-hidden="true">
                <svg className="w-full h-4 text-[var(--sp-purple)]/60" viewBox="0 0 240 16" fill="none" preserveAspectRatio="none">
                  <path
                    d="M190 0 V6 C190 7.5 188.5 8 186 8 H54 C51.5 8 50 8.5 50 10 V15"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="3 2.5"
                  />
                  <path d="M46.5 12L50 15.5L53.5 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              {/* Row 2: Step 3 -> Step 4 */}
              <div className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-2">
                <div className="min-w-0 rounded-xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] px-2 sm:px-3 py-2 flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-[var(--sp-ink)] shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                  <span className="w-5 h-5 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span className="truncate">HOD Issues QR</span>
                </div>

                {/* Horizontal connector 3 -> 4 */}
                <svg className="w-4 sm:w-5 h-4 shrink-0 text-[var(--sp-purple)]" viewBox="0 0 20 16" fill="none" aria-hidden="true">
                  <line x1="0" y1="8" x2="14" y2="8" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2" />
                  <path d="M12 4.5L16.5 8L12 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>

                <div className="min-w-0 rounded-xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] px-2 sm:px-3 py-2 flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-[var(--sp-ink)] shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                    4
                  </span>
                  <span className="truncate">Guard Verifies</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Four Portal 2x2 Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PORTALS.map((portal, idx) => {
            const Icon = portal.icon
            return (
              <Link
                key={portal.href}
                href={portal.href}
                className={`group sp-card sp-card-hover sp-stagger sp-press p-6 flex flex-col justify-between gap-5 ${
                  portal.featured
                    ? "ring-1 ring-[var(--sp-purple)]/25"
                    : ""
                }`}
                style={{ "--stagger-index": idx } as React.CSSProperties}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${
                        portal.featured
                          ? "bg-[var(--sp-purple)] text-white"
                          : "bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] group-hover:bg-[var(--sp-purple)] group-hover:text-white"
                      }`}
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.75} />
                    </div>
                    <div>
                      <span className="text-[11px] font-mono font-semibold text-[var(--sp-ink-secondary)]">
                        {portal.step}
                      </span>
                      <h2 className="text-lg font-bold text-[var(--sp-ink)] leading-tight">
                        {portal.title}
                      </h2>
                    </div>
                  </div>

                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink-secondary)]">
                    {portal.badge}
                  </span>
                </div>

                <p className="text-sm text-[var(--sp-ink-secondary)] leading-relaxed">
                  {portal.description}
                </p>

                <div className="sp-tile px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--sp-ink-secondary)] truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sp-purple)] shrink-0" />
                    {portal.demoEmail}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sp-ink)] group-hover:text-[var(--sp-purple)] transition-colors shrink-0">
                    Open Portal
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </Link>
            )
          })}
        </section>
      </main>

      {/* Footer */}
      <footer className="mx-auto w-full max-w-5xl text-center text-xs font-medium text-[var(--sp-ink-secondary)] py-2">
        Secure • Role-Based • Paperless Campus Verification
      </footer>
    </div>
  )
}
