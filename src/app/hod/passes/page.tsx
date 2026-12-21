import { HodPassesView } from "@/components/hod/hod-passes-view"
import type { HodFilterMode } from "@/components/hod/hod-passes-client"

export default async function HodAllPassesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const sp = await searchParams
  const raw = (sp?.status || "all").toLowerCase()
  const mode: HodFilterMode =
    raw === "pending" || raw === "approved" || raw === "rejected" ? raw : "all"

  return <HodPassesView mode={mode} />
}
