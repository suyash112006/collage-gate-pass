import React from "react"
import Link from "next/link"
import { ChevronLeft, Mail, Phone, Shield, UserCheck } from "lucide-react"
import { Avatar } from "@/components/ui/avatar"
import { ApplicationTable, StatCard, type ApplicationTableRow } from "@/components/portal"
import { getGatePassStatusMeta } from "@/lib/gate-pass-status"

interface StudentRecordViewProps {
  portal: "tg" | "hod"
  student: {
    id: string
    name: string
    email: string
    phone: string
    studentId: string
    rollNo: string
    department: string
    year: string
    division: string
    status: string
    tgName: string
  }
  passes: Array<{
    id: string
    reason: string
    destination: string
    pass_date: string
    leaving_time: string
    expected_return_time: string
    status: string
  }>
}

export function StudentRecordView({ portal, student, passes }: StudentRecordViewProps) {
  const backHref = portal === "hod" ? "/hod/students" : "/tg/students"
  const passBaseHref = portal === "hod" ? "/hod/requests" : "/tg/requests"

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

  const rows: ApplicationTableRow[] = passes.map((p) => ({
    id: p.id,
    passCode: `GP_${p.id.slice(-6).toUpperCase()}`,
    reason: p.reason,
    destination: p.destination,
    passDate: p.pass_date,
    leavingTime: p.leaving_time,
    expectedReturnTime: p.expected_return_time,
    status: p.status,
    href: `${passBaseHref}/${p.id}`,
  }))

  return (
    <div className="space-y-4 w-full">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sp-purple)] hover:underline mb-2"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Student Records
        </Link>
        <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
          {student.name}
        </h1>
        <p className="text-sm text-[var(--sp-ink-secondary)] mt-0.5">
          {student.department} · {student.year} Year · Div {student.division}
        </p>
      </div>

      {/* 4 Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Gate Passes"
          value={passes.length}
          subtitle="All submitted"
          staggerIndex={0}
        />
        <StatCard
          title="Approved / Active"
          value={approvedCount}
          subtitle="Cleared passes"
          variant="hero"
          staggerIndex={1}
        />
        <StatCard
          title="Pending Review"
          value={pendingCount}
          subtitle="In pipeline"
          staggerIndex={2}
        />
        <StatCard
          title="Rejected / Expired"
          value={rejectedCount}
          subtitle="Closed requests"
          staggerIndex={3}
        />
      </div>

      {/* 12-Col Student ID + Gate Pass History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <section className="xl:col-span-4 space-y-4">
          <div className="rounded-[24px] bg-[var(--sp-black)] dark:bg-[#222230] dark:border dark:border-white/12 text-white p-6 sp-id-grid sp-enter sp-delay-1 flex flex-col justify-between min-h-[230px]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-black text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {student.status}
              </span>
              <div className="flex -space-x-1.5" aria-hidden="true">
                <span className="w-4 h-4 rounded-full bg-[var(--sp-purple)]" />
                <span className="w-4 h-4 rounded-full bg-[var(--sp-lavender)] opacity-90" />
              </div>
            </div>

            <div className="flex items-center gap-4 my-5">
              <Avatar
                name={student.name}
                size="lg"
                className="w-14 h-14 text-lg !bg-none !bg-white/15 !text-white !border !border-white/20 shrink-0"
              />
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-white truncate">{student.name}</h2>
                <p className="text-xs text-white/70 truncate mt-0.5">{student.department}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/15 text-xs tabular-nums">
              <div>
                <p className="text-white/55">Student ID</p>
                <p className="font-mono text-white font-medium mt-0.5">{student.studentId}</p>
              </div>
              <div className="text-right">
                <p className="text-white/55">Roll No</p>
                <p className="font-mono text-white font-medium mt-0.5">{student.rollNo}</p>
              </div>
            </div>
          </div>

          <div className="sp-card p-5 space-y-3 sp-enter sp-delay-2">
            <div className="sp-tile p-3.5 flex items-center gap-3">
              <Mail className="w-4 h-4 text-[var(--sp-purple)] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-[var(--sp-ink-secondary)]">Email</p>
                <p className="text-xs font-semibold text-[var(--sp-ink)] truncate">{student.email}</p>
              </div>
            </div>
            <div className="sp-tile p-3.5 flex items-center gap-3">
              <Phone className="w-4 h-4 text-[var(--sp-purple)] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-[var(--sp-ink-secondary)]">Phone</p>
                <p className="text-xs font-semibold text-[var(--sp-ink)]">{student.phone}</p>
              </div>
            </div>
            <div className="sp-tile p-3.5 flex items-center gap-3">
              <Shield className="w-4 h-4 text-[var(--sp-purple)] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-[var(--sp-ink-secondary)]">Assigned TG</p>
                <p className="text-xs font-semibold text-[var(--sp-ink)] flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                  {student.tgName}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="xl:col-span-8">
          <ApplicationTable
            title="Gate Pass History"
            subtitle="Click any gate pass to inspect details or update approval"
            rows={rows}
            showStudentColumn={false}
            searchPlaceholder="Search reason, destination, or Pass ID..."
            emptyTitle="No gate passes yet"
            emptyDescription="This student has not submitted any gate pass applications."
          />
        </section>
      </div>
    </div>
  )
}
