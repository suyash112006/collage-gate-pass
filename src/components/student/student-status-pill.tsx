import React from "react"
import { StatusBadge } from "@/components/portal/status-badge"

interface StudentStatusPillProps {
  status: string
  className?: string
  showDotOnly?: boolean
}

export function StudentStatusPill({
  status,
  className,
  showDotOnly = false,
}: StudentStatusPillProps) {
  return <StatusBadge status={status} className={className} showDotOnly={showDotOnly} />
}
