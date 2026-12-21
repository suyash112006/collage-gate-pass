"use client"

import React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { CountUp } from "@/components/student/count-up"

export interface StatCardProps {
  title: string
  value: number
  subtitle?: string
  badge?: string
  icon?: React.ReactNode
  variant?: "default" | "hero"
  href?: string
  className?: string
  staggerIndex?: number
}

export function StatCard({
  title,
  value,
  subtitle,
  badge,
  icon,
  variant = "default",
  href,
  className,
  staggerIndex,
}: StatCardProps) {
  const isHero = variant === "hero"

  const content = (
    <div
      className={cn(
        "relative flex flex-col justify-between p-5 transition-all duration-200 min-h-[136px]",
        isHero
          ? "sp-card-featured text-white"
          : "sp-card hover:border-[var(--sp-hairline-strong)]",
        staggerIndex !== undefined && "sp-stagger",
        href && "cursor-pointer sp-press",
        className
      )}
      style={
        staggerIndex !== undefined
          ? ({ "--stagger-index": staggerIndex } as React.CSSProperties)
          : undefined
      }
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "text-sm font-medium",
            isHero ? "text-white/90" : "text-[var(--sp-ink)]"
          )}
        >
          {title}
        </span>
        {icon && (
          <span
            className={cn(
              "inline-flex items-center justify-center w-8 h-8 rounded-full shrink-0",
              isHero
                ? "bg-white/15 text-white border border-white/20"
                : "bg-[var(--sp-gray)] dark:bg-white/10 text-[var(--sp-ink-secondary)] border border-[var(--sp-hairline)]"
            )}
          >
            {icon}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <div>
          <div
            className={cn(
              "text-3xl font-bold tracking-tight tabular-nums leading-none",
              isHero ? "text-white" : "text-[var(--sp-ink)]"
            )}
          >
            <CountUp value={value} />
          </div>
          {subtitle && (
            <p
              className={cn(
                "mt-2 text-xs font-medium",
                isHero ? "text-white/80" : "text-[var(--sp-ink-secondary)]"
              )}
            >
              {subtitle}
            </p>
          )}
        </div>

        {badge && (
          <span
            className={cn(
              "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0",
              isHero
                ? "bg-white/20 text-white"
                : "bg-[var(--sp-purple-soft)] text-[var(--sp-purple-deep)] dark:text-[var(--sp-lavender)]"
            )}
          >
            {badge}
          </span>
        )}
      </div>
    </div>
  )

  if (href) {
    return (
      <Link href={href} className="block focus:outline-none">
        {content}
      </Link>
    )
  }

  return content
}
