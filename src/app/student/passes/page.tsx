import { getStudentGatePasses } from "@/app/actions/gate-pass"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { StudentPassesClient } from "./student-passes-client"
import { ErrorState } from "@/components/ui/error-state"
import Link from "next/link"
import { FilePlus } from "lucide-react"

type GatePass = {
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
  created_at: string
}

export default async function StudentPassHistoryPage() {
  const result = await getStudentGatePasses()

  let passes: GatePass[] = []
  let errorMessage: string | null = null

  if (result.error) {
    errorMessage = result.error
  } else if (result.success && result.data) {
    passes = result.data as GatePass[]
  }

  return (
    <DashboardLayout userRole="STUDENT">
      <div className="space-y-4 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-[1.625rem] sm:text-[1.875rem] font-semibold tracking-tight text-[var(--sp-ink)] leading-tight">
              My passes
            </h1>
            <p className="mt-0.5 text-sm text-[var(--sp-ink-secondary)]">
              View, search, filter, and track all submitted gate pass requests
            </p>
          </div>
          <Link
            href="/student/create-pass"
            className="sp-cta-btn group inline-flex items-center justify-center gap-2.5 h-11 px-5 rounded-full text-white text-sm font-semibold shrink-0"
          >
            <span className="relative z-10 inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/18 ring-1 ring-inset ring-white/25 transition-transform duration-200 group-hover:scale-110">
              <FilePlus className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
            <span className="relative z-10">Apply pass</span>
          </Link>
        </div>

        {errorMessage ? (
          <ErrorState message={errorMessage} />
        ) : (
          <StudentPassesClient initialPasses={passes} />
        )}
      </div>
    </DashboardLayout>
  )
}
