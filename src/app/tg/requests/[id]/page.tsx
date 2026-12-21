import { getTgGatePassDetail } from "@/app/actions/gate-pass"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { ApplicationDetails, StatusBadge } from "@/components/portal"
import { ChevronLeft } from "lucide-react"
import Link from "next/link"
import { ReviewControls } from "@/components/gate-pass/review-controls"

type ProfileData = {
  full_name: string
  phone: string
}

type StudentData = {
  id: string
  student_id: string
  roll_no: string
  department: string
  year: string
  division: string
  profiles: ProfileData | ProfileData[] | null
}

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
  hod_remark?: string | null
  created_at: string
  tg_reviewed_at?: string | null
  hod_reviewed_at?: string | null
  qr_generated_at?: string | null
  entry_at?: string | null
  return_at?: string | null
  students: StudentData | StudentData[] | null
}

export default async function TgRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params
  const result = await getTgGatePassDetail(resolvedParams.id)

  if (result.error || !result.success || !result.data) {
    return (
      <DashboardLayout userRole="TG">
        <div className="space-y-5">
          <Link
            href="/tg/requests"
            className="inline-flex items-center text-sm font-semibold text-[var(--sp-purple)] hover:underline"
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back to Applications
          </Link>
          <div className="sp-card p-6 border-red-500/30">
            <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">
              Request Not Found
            </h3>
            <p className="mt-1 text-xs text-[var(--sp-ink-secondary)]">
              {result.error || "Gate pass request not found."}
            </p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const req = result.data as unknown as GatePassDetail
  const student = Array.isArray(req.students) ? req.students[0] : req.students
  const profile = student
    ? Array.isArray(student.profiles)
      ? student.profiles[0]
      : student.profiles
    : null

  return (
    <DashboardLayout userRole="TG">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              href="/tg/requests"
              className="inline-flex items-center text-sm font-semibold text-[var(--sp-purple)] hover:underline mb-2"
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Back to Applications
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--sp-ink)]">
              TG Application Review
            </h1>
            <p className="text-sm text-[var(--sp-ink-secondary)] mt-1">
              Verify student details and forward approved requests to the HOD.
            </p>
          </div>

          <StatusBadge status={req.status} />
        </div>

        <ApplicationDetails
          data={{
            id: req.id,
            passCode: req.id.slice(0, 8).toUpperCase(),
            status: req.status,
            reason: req.reason,
            destination: req.destination,
            passDate: req.pass_date,
            returnDate: req.return_date,
            leavingTime: req.leaving_time,
            expectedReturnTime: req.expected_return_time,
            additionalInfo: req.additional_info,
            tgRemark: req.tg_remark,
            hodRemark: req.hod_remark,
            createdAt: req.created_at,
            tgReviewedAt: req.tg_reviewed_at,
            hodReviewedAt: req.hod_reviewed_at,
            qrGeneratedAt: req.qr_generated_at,
            entryAt: req.entry_at,
            returnAt: req.return_at,
            student: {
              name: profile?.full_name || "Unknown Student",
              studentId: student?.student_id,
              rollNo: student?.roll_no,
              department: student?.department,
              year: student?.year,
              division: student?.division,
              phone: profile?.phone,
            },
          }}
          actions={<ReviewControls passId={req.id} initialStatus={req.status} />}
        />
      </div>
    </DashboardLayout>
  )
}
