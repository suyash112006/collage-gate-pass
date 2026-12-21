import { getStudentGatePassDetail } from "@/app/actions/gate-pass"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { StudentStatusPill } from "@/components/student/student-status-pill"
import { ErrorState } from "@/components/ui/error-state"
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  Clock,
  FileText,
  Info,
  MapPin,
  MessageSquare,
  User,
  XCircle,
} from "lucide-react"
import Link from "next/link"
import { GatePassQrTrigger } from "@/components/student/gate-pass-qr-trigger"
import { getGatePassStatusMeta, isQrReadyStatus } from "@/lib/gate-pass-status"

type GatePassDetail = {
  id: string
  reason: string
  destination: string
  pass_date: string
  return_date: string
  leaving_time: string
  expected_return_time: string
  additional_info: string | null
  status: string
  tg_remark: string | null
  hod_remark: string | null
  tg_reviewed_at: string | null
  hod_reviewed_at: string | null
  qr_token: string | null
  created_at: string
  tgs:
    | {
        profiles: { full_name: string } | { full_name: string }[] | null
      }
    | {
        profiles: { full_name: string } | { full_name: string }[] | null
      }[]
    | null
  hods:
    | {
        profiles: { full_name: string } | { full_name: string }[] | null
      }
    | {
        profiles: { full_name: string } | { full_name: string }[] | null
      }[]
    | null
}

function formatDate(dateString: string) {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date)
}

function formatTime(timeString: string) {
  if (!timeString) return ""
  const [hours, minutes] = timeString.split(":")
  const date = new Date()
  date.setHours(parseInt(hours, 10) || 0)
  date.setMinutes(parseInt(minutes, 10) || 0)
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date)
}

function formatDuration(
  passDate: string,
  leavingTime: string,
  returnDate: string,
  returnTime: string
) {
  const start = new Date(`${passDate}T${leavingTime.slice(0, 5)}:00`)
  const end = new Date(`${returnDate}T${returnTime.slice(0, 5)}:00`)
  const diffMin = Math.round((end.getTime() - start.getTime()) / 60000)
  if (!Number.isFinite(diffMin) || diffMin <= 0) return null
  const days = Math.floor(diffMin / 1440)
  const hours = Math.floor((diffMin % 1440) / 60)
  const mins = diffMin % 60
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`
  if (hours > 0) return `${hours}h`
  return `${mins}m`
}

export default async function StudentRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params
  const result = await getStudentGatePassDetail(resolvedParams.id)

  if (result.error || !result.success || !result.data) {
    return (
      <DashboardLayout userRole="STUDENT">
        <div className="space-y-4 w-full">
          <Link
            href="/student/passes"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline)] text-xs font-medium text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Back to my passes
          </Link>
          <ErrorState
            title="Request not found"
            message={result.error || "Gate pass request not found."}
          />
        </div>
      </DashboardLayout>
    )
  }

  const req = result.data as unknown as GatePassDetail
  const tgData = Array.isArray(req.tgs) ? req.tgs[0] : req.tgs
  const tgProfile = tgData
    ? Array.isArray(tgData.profiles)
      ? tgData.profiles[0]
      : tgData.profiles
    : null
  const tgName = tgProfile?.full_name || "Assigned Teacher Guardian"
  const hodData = Array.isArray(req.hods) ? req.hods[0] : req.hods
  const hodProfile = hodData
    ? Array.isArray(hodData.profiles)
      ? hodData.profiles[0]
      : hodData.profiles
    : null
  const hodName = hodProfile?.full_name || "Head of Department"
  const passCode = `GP_${req.id.slice(-6).toUpperCase()}`
  const statusMeta = getGatePassStatusMeta(req.status)
  const isApproved = isQrReadyStatus(req.status)
  const isDeclined = statusMeta.category === "rejected"
  const isTgRejected = req.status === "TG_REJECTED" || req.status === "declined"
  const isHodRejected = req.status === "HOD_REJECTED"
  const isTgDone =
    req.status === "TG_APPROVED" ||
    req.status === "PENDING_HOD" ||
    isApproved ||
    isHodRejected ||
    isTgRejected
  const isPendingHod = req.status === "TG_APPROVED" || req.status === "PENDING_HOD"
  const isHodDone = isApproved || isHodRejected
  const qrPayload = req.qr_token || `GUARDIAN:${passCode}|${req.pass_date}|${req.leaving_time}-${req.expected_return_time}`
  const durationLabel = formatDuration(
    req.pass_date,
    req.leaving_time,
    req.return_date,
    req.expected_return_time
  )

  return (
    <DashboardLayout userRole="STUDENT">
      <div className="space-y-4 w-full">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <Link
              href="/student/passes"
              className="sp-press inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline)] text-xs font-medium text-[var(--sp-ink-secondary)] hover:text-[var(--sp-ink)] mb-2.5 transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
              Back to my passes
            </Link>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
                Gate pass details
              </h1>
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] font-mono text-xs font-semibold text-[var(--sp-ink-secondary)] tabular-nums">
                {passCode}
              </span>
            </div>
          </div>

          <StudentStatusPill status={req.status} className="px-4 py-2 text-xs font-semibold" />
        </div>

        {/* Full-Width Bento Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          {/* Left Column (7 cols): Request Information + Schedule Timeline */}
          <section className="xl:col-span-7 sp-card p-6 flex flex-col justify-between gap-5 sp-enter sp-delay-1">
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3.5 border-b border-[var(--sp-hairline)]">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                    <FileText className="w-4 h-4" strokeWidth={1.8} />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-[var(--sp-ink)] leading-tight">
                      Request information
                    </h2>
                    <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                      Submitted {formatDate(req.created_at)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Reason + Destination highlight tiles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sp-tile p-4">
                  <span className="text-[11px] font-medium text-[var(--sp-ink-secondary)] inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[var(--sp-purple)]" strokeWidth={1.75} />
                    Reason
                  </span>
                  <p className="text-base font-semibold text-[var(--sp-ink)] mt-1.5">
                    {req.reason}
                  </p>
                </div>

                <div className="sp-tile p-4">
                  <span className="text-[11px] font-medium text-[var(--sp-ink-secondary)] inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[var(--sp-purple)]" strokeWidth={1.75} />
                    Destination
                  </span>
                  <p className="text-base font-semibold text-[var(--sp-ink)] mt-1.5">
                    {req.destination}
                  </p>
                </div>
              </div>

              {/* Boarding-Pass Schedule Timeline */}
              <div className="sp-tile p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <span className="text-[11px] font-semibold text-[var(--sp-ink-secondary)]">
                    Exit and return schedule
                  </span>
                  {durationLabel && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)] text-[11px] font-semibold tabular-nums">
                      {durationLabel} duration
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Leaving Card */}
                  <div className="rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] px-4 py-3 min-w-[148px]">
                    <p className="text-[11px] font-medium text-[var(--sp-ink-secondary)] inline-flex items-center gap-1.5">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                        <Clock className="w-3 h-3" strokeWidth={2} />
                      </span>
                      Leaving
                    </p>
                    <p className="text-xl font-semibold text-[var(--sp-ink)] tabular-nums mt-1.5 leading-none">
                      {formatTime(req.leaving_time)}
                    </p>
                    <p className="text-[11px] text-[var(--sp-ink-secondary)] inline-flex items-center gap-1 mt-1.5 tabular-nums">
                      <Calendar className="w-3 h-3" strokeWidth={1.75} />
                      {formatDate(req.pass_date)}
                    </p>
                  </div>

                  {/* Animated Route Track */}
                  <div className="hidden sm:flex flex-1 flex-col items-center gap-1.5 px-1">
                    {durationLabel && (
                      <span className="text-[10px] font-mono font-semibold text-[var(--sp-ink-muted)] tabular-nums sp-step-pop" style={{ animationDelay: "360ms" }}>
                        {durationLabel}
                      </span>
                    )}
                    <div className="w-full flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full bg-[var(--sp-purple)] ring-4 ring-[var(--sp-purple-soft)] shrink-0 sp-step-pop"
                        style={{ animationDelay: "120ms" }}
                      />
                      <div
                        className="flex-1 border-t-2 border-dashed border-[var(--sp-purple)]/40 sp-line-draw"
                        style={{ animationDelay: "220ms" }}
                      />
                      <span
                        className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] text-[var(--sp-purple)] shadow-xs shrink-0 sp-arrow-glide"
                        style={{ animationDelay: "400ms" }}
                      >
                        <ArrowRight className="w-4 h-4" strokeWidth={2} />
                      </span>
                      <div
                        className="flex-1 border-t-2 border-dashed border-[var(--sp-hairline-strong)] sp-line-draw"
                        style={{ animationDelay: "520ms" }}
                      />
                      <span
                        className="w-3 h-3 rounded-full bg-[var(--sp-ink)] ring-4 ring-[var(--sp-ink)]/10 shrink-0 sp-step-pop"
                        style={{ animationDelay: "680ms" }}
                      />
                    </div>
                  </div>

                  {/* Expected Return Card */}
                  <div className="rounded-2xl bg-[var(--sp-white)] border border-[var(--sp-hairline)] px-4 py-3 min-w-[156px]">
                    <p className="text-[11px] font-medium text-[var(--sp-ink-secondary)] flex items-center gap-1.5">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink)] shrink-0">
                        <Clock className="w-3 h-3" strokeWidth={2} />
                      </span>
                      Expected return
                    </p>
                    <p className="text-xl font-semibold text-[var(--sp-ink)] tabular-nums mt-1.5 leading-none">
                      {formatTime(req.expected_return_time)}
                    </p>
                    <p className="text-[11px] text-[var(--sp-ink-secondary)] flex items-center gap-1.5 mt-1.5 tabular-nums">
                      <Calendar className="w-3 h-3 shrink-0" strokeWidth={1.75} />
                      {formatDate(req.return_date)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Notes */}
            <div className="sp-tile p-4">
              <p className="text-[11px] font-medium text-[var(--sp-ink-secondary)] inline-flex items-center gap-1.5 mb-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[var(--sp-purple)]" strokeWidth={1.75} />
                Additional notes
              </p>
              <p className="text-sm text-[var(--sp-ink)] leading-relaxed">
                {req.additional_info || "No additional notes provided."}
              </p>
            </div>
          </section>

          {/* Right Column (5 cols): Approval Progress Timeline + Remark + QR (when approved) */}
          <section className="xl:col-span-5 sp-card p-6 flex flex-col justify-between gap-5 sp-enter sp-delay-2">
            <div className="space-y-5">
              <div className="flex items-center gap-2.5 pb-3.5 border-b border-[var(--sp-hairline)]">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--sp-purple-soft)] text-[var(--sp-purple)]">
                  <Info className="w-4 h-4" strokeWidth={1.8} />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-[var(--sp-ink)] leading-tight">
                    Approval status
                  </h2>
                  <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5">
                    Live request progress
                  </p>
                </div>
              </div>

              {/* 3-Step Approval Timeline — sequential draw choreography */}
              <div className="sp-tile p-4">
                <div className="flex items-center justify-between gap-2">
                  {/* Step 1: Submitted */}
                  <div className="flex flex-col items-center gap-1.5 text-center">
                    <span
                      className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[var(--sp-purple)] text-white sp-step-pop"
                      style={{ animationDelay: "60ms" }}
                    >
                      <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--sp-ink)]">Submitted</span>
                  </div>

                  <div
                    className="flex-1 h-0.5 bg-[var(--sp-purple)] rounded-full -mt-5 sp-line-draw"
                    style={{ animationDelay: "220ms" }}
                  />

                  {/* Step 2: TG Review */}
                  <div className="flex flex-col items-center gap-1.5 text-center">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full sp-step-pop ${
                        isTgRejected
                          ? "bg-red-500 text-white"
                          : isTgDone
                          ? "bg-[var(--sp-purple)] text-white"
                          : "bg-[var(--sp-black)] text-white dark:bg-[var(--sp-lavender)] dark:text-black"
                      }`}
                      style={{ animationDelay: "360ms" }}
                    >
                      {isTgRejected ? (
                        <XCircle className="w-4 h-4" strokeWidth={2} />
                      ) : isTgDone ? (
                        <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                      ) : (
                        <Clock className="w-4 h-4" strokeWidth={2} />
                      )}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--sp-ink)]">TG review</span>
                  </div>

                  <div
                    className={`flex-1 h-0.5 rounded-full -mt-5 sp-line-draw ${
                      isTgRejected
                        ? "bg-red-500"
                        : isTgDone
                        ? "bg-[var(--sp-purple)]"
                        : "bg-[var(--sp-hairline-strong)]"
                    }`}
                    style={{ animationDelay: "500ms" }}
                  />

                  {/* Step 3: HOD Review */}
                  <div className="flex flex-col items-center gap-1.5 text-center">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full sp-step-pop ${
                        isHodRejected
                          ? "bg-red-500 text-white"
                          : isApproved
                          ? "bg-[var(--sp-purple)] text-white"
                          : isPendingHod
                          ? "bg-[var(--sp-black)] text-white dark:bg-[var(--sp-lavender)] dark:text-black"
                          : "bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] text-[var(--sp-ink-muted)]"
                      }`}
                      style={{ animationDelay: "640ms" }}
                    >
                      {isHodRejected ? (
                        <XCircle className="w-4 h-4" strokeWidth={2} />
                      ) : isApproved ? (
                        <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                      ) : (
                        <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                      )}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--sp-ink)]">HOD review</span>
                  </div>

                  <div
                    className={`flex-1 h-0.5 rounded-full -mt-5 sp-line-draw ${
                      isApproved
                        ? "bg-[var(--sp-purple)]"
                        : isDeclined
                        ? "bg-red-500"
                        : "bg-[var(--sp-hairline-strong)]"
                    }`}
                    style={{ animationDelay: "780ms" }}
                  />

                  {/* Step 4: Decision */}
                  <div className="flex flex-col items-center gap-1.5 text-center">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full sp-step-pop ${
                        isApproved
                          ? "bg-emerald-500 text-white"
                          : isDeclined
                          ? "bg-red-500 text-white"
                          : "bg-[var(--sp-white)] border border-[var(--sp-hairline-strong)] text-[var(--sp-ink-muted)]"
                      }`}
                      style={{ animationDelay: "920ms" }}
                    >
                      {isApproved ? (
                        <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                      ) : isDeclined ? (
                        <XCircle className="w-4 h-4" strokeWidth={2} />
                      ) : (
                        <Clock className="w-3.5 h-3.5" strokeWidth={2} />
                      )}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--sp-ink)]">
                      {isApproved ? "QR issued" : isDeclined ? "Rejected" : "Decision"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Reviewing Authorities */}
              <div className="sp-tile p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sp-white)] border border-[var(--sp-hairline)] text-[var(--sp-ink)] shrink-0">
                    <User className="w-4 h-4" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[var(--sp-ink-secondary)]">
                      {isPendingHod || isHodDone ? "TG & HOD review" : "Reviewing authority"}
                    </p>
                    <p className="text-sm font-semibold text-[var(--sp-ink)] truncate">
                      {isPendingHod || isHodDone ? `${tgName} · ${hodName}` : tgName}
                    </p>
                  </div>
                </div>
                <StudentStatusPill status={req.status} showDotOnly />
              </div>

              {/* TG & HOD Remarks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sp-tile p-4">
                  <p className="text-[11px] font-medium text-[var(--sp-ink-secondary)] mb-1">
                    Teacher Guardian remark
                  </p>
                  <p className="text-sm text-[var(--sp-ink)] leading-relaxed">
                    {req.tg_remark || "No remark yet"}
                  </p>
                </div>
                <div className="sp-tile p-4">
                  <p className="text-[11px] font-medium text-[var(--sp-ink-secondary)] mb-1">
                    HOD remark
                  </p>
                  <p className="text-sm text-[var(--sp-ink)] leading-relaxed">
                    {req.hod_remark || (isPendingHod ? "Awaiting HOD review" : "No remark yet")}
                  </p>
                </div>
              </div>
            </div>

            {isApproved ? (
              <GatePassQrTrigger
                qrPayload={qrPayload}
                passCode={passCode}
                destination={req.destination}
                dateLabel={formatDate(req.pass_date)}
                timeLabel={`${formatTime(req.leaving_time)} to ${formatTime(req.expected_return_time)}`}
              />
            ) : (
              <div className="rounded-2xl bg-[var(--sp-purple-soft)] p-4 text-xs text-[var(--sp-ink)] leading-relaxed">
                You receive an in-app and push notification as soon as your Teacher Guardian updates this request.
              </div>
            )}
          </section>
        </div>
      </div>
    </DashboardLayout>
  )
}
