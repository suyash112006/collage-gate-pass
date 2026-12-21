import { GuardLogsView } from "@/components/guard/guard-logs-view"
import type { GuardLogMode } from "@/components/guard/guard-logs-client"

export default async function GuardHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const sp = await searchParams
  const raw = (sp?.status || "all").toLowerCase()
  const mode: GuardLogMode =
    raw === "exits" || raw === "returns" ? raw : "all"

  return <GuardLogsView mode={mode} />
}
