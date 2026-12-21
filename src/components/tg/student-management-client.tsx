"use client"

import React, { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { approveStudent, declineStudent, blockStudent, unblockStudent } from "@/app/actions/tg"
import { StatCard, ConfirmationModal } from "@/components/portal"
import { AddStudentModal, type AddedStudentPayload } from "@/components/portal/add-student-modal"
import { Avatar } from "@/components/ui/avatar"
import { Users, UserCheck, UserX, Clock, Search, ShieldAlert, CheckCircle2, XCircle, UserPlus } from "lucide-react"

type Student = {
  id: string
  student_id: string
  department: string
  year: string
  status: string
  created_at: string
  full_name: string
  email: string
}

type TabKey = "all" | "pending" | "active" | "blocked"

function formatDate(dateString: string) {
  const d = new Date(dateString)
  if (Number.isNaN(d.getTime())) return dateString
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d)
}

function getStatusPill(status: string) {
  if (status === "APPROVED") {
    return {
      label: "Active",
      className: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
      dot: "bg-emerald-500",
    }
  }
  if (status === "UNDER_REVIEW") {
    return {
      label: "Pending",
      className: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
      dot: "bg-amber-500",
    }
  }
  if (status === "BLOCKED") {
    return {
      label: "Blocked",
      className: "bg-red-500/12 text-red-700 dark:text-red-300",
      dot: "bg-red-500",
    }
  }
  return {
    label: status,
    className: "bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink-secondary)]",
    dot: "bg-zinc-400",
  }
}

export function StudentManagementClient({ initialStudents }: { initialStudents: Student[] }) {
  const router = useRouter()
  const [students, setStudents] = useState<Student[]>(initialStudents)
  const [activeTab, setActiveTab] = useState<TabKey>("all")
  const [query, setQuery] = useState("")
  const [isProcessing, setIsProcessing] = useState<string | null>(null)
  const [blockTarget, setBlockTarget] = useState<Student | null>(null)
  const [addOpen, setAddOpen] = useState(false)

  const handleStudentAdded = (added: AddedStudentPayload) => {
    setStudents((prev) => [
      {
        id: added.id,
        student_id: added.student_id,
        department: added.department,
        year: added.year,
        status: added.status,
        created_at: added.created_at,
        full_name: added.full_name,
        email: added.email,
      },
      ...prev,
    ])
  }

  const pending = students.filter((s) => s.status === "UNDER_REVIEW")
  const active = students.filter((s) => s.status === "APPROVED")
  const blocked = students.filter((s) => s.status === "BLOCKED")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students
      .filter((s) => {
        if (activeTab === "pending") return s.status === "UNDER_REVIEW"
        if (activeTab === "active") return s.status === "APPROVED"
        if (activeTab === "blocked") return s.status === "BLOCKED"
        return true
      })
      .filter((s) => {
        if (!q) return true
        return (
          s.full_name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.student_id.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q)
        )
      })
  }, [students, activeTab, query])

  const executeAction = async (
    studentId: string,
    action: "approve" | "decline" | "block" | "unblock"
  ) => {
    setIsProcessing(studentId)
    try {
      if (action === "approve") {
        await approveStudent(studentId)
        setStudents((prev) =>
          prev.map((s) => (s.id === studentId ? { ...s, status: "APPROVED" } : s))
        )
      } else if (action === "decline") {
        await declineStudent(studentId)
        setStudents((prev) =>
          prev.map((s) => (s.id === studentId ? { ...s, status: "DECLINED" } : s))
        )
      } else if (action === "block") {
        await blockStudent(studentId)
        setStudents((prev) =>
          prev.map((s) => (s.id === studentId ? { ...s, status: "BLOCKED" } : s))
        )
        setBlockTarget(null)
      } else if (action === "unblock") {
        await unblockStudent(studentId)
        setStudents((prev) =>
          prev.map((s) => (s.id === studentId ? { ...s, status: "APPROVED" } : s))
        )
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsProcessing(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* 4 Bento KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={students.length}
          subtitle="Assigned to you"
          icon={<Users className="w-4 h-4" />}
          staggerIndex={0}
        />
        <StatCard
          title="Active Students"
          value={active.length}
          subtitle="Portal access enabled"
          variant="hero"
          icon={<UserCheck className="w-4 h-4" />}
          staggerIndex={1}
        />
        <StatCard
          title="Pending Approval"
          value={pending.length}
          subtitle="Awaiting verification"
          icon={<Clock className="w-4 h-4" />}
          staggerIndex={2}
        />
        <StatCard
          title="Blocked Students"
          value={blocked.length}
          subtitle="Access suspended"
          icon={<UserX className="w-4 h-4" />}
          staggerIndex={3}
        />
      </div>

      {/* Main Student Directory Card */}
      <section className="sp-card sp-enter sp-delay-2 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Pill Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "all", label: `All (${students.length})` },
                { key: "active", label: `Active (${active.length})` },
                { key: "pending", label: `Pending (${pending.length})` },
                { key: "blocked", label: `Blocked (${blocked.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`sp-press px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.key
                    ? "bg-[var(--sp-black)] text-white dark:bg-[var(--sp-lavender)] dark:text-black"
                    : "bg-[var(--sp-gray)] dark:bg-white/5 text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Add Student */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[var(--sp-ink-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.7}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search student, ID, email..."
                className="w-full h-10 pl-10 pr-4 rounded-full bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] text-sm text-[var(--sp-ink)] placeholder:text-[var(--sp-ink-secondary)] focus:outline-none focus:border-[var(--sp-purple)]"
              />
            </div>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="sp-press inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Student
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--sp-hairline-strong)] py-12 px-4 text-center">
            <p className="text-sm font-semibold text-[var(--sp-ink)]">No students found</p>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
              {query
                ? "Try clearing your search query."
                : "No student records match the selected category."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[520px] overflow-y-auto pr-1">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[var(--sp-white)]">
                <tr className="sp-table-head text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-ink-secondary)]">
                  <th className="py-3 px-4 rounded-l-xl">Student</th>
                  <th className="py-3 px-4">Student ID</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Year</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4 rounded-r-xl text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-hairline)] text-sm">
                {filtered.map((s, idx) => {
                  const pill = getStatusPill(s.status)
                  const busy = isProcessing === s.id
                  return (
                    <tr
                      key={s.id}
                      onClick={() => router.push(`/tg/students/${s.id}`)}
                      className="sp-table-row sp-stagger transition-colors cursor-pointer"
                      style={{ "--stagger-index": Math.min(idx, 10) } as React.CSSProperties}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={s.full_name}
                            size="sm"
                            className="w-9 h-9 rounded-full !bg-none !bg-[var(--sp-black)] dark:!bg-[var(--sp-lavender)] !text-white dark:!text-black !border-0 text-xs font-semibold shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--sp-ink)] truncate">
                              {s.full_name}
                            </p>
                            <p className="text-xs text-[var(--sp-ink-secondary)] truncate">
                              {s.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[var(--sp-ink)] whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-1 rounded-lg bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] font-medium">
                          {s.student_id}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[var(--sp-ink)]">
                        {s.department}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[var(--sp-ink-secondary)] whitespace-nowrap">
                        {s.year} Year
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${pill.className}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${pill.dot}`} />
                          {pill.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[var(--sp-ink-secondary)] whitespace-nowrap">
                        {formatDate(s.created_at)}
                      </td>
                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-2">
                          {s.status === "UNDER_REVIEW" && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => executeAction(s.id, "approve")}
                                className="sp-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => executeAction(s.id, "decline")}
                                className="sp-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Decline
                              </button>
                            </>
                          )}
                          {s.status === "APPROVED" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setBlockTarget(s)}
                              className="sp-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Block
                            </button>
                          )}
                          {s.status === "BLOCKED" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => executeAction(s.id, "unblock")}
                              className="sp-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Unblock
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AddStudentModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdded={handleStudentAdded}
      />

      <ConfirmationModal
        open={blockTarget !== null}
        title="Block Student Access"
        description={
          blockTarget
            ? `Block ${blockTarget.full_name} (${blockTarget.student_id})? They will immediately lose access to the Student Portal.`
            : ""
        }
        confirmLabel="Block Student"
        variant="danger"
        remarkLabel="Note (Optional)"
        remarkPlaceholder="Add internal note..."
        isLoading={blockTarget !== null && isProcessing === blockTarget.id}
        onConfirm={() => {
          if (blockTarget) executeAction(blockTarget.id, "block")
        }}
        onClose={() => setBlockTarget(null)}
      />
    </div>
  )
}
