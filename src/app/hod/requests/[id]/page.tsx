import { getHodGatePassDetail } from "@/app/actions/hod"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { ApplicationDetails, StatusBadge } from "@/components/portal"
import { HodReviewControls } from "@/components/hod/hod-review-controls"
import { ChevronLeft } from "lucide-react"
import Link from "next/link"

type ProfileData = { full_name: string; phone?: string | null }
type StudentData = {
  student_id: string
  roll_no: string
  department: string
  year: string
  division: string
  profiles: ProfileData | ProfileData[] | null
}
type TgData = {
  teacher_id?: string
  department?: string
  profiles: ProfileData | ProfileData[] | null
}

type HodPassDetail = {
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
  tg_reviewed_at?: string | null
  hod_reviewed_at?: string | null
  qr_token?: string | null
  qr_generated_at?: string | null
  entry_at?: string | null
  return_at?: string | null
  created_at: string
  students: StudentData | StudentData[] | null
  tgs: TgData | TgData[] | null
}

export default async function HodRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const res = await getHodGatePassDetail(id)

  if (res.error || !res.data) {
    return (
      <DashboardLayout userRole="HOD">
        <div className="space-y-4">
          <Link
            href="/hod/pending"
            className="inline-flex items-center text-sm font-semibold text-[var(--sp-purple)] hover:underline"
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back to Pending Approvals
          </Link>
          <div className="sp-card p-6 border-red-500/30">
            <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">
              Application Not Found
            </h3>
            <p className="text-xs text-[var(--sp-ink-secondary)] mt-1">
              {res.error || "Could not locate gate pass."}
            </p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const req = res.data as unknown as HodPassDetail
  const stu = Array.isArray(req.students) ? req.students[0] : req.students
  const stuProf = stu
    ? Array.isArray(stu.profiles)
      ? stu.profiles[0]
      : stu.profiles
    : null
  const tg = Array.isArray(req.tgs) ? req.tgs[0] : req.tgs
  const tgProf = tg
    ? Array.isArray(tg.profiles)
      ? tg.profiles[0]
      : tg.profiles
    : null

  return (
    <DashboardLayout userRole="HOD">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              href="/hod/pending"
              className="inline-flex items-center text-sm font-semibold text-[var(--sp-purple)] hover:underline mb-2"
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Back to Pending Approvals
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--sp-ink)]">
              HOD Final Review
            </h1>
            <p className="text-sm text-[var(--sp-ink-secondary)] mt-1">
              Review TG approval details and issue a secure QR gate pass.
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
            tgName: tgProf?.full_name || "Assigned TG",
            tgRemark: req.tg_remark,
            hodRemark: req.hod_remark,
            createdAt: req.created_at,
            tgReviewedAt: req.tg_reviewed_at,
            hodReviewedAt: req.hod_reviewed_at,
            qrGeneratedAt: req.qr_generated_at,
            entryAt: req.entry_at,
            returnAt: req.return_at,
            student: {
              name: stuProf?.full_name || "Unknown Student",
              studentId: stu?.student_id,
              rollNo: stu?.roll_no,
              department: stu?.department,
              year: stu?.year,
              division: stu?.division,
              phone: stuProf?.phone || undefined,
            },
          }}
          actions={
            <HodReviewControls
              passId={req.id}
              initialStatus={req.status}
              qrToken={req.qr_token}
            />
          }
        />
      </div>
    </DashboardLayout>
  )
}
