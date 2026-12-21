"use client"

import React, { useState, useEffect } from "react"
import { Copy, Check, Link2 } from "lucide-react"

export function TgAccessClient() {
  const [portalUrl, setPortalUrl] = useState("https://your-domain.com/student/login")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (typeof window !== "undefined") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPortalUrl(`${window.location.origin}/student/login`)
    }
  }, [])

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(portalUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error("Failed to copy link", err)
    }
  }

  return (
    <div className="sp-card p-6 max-w-2xl space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="w-9 h-9 rounded-full bg-[var(--sp-purple-soft)] text-[var(--sp-purple)] flex items-center justify-center">
          <Link2 className="w-4 h-4" />
        </span>
        <div>
          <h2 className="text-base font-bold text-[var(--sp-ink)]">Student Portal Link</h2>
          <p className="text-xs text-[var(--sp-ink-secondary)]">
            Share this link with students to sign in and submit gate pass applications.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="flex-1 truncate rounded-full border border-[var(--sp-hairline)] bg-[var(--sp-gray)] dark:bg-white/5 px-4 py-2.5 text-sm text-[var(--sp-ink)] font-medium">
          {portalUrl}
        </div>
        <button
          type="button"
          onClick={handleCopyLink}
          className="sp-press inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[var(--sp-purple)] hover:bg-[var(--sp-purple-deep)] text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied!" : "Copy Link"}
        </button>
      </div>
    </div>
  )
}
