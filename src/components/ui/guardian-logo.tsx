import React from "react"
import { cn } from "@/lib/utils"

interface GuardianLogoProps {
  className?: string
  iconClassName?: string
  showText?: boolean
  textClassName?: string
  variant?: "purple" | "plain"
}

export function GuardianMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-5 h-5", className)}
      aria-hidden="true"
    >
      {/* Solid shield with keyhole cutout (evenodd) */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.25L4.5 5.45V11.35C4.5 16.02 7.69 20.36 12 21.75C16.31 20.36 19.5 16.02 19.5 11.35V5.45L12 2.25ZM12 7.5C10.62 7.5 9.5 8.62 9.5 10C9.5 10.95 10.03 11.77 10.8 12.19L10.05 16.25H13.95L13.2 12.19C13.97 11.77 14.5 10.95 14.5 10C14.5 8.62 13.38 7.5 12 7.5Z"
        fill="currentColor"
      />
    </svg>
  )
}

export function GuardianLogo({
  className,
  iconClassName,
  showText = true,
  textClassName,
  variant = "purple",
}: GuardianLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {variant === "purple" ? (
        <span
          className={cn(
            "inline-flex items-center justify-center w-9 h-9 rounded-full bg-[var(--sp-purple)] text-white shrink-0",
            iconClassName
          )}
        >
          <GuardianMark className="w-5 h-5" />
        </span>
      ) : (
        <GuardianMark className={cn("w-6 h-6 text-[var(--sp-purple)] shrink-0", iconClassName)} />
      )}
      {showText && (
        <span
          className={cn(
            "text-[0.875rem] font-semibold tracking-tight text-[var(--sp-ink)]",
            textClassName
          )}
        >
          Guardian
        </span>
      )}
    </span>
  )
}
