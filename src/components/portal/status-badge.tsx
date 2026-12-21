import React from "react"
import { cn } from "@/lib/utils"
import { getGatePassStatusMeta } from "@/lib/gate-pass-status"

interface PortalStatusBadgeProps {
  status: string | null | undefined
  className?: string
  showDotOnly?: boolean
}

export function StatusBadge({
  status,
  className,
  showDotOnly = false,
}: PortalStatusBadgeProps) {
  const meta = getGatePassStatusMeta(status)

  if (showDotOnly) {
    return (
      <span className={cn("inline-flex items-center gap-2 text-xs font-medium", meta.text, className)}>
        <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", meta.dot)} />
        <span>{meta.label}</span>
      </span>
    )
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium shrink-0 whitespace-nowrap",
        meta.bg,
        meta.text,
        className
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", meta.dot)} />
      <span>{meta.label}</span>
    </span>
  )
}
