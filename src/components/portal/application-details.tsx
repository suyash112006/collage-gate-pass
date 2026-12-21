import React from "react"
import { ArrowRight, Calendar, Clock, MapPin, FileText, MessageSquare, User } from "lucide-react"
import { cn } from "@/lib/utils"
import { Avatar } from "@/components/ui/avatar"
import { StatusBadge } from "./status-badge"
import { ApprovalTimeline } from "./approval-timeline"

export interface ApplicationDetailsData {
  id: string
  passCode?: string
  status: string
  reason: string
  destination: string
  passDate: string
  returnDate?: string
  leavingTime: string
  expectedReturnTime: string
  additionalInfo?: string | null
  tgName?: string | null
  tgRemark?: string | null
  hodRemark?: string | null
  createdAt?: string
  tgReviewedAt?: string | null
  hodReviewedAt?: string | null
  qrGeneratedAt?: string | null
  entryAt?: string | null
  returnAt?: string | null
  student: {
    name: string
    studentId?: string
    rollNo?: string
    department?: string
    year?: string
    division?: string
    phone?: string
  }
}

function formatDate(dateString: string) {
  if (!dateString) return "—"
  const d = new Date(dateString)
  if (Number.isNaN(d.getTime())) return dateString
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d)
}

function formatTime(timeString: string) {
  if (!timeString) return "—"
  const [hours, minutes] = timeString.split(":")
  const h = parseInt(hours, 10)
  const m = parseInt(minutes, 10)
  if (Number.isNaN(h) || Number.isNaN(m)) return timeString
  const period = h >= 12 ? "PM" : "AM"
  const hr = h % 12 === 0 ? 12 : h % 12
  return `${hr}:${String(m).padStart(2, "0")} ${period}`
}

export function ApplicationDetails({
  data,
  actions,
  className,
}: {
  data: ApplicationDetailsData
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("space-y-5", className)}>
      {/* Timeline */}
      <ApprovalTimeline
        status={data.status}
        createdAt={data.createdAt}
        tgReviewedAt={data.tgReviewedAt}
        hodReviewedAt={data.hodReviewedAt}
        qrGeneratedAt={data.qrGeneratedAt}
        entryAt={data.entryAt}
        returnAt={data.returnAt}
      />

      {/* Two-Column Bento Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Applicant Bento Card */}
        <div className="sp-card sp-enter sp-delay-1 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-xs font-semibold text-[var(--sp-ink)]">
              <User className="w-3.5 h-3.5 text-[var(--sp-purple)]" />
              Applicant
            </span>
            <StatusBadge status={data.status} />
          </div>

          <div className="flex items-center gap-3.5">
            <Avatar
              name={data.student.name}
              size="md"
              className="w-12 h-12 rounded-full !bg-none !bg-[var(--sp-black)] dark:!bg-[var(--sp-lavender)] !text-white dark:!text-black !border-0 text-sm font-semibold shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-[var(--sp-ink)] truncate">
                {data.student.name}
              </h3>
              <p className="text-xs text-[var(--sp-ink-secondary)]">
                {data.student.department || "Department N/A"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[var(--sp-hairline)] text-sm">
            <div>
              <p className="text-xs text-[var(--sp-ink-secondary)]">Student ID</p>
              <p className="font-mono font-semibold text-[var(--sp-ink)] mt-0.5">
                {data.student.studentId || "N/A"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--sp-ink-secondary)]">Roll number</p>
              <p className="font-mono font-semibold text-[var(--sp-ink)] mt-0.5">
                {data.student.rollNo || "N/A"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--sp-ink-secondary)]">Year / division</p>
              <p className="font-semibold text-[var(--sp-ink)] mt-0.5">
                {data.student.year ? `${data.student.year} Yr · Div ${data.student.division || "-"}` : "N/A"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--sp-ink-secondary)]">Phone</p>
              <p className="font-semibold text-[var(--sp-ink)] mt-0.5">
                {data.student.phone || "Not provided"}
              </p>
            </div>
          </div>
        </div>

        {/* Gate Pass Info Bento Card */}
        <div className="sp-card sp-enter sp-delay-2 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-xs font-semibold text-[var(--sp-ink)]">
              <FileText className="w-3.5 h-3.5 text-[var(--sp-purple)]" />
              Gate Pass Details
            </span>
            <span className="font-mono text-xs font-semibold text-[var(--sp-ink-secondary)]">
              {data.passCode || data.id.slice(0, 12)}
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <span className="text-xs text-[var(--sp-ink-secondary)] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Reason
              </span>
              <span className="text-sm font-semibold text-[var(--sp-ink)] text-right">
                {data.reason}
              </span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span className="text-xs text-[var(--sp-ink-secondary)] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Destination
              </span>
              <span className="text-sm font-semibold text-[var(--sp-ink)] text-right">
                {data.destination}
              </span>
            </div>
            {data.tgName && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-xs text-[var(--sp-ink-secondary)]">Teacher Guardian</span>
                <span className="text-sm font-semibold text-[var(--sp-ink)] text-right">
                  {data.tgName}
                </span>
              </div>
            )}
          </div>

          {/* Exit and Return Schedule Tile */}
          <div className="sp-tile p-4">
            <p className="text-[11px] font-medium text-[var(--sp-ink-secondary)] mb-2.5">
              Exit and return schedule
            </p>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[var(--sp-ink-secondary)] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[var(--sp-purple)]" /> Leaving
                </p>
                <p className="text-lg font-bold text-[var(--sp-ink)] tabular-nums mt-0.5">
                  {formatTime(data.leavingTime)}
                </p>
                <p className="text-[11px] text-[var(--sp-ink-secondary)] flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3 h-3" /> {formatDate(data.passDate)}
                </p>
              </div>

              <div className="flex-1 flex items-center gap-2 px-1">
                <span className="w-2 h-2 rounded-full bg-[var(--sp-purple)] shrink-0" />
                <span className="flex-1 border-t border-dashed border-[var(--sp-hairline-strong)]" />
                <ArrowRight className="w-3.5 h-3.5 text-[var(--sp-purple)] shrink-0" />
                <span className="flex-1 border-t border-dashed border-[var(--sp-hairline-strong)]" />
                <span className="w-2 h-2 rounded-full bg-[var(--sp-ink)] shrink-0" />
              </div>

              <div className="text-right">
                <p className="text-xs text-[var(--sp-ink-secondary)] flex items-center justify-end gap-1">
                  <Clock className="w-3.5 h-3.5 text-[var(--sp-ink)]" /> Expected return
                </p>
                <p className="text-lg font-bold text-[var(--sp-ink)] tabular-nums mt-0.5">
                  {formatTime(data.expectedReturnTime)}
                </p>
                <p className="text-[11px] text-[var(--sp-ink-secondary)] flex items-center justify-end gap-1 mt-0.5">
                  <Calendar className="w-3 h-3" /> {formatDate(data.returnDate || data.passDate)}
                </p>
              </div>
            </div>
          </div>

          {data.additionalInfo && (
            <div className="rounded-xl bg-[var(--sp-gray)] dark:bg-white/5 border border-[var(--sp-hairline)] p-3 text-xs text-[var(--sp-ink)]">
              <span className="font-semibold flex items-center gap-1.5 text-[var(--sp-ink-secondary)] mb-1">
                <MessageSquare className="w-3.5 h-3.5" /> Additional notes
              </span>
              {data.additionalInfo}
            </div>
          )}
        </div>
      </div>

      {/* Remarks & Actions */}
      {(data.tgRemark || data.hodRemark || actions) && (
        <div className="sp-card sp-enter sp-delay-3 p-5 sm:p-6 space-y-4">
          {data.tgRemark && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3.5 text-sm">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1">
                TG Remarks
              </p>
              <p className="text-[var(--sp-ink)]">{data.tgRemark}</p>
            </div>
          )}
          {data.hodRemark && (
            <div className="rounded-xl bg-[var(--sp-purple-soft)] border border-[var(--sp-purple)]/20 p-3.5 text-sm">
              <p className="text-xs font-semibold text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] mb-1">
                HOD Remarks
              </p>
              <p className="text-[var(--sp-ink)]">{data.hodRemark}</p>
            </div>
          )}
          {actions}
        </div>
      )}
    </div>
  )
}
