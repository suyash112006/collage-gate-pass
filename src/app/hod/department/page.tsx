import React from "react"
import Link from "next/link"
import { getHodDepartmentData } from "@/app/actions/hod"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { StatCard } from "@/components/portal"
import { Avatar } from "@/components/ui/avatar"
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FileText,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react"

export default async function HodDepartmentPage() {
  const res = await getHodDepartmentData()

  if (res.error || !res.data) {
    return (
      <DashboardLayout userRole="HOD">
        <div className="sp-card p-6 border-red-500/30">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">
            {res.error || "Failed to load department overview."}
          </p>
        </div>
      </DashboardLayout>
    )
  }

  const { hod, students, tgs, passes } = res.data
  const ownDeptTgs = (tgs as Array<Record<string, unknown>>).filter(
    (t) => String(t.department || "") === hod.department
  )
  const activeStudents = students.filter((s) => s.status === "APPROVED").length
  const approvedPasses = passes.filter((p) =>
    ["approved", "HOD_APPROVED", "QR_GENERATED", "OUTSIDE_CAMPUS", "COMPLETED"].includes(p.status)
  ).length
  const approvalRate = passes.length > 0 ? Math.round((approvedPasses / passes.length) * 100) : 0

  return (
    <DashboardLayout userRole="HOD">
      <div className="space-y-4 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
              Department Overview
            </h1>
            <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
              {hod.department} • Faculty Guardians, Students, and Gate Pass Throughput
            </p>
          </div>
          <Link
            href="/hod/passes"
            className="sp-press inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-xs font-semibold transition-colors self-start sm:self-auto"
          >
            <span>View Department Passes</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Top 4 KPI Bento Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Active Students"
            value={activeStudents}
            subtitle={`${students.length} total registered`}
            icon={<Users className="w-4 h-4" />}
            variant="hero"
            staggerIndex={0}
          />
          <StatCard
            title="Teacher Guardians"
            value={ownDeptTgs.length}
            subtitle={`${hod.department} dept`}
            icon={<Shield className="w-4 h-4" />}
            staggerIndex={1}
          />
          <StatCard
            title="Authorized Passes"
            value={approvedPasses}
            subtitle={`Of ${passes.length} total requests`}
            badge={`${approvalRate}%`}
            icon={<CheckCircle2 className="w-4 h-4" />}
            href="/hod/passes?status=approved"
            staggerIndex={2}
          />
          <StatCard
            title="Department"
            value={1}
            subtitle={hod.department}
            icon={<Building2 className="w-4 h-4" />}
            staggerIndex={3}
          />
        </div>

        {/* 12-Col Bento Content Row */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          {/* Left 4 cols: Matte Black Department Summary Card */}
          <section className="xl:col-span-4 flex flex-col gap-4 min-w-0">
            <div className="rounded-[24px] bg-[var(--sp-black)] dark:bg-[#222230] dark:border dark:border-white/12 text-white p-6 sp-id-grid sp-enter sp-delay-1 flex flex-col justify-between min-h-[220px]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-black text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Department Active
                </span>
                <div className="flex -space-x-1.5" aria-hidden="true">
                  <span className="w-4 h-4 rounded-full bg-[var(--sp-purple)]" />
                  <span className="w-4 h-4 rounded-full bg-[var(--sp-lavender)] opacity-90" />
                </div>
              </div>

              <div className="my-5">
                <p className="text-xs text-white/60">Managed by HOD</p>
                <h2 className="text-xl font-bold text-white mt-0.5 truncate">
                  {hod.department}
                </h2>
                <p className="text-xs text-white/70 mt-1">{hod.full_name}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/15 text-xs tabular-nums">
                <div>
                  <p className="text-white/55">Approval Rate</p>
                  <p className="font-mono text-white font-semibold mt-0.5">{approvalRate}%</p>
                </div>
                <div className="text-right">
                  <p className="text-white/55">Total Passes</p>
                  <p className="font-mono text-white font-semibold mt-0.5">{passes.length}</p>
                </div>
              </div>
            </div>

            <div className="sp-card p-5 flex-1 flex flex-col justify-between gap-3 sp-enter sp-delay-2">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--sp-ink)]">
                    Two-Stage Verification
                  </p>
                  <p className="text-xs text-[var(--sp-ink-secondary)]">
                    TG forwards Stage 1 → HOD issues final QR
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Link
                  href="/hod/passes"
                  className="sp-press inline-flex items-center justify-center h-9 px-3 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-xs font-semibold text-[var(--sp-ink)] hover:bg-[var(--sp-purple-soft)] transition-colors"
                >
                  All Gate Passes
                </Link>
                <Link
                  href="/hod/passes?status=pending"
                  className="sp-press inline-flex items-center justify-center h-9 px-3 rounded-full bg-[var(--sp-purple)] text-white text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  Pending Queue
                </Link>
              </div>
            </div>
          </section>

          {/* Right 8 cols: Teacher Guardians Directory */}
          <section className="xl:col-span-8 sp-card sp-enter sp-delay-2 p-5 sm:p-6 flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--sp-hairline)]">
              <div>
                <h2 className="text-base font-semibold text-[var(--sp-ink)] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[var(--sp-purple)]" />
                  Teacher Guardians in {hod.department}
                </h2>
                <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                  Click any Teacher Guardian to view their students and gate pass records
                </p>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[var(--sp-purple-soft)] text-xs font-semibold text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] tabular-nums">
                {ownDeptTgs.length} active
              </span>
            </div>

            {ownDeptTgs.length === 0 ? (
              <div className="flex-1 flex items-center justify-center py-12 text-center">
                <p className="text-sm text-[var(--sp-ink-secondary)]">
                  No Teacher Guardians registered in {hod.department} yet.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {ownDeptTgs.map((tg, idx) => {
                  const prof = (Array.isArray(tg.profiles) ? tg.profiles[0] : tg.profiles) as {
                    full_name?: string
                    email?: string
                  } | null
                  const name = prof?.full_name || "Teacher Guardian"
                  return (
                    <Link
                      key={String(tg.id)}
                      href={`/hod/department/tg/${String(tg.id)}`}
                      className="sp-tile sp-card-hover sp-press sp-stagger p-4 flex items-center gap-3.5"
                      style={{ "--stagger-index": idx } as React.CSSProperties}
                    >
                      <Avatar
                        name={name}
                        size="sm"
                        className="w-10 h-10 rounded-full !bg-none !bg-[var(--sp-black)] dark:!bg-[var(--sp-lavender)] !text-white dark:!text-black !border-0 text-xs font-semibold shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[var(--sp-ink)] truncate">
                            {name}
                          </p>
                          <span className="px-2 py-0.5 rounded-md bg-[var(--sp-white)] border border-[var(--sp-hairline)] font-mono text-[10px] font-semibold text-[var(--sp-ink-secondary)] shrink-0">
                            {String(tg.teacher_id || "TG")}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[var(--sp-purple)] truncate mt-0.5">
                          {String(tg.department || hod.department)}
                        </p>
                        <p className="text-xs text-[var(--sp-ink-secondary)] truncate mt-0.5">
                          {prof?.email || ""}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[var(--sp-ink-secondary)] shrink-0" />
                    </Link>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </DashboardLayout>
  )
}
