import { TgRequestsView } from "@/components/tg/tg-requests-view"
import type { TgFilterMode } from "@/components/tg/tg-requests-client"

export default async function TgRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const sp = await searchParams
  const raw = (sp?.status || "all").toLowerCase()
  const mode: TgFilterMode =
    raw === "pending" || raw === "approved" || raw === "rejected" ? raw : "all"

  return <TgRequestsView mode={mode} />
}
