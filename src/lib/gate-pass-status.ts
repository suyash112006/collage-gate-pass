export type GatePassWorkflowStatus =
  | "PENDING_TG"
  | "TG_APPROVED"
  | "TG_REJECTED"
  | "PENDING_HOD"
  | "HOD_APPROVED"
  | "HOD_REJECTED"
  | "QR_GENERATED"
  | "ENTRY_APPROVED"
  | "OUTSIDE_CAMPUS"
  | "RETURN_APPROVED"
  | "COMPLETED"
  | "EXPIRED"

export type PortalRole = "STUDENT" | "TG" | "HOD" | "GUARD"

export interface StatusMeta {
  code: GatePassWorkflowStatus | "LEGACY_APPROVED" | "LEGACY_DECLINED"
  label: string
  shortLabel: string
  dot: string
  text: string
  bg: string
  category: "pending" | "approved" | "rejected" | "active" | "completed"
}

const STATUS_META_MAP: Record<GatePassWorkflowStatus, StatusMeta> = {
  PENDING_TG: {
    code: "PENDING_TG",
    label: "Pending TG",
    shortLabel: "Pending TG",
    dot: "bg-[var(--sp-ink)]",
    text: "text-[var(--sp-ink)]",
    bg: "bg-[var(--sp-gray)] dark:bg-white/10",
    category: "pending",
  },
  TG_APPROVED: {
    code: "TG_APPROVED",
    label: "TG Approved",
    shortLabel: "TG Approved",
    dot: "bg-[var(--sp-purple)]",
    text: "text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]",
    bg: "bg-[var(--sp-purple-soft)]",
    category: "pending",
  },
  TG_REJECTED: {
    code: "TG_REJECTED",
    label: "TG Rejected",
    shortLabel: "TG Rejected",
    dot: "bg-red-600 dark:bg-red-400",
    text: "text-red-700 dark:text-red-300",
    bg: "bg-red-500/10",
    category: "rejected",
  },
  PENDING_HOD: {
    code: "PENDING_HOD",
    label: "Pending HOD",
    shortLabel: "Pending HOD",
    dot: "bg-amber-500 dark:bg-amber-400",
    text: "text-amber-700 dark:text-amber-300",
    bg: "bg-amber-500/10",
    category: "pending",
  },
  HOD_APPROVED: {
    code: "HOD_APPROVED",
    label: "HOD Approved",
    shortLabel: "HOD Approved",
    dot: "bg-[var(--sp-purple)]",
    text: "text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]",
    bg: "bg-[var(--sp-purple-soft)]",
    category: "approved",
  },
  HOD_REJECTED: {
    code: "HOD_REJECTED",
    label: "HOD Rejected",
    shortLabel: "HOD Rejected",
    dot: "bg-red-600 dark:bg-red-400",
    text: "text-red-700 dark:text-red-300",
    bg: "bg-red-500/10",
    category: "rejected",
  },
  QR_GENERATED: {
    code: "QR_GENERATED",
    label: "QR Active",
    shortLabel: "QR Active",
    dot: "bg-emerald-500 dark:bg-emerald-400",
    text: "text-emerald-700 dark:text-emerald-300",
    bg: "bg-emerald-500/10",
    category: "active",
  },
  ENTRY_APPROVED: {
    code: "ENTRY_APPROVED",
    label: "Entry Approved",
    shortLabel: "Entry OK",
    dot: "bg-emerald-500 dark:bg-emerald-400",
    text: "text-emerald-700 dark:text-emerald-300",
    bg: "bg-emerald-500/10",
    category: "active",
  },
  OUTSIDE_CAMPUS: {
    code: "OUTSIDE_CAMPUS",
    label: "Outside Campus",
    shortLabel: "Outside",
    dot: "bg-[var(--sp-purple)]",
    text: "text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]",
    bg: "bg-[var(--sp-purple-soft)]",
    category: "active",
  },
  RETURN_APPROVED: {
    code: "RETURN_APPROVED",
    label: "Return Approved",
    shortLabel: "Return OK",
    dot: "bg-emerald-500 dark:bg-emerald-400",
    text: "text-emerald-700 dark:text-emerald-300",
    bg: "bg-emerald-500/10",
    category: "completed",
  },
  COMPLETED: {
    code: "COMPLETED",
    label: "Completed",
    shortLabel: "Completed",
    dot: "bg-emerald-600 dark:bg-emerald-400",
    text: "text-emerald-700 dark:text-emerald-300",
    bg: "bg-emerald-500/12",
    category: "completed",
  },
  EXPIRED: {
    code: "EXPIRED",
    label: "Expired",
    shortLabel: "Expired",
    dot: "bg-red-600 dark:bg-red-400",
    text: "text-red-700 dark:text-red-300",
    bg: "bg-red-500/10",
    category: "rejected",
  },
}

export function normalizeGatePassStatus(rawStatus: string | null | undefined): GatePassWorkflowStatus {
  const upper = (rawStatus || "PENDING_TG").trim().toUpperCase()
  if (upper in STATUS_META_MAP) {
    return upper as GatePassWorkflowStatus
  }
  switch (upper) {
    case "PENDING":
      return "PENDING_TG"
    case "APPROVED":
      return "QR_GENERATED"
    case "DECLINED":
    case "REJECTED":
      return "TG_REJECTED"
    default:
      return "PENDING_TG"
  }
}

export function getGatePassStatusMeta(rawStatus: string | null | undefined): StatusMeta {
  const upper = (rawStatus || "").trim().toUpperCase()
  if (upper === "APPROVED") {
    return {
      code: "LEGACY_APPROVED",
      label: "Approved",
      shortLabel: "Approved",
      dot: "bg-[var(--sp-purple)]",
      text: "text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]",
      bg: "bg-[var(--sp-purple-soft)]",
      category: "approved",
    }
  }
  if (upper === "DECLINED") {
    return {
      code: "LEGACY_DECLINED",
      label: "Rejected",
      shortLabel: "Rejected",
      dot: "bg-red-600 dark:bg-red-400",
      text: "text-red-700 dark:text-red-300",
      bg: "bg-red-500/10",
      category: "rejected",
    }
  }
  if (upper === "PENDING") {
    return {
      ...STATUS_META_MAP.PENDING_TG,
      label: "Pending",
      shortLabel: "Pending",
    }
  }
  const normalized = normalizeGatePassStatus(rawStatus)
  return STATUS_META_MAP[normalized]
}

export function isQrReadyStatus(rawStatus: string | null | undefined): boolean {
  const upper = (rawStatus || "").trim().toUpperCase()
  return (
    upper === "APPROVED" ||
    upper === "HOD_APPROVED" ||
    upper === "QR_GENERATED" ||
    upper === "ENTRY_APPROVED" ||
    upper === "OUTSIDE_CAMPUS"
  )
}
