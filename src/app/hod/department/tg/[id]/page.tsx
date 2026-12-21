import React from "react"
import Link from "next/link"
import { ChevronLeft, CheckCircle2, Clock, Layers, Mail, Phone, Users, XCircle } from "lucide-react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { getHodTgRecord } from "@/app/actions/hod"
import { ApplicationTable, StatCard, type ApplicationTableRow } from "@/components/portal"
import { Avatar } from "@/components/ui/avatar"
import { getGatePassStatusMeta } from "@/lib/gate-pass-status"

type TgProfile = { full_name?: string; email?: string; phone?: string | null }
type TgPass = {
  id: string
  reason: string
  destination: string
  pass_date: string
  leaving_time: string
  expected_return_time: string
  status: string
  students?: {
    roll_no?: string
    department?: string
    profiles?: { full_name?: string } | Array<{ full_name?: string }> | null
  } | Array<{
    roll_no?: string
    department?: string
    profiles?: { full_name?: string } | Array<{ full_name?: string }> | null
  }> | null
}

export default async function HodTgDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const res = await getHodTgRecord(id)

  if (res.error || !res.data) {
    return (
      <DashboardLayout userRole="HOD">
        <div className="space-y-4">
          <Link
            href="/hod/department"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sp-purple)] hover:underline"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Department Overview
          </Link>
          <div className="sp-card p-6 border-red-500/30">
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">
              {res.error || "Teacher Guardian not found."}
            </p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const tg = res.data.tg as Record<string, unknown>
  const prof = (Array.isArray(tg.profiles) ? tg.profiles[0] : tg.profiles) as TgProfile | null
  const tgName = prof?.full_name || "Teacher Guardian"
  const tgEmail = prof?.email || "—"
  const tgPhone = prof?.phone || "Not provided"
  const tgDept = String(tg.department || "Department")
  const teacherId = String(tg.teacher_id || "TG")

  const students = res.data.students as Array<Record<string, unknown>>
  const passes = res.data.passes as unknown as TgPass[]

  const approvedCount = passes.filter((p) => {
    const cat = getGatePassStatusMeta(p.status).category
    return cat === "approved" || cat === "active" || cat === "completed"
  }).length
  const pendingCount = passes.filter(
    (p) => getGatePassStatusMeta(p.status).category === "pending"
  ).length
  const rejectedCount = passes.filter(
    (p) => getGatePassStatusMeta(p.status).category === "rejected"
  ).length

  const rows: ApplicationTableRow[] = passes.map((p) => {
    const stu = Array.isArray(p.students) ? p.students[0] : p.students
    const stuProf = stu
      ? Array.isArray(stu.profiles)
        ? stu.profiles[0]
        : stu.profiles
      : null
    return {
      id: p.id,
      passCode: `GP_${p.id.slice(-6).toUpperCase()}`,
      studentName: stuProf?.full_name || "Student",
      rollNo: stu?.roll_no,
      department: stu?.department,
      reason: p.reason,
      destination: p.destination,
      passDate: p.pass_date,
      leavingTime: p.leaving_time,
      expectedReturnTime: p.expected_return_time,
      status: p.status,
      href: `/hod/requests/${p.id}`,
    }
  })

  return (
    <DashboardLayout userRole="HOD">
      <div className="space-y-4 w-full">
        <div>
          <Link
            href="/hod/department"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sp-purple)] hover:underline mb-2"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Department Overview
          </Link>
          <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
            {tgName}
          </h1>
          <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
            {tgDept} · {teacherId} · {students.length} assigned students
          </p>
        </div>

        {/* 4 Summary StatCards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Applications"
            value={passes.length}
            subtitle={`${students.length} students assigned`}
            icon={<Layers className="w-4 h-4" />}
            staggerIndex={0}
          />
          <StatCard
            title="Approved / Active"
            value={approvedCount}
            subtitle="Authorized passes"
            variant="hero"
            icon={<CheckCircle2 className="w-4 h-4" />}
            staggerIndex={1}
          />
          <StatCard
            title="Pending Review"
            value={pendingCount}
            subtitle="TG / HOD queue"
            icon={<Clock className="w-4 h-4" />}
            staggerIndex={2}
          />
          <StatCard
            title="Rejected / Expired"
            value={rejectedCount}
            subtitle="Closed requests"
            icon={<XCircle className="w-4 h-4" />}
            staggerIndex={3}
          />
        </div>

        {/* 12-Col Bento: TG Info + Assigned Students | Gate Passes Table */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <section className="xl:col-span-4 space-y-4">
            <div className="rounded-[24px] bg-[var(--sp-black)] dark:bg-[#222230] dark:border dark:border-white/12 text-white p-6 sp-id-grid sp-enter sp-delay-1 flex flex-col justify-between min-h-[220px]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-black text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  TG Active
                </span>
                <div className="flex -space-x-1.5" aria-hidden="true">
                  <span className="w-4 h-4 rounded-full bg-[var(--sp-purple)]" />
                  <span className="w-4 h-4 rounded-full bg-[var(--sp-lavender)] opacity-90" />
                </div>
              </div>

              <div className="flex items-center gap-4 my-5">
                <Avatar
                  name={tgName}
                  size="lg"
                  className="w-14 h-14 text-lg !bg-none !bg-white/15 !text-white !border !border-white/20 shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-white truncate">{tgName}</h2>
                  <p className="text-xs text-white/70 truncate mt-0.5">{tgDept}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/15 text-xs tabular-nums">
                <div>
                  <p className="text-white/55">Teacher ID</p>
                  <p className="font-mono text-white font-medium mt-0.5">{teacherId}</p>
                </div>
                <div className="text-right">
                  <p className="text-white/55">Students</p>
                  <p className="font-mono text-white font-medium mt-0.5">{students.length}</p>
                </div>
              </div>
            </div>

            <div className="sp-card p-5 space-y-3 sp-enter sp-delay-2">
              <div className="sp-tile p-3.5 flex items-center gap-3">
                <Mail className="w-4 h-4 text-[var(--sp-purple)] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-[var(--sp-ink-secondary)]">Email</p>
                  <p className="text-xs font-semibold text-[var(--sp-ink)] truncate">{tgEmail}</p>
                </div>
              </div>
              <div className="sp-tile p-3.5 flex items-center gap-3">
                <Phone className="w-4 h-4 text-[var(--sp-purple)] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-[var(--sp-ink-secondary)]">Phone</p>
                  <p className="text-xs font-semibold text-[var(--sp-ink)]">{tgPhone}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--sp-hairline)] space-y-2">
                <p className="text-xs font-semibold text-[var(--sp-ink)] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[var(--sp-purple)]" />
                  Assigned Students ({students.length})
                </p>
                {students.length === 0 ? (
                  <p className="text-xs text-[var(--sp-ink-secondary)]">No students assigned yet.</p>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {students.map((s) => {
                      const sProf = (Array.isArray(s.profiles) ? s.profiles[0] : s.profiles) as {
                        full_name?: string
                      } | null
                      return (
                        <Link
                          key={String(s.id)}
                          href={`/hod/students/${String(s.id)}`}
                          className="sp-tile sp-card-hover p-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-semibold text-[var(--sp-ink)] truncate">
                            {sProf?.full_name || "Student"}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--sp-ink-secondary)] shrink-0">
                            {String(s.roll_no || s.student_id)}
                          </span>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="xl:col-span-8">
            <ApplicationTable
              title="TG Gate Pass Records"
              subtitle="All student gate pass applications managed by this Teacher Guardian"
              rows={rows}
              emptyTitle="No gate passes found"
              emptyDescription="No gate passes have been submitted under this Teacher Guardian yet."
            />
          </section>
        </div>
      </div>
    </DashboardLayout>
  )
}
