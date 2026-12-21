"use client"

import React, { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { Maximize2, X } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { GuardianMark } from "@/components/ui/guardian-logo"
import { useBackToClose } from "@/lib/use-back-to-close"

interface GatePassQrTriggerProps {
  qrPayload: string
  passCode: string
  destination: string
  dateLabel: string
  timeLabel: string
  title?: string
}

export function GatePassQrTrigger({
  qrPayload,
  passCode,
  destination,
  dateLabel,
  timeLabel,
  title = "Active Gate Pass",
}: GatePassQrTriggerProps) {
  const [open, setOpen] = useState(false)
  useBackToClose(open, () => setOpen(false))

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [open])

  useEffect(() => {
    function handleEsc(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }
    if (open) {
      document.addEventListener("keydown", handleEsc)
    }
    return () => document.removeEventListener("keydown", handleEsc)
  }, [open])

  return (
    <>
      <div className="sp-tile p-4 flex items-center gap-4">
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Expand QR code"
          aria-label="Expand gate pass QR code"
          className="sp-press relative group p-2.5 rounded-2xl bg-white border border-[var(--sp-hairline)] shrink-0 cursor-pointer hover:border-[var(--sp-purple)] transition-colors shadow-[0_2px_10px_rgba(0,0,0,0.04)]"
        >
          <span
            className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[var(--sp-purple)] rounded-tl-[4px]"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-[var(--sp-purple)] rounded-tr-[4px]"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-[var(--sp-purple)] rounded-bl-[4px]"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[var(--sp-purple)] rounded-br-[4px]"
            aria-hidden="true"
          />

          <QRCodeSVG
            value={qrPayload}
            size={72}
            bgColor="#FFFFFF"
            fgColor="#000000"
            level="L"
          />
          <span className="absolute inset-0 rounded-2xl bg-[var(--sp-black)]/55 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Maximize2 className="w-4 h-4" strokeWidth={2} />
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--sp-ink)]">Ready to scan</p>
          <p className="text-xs text-[var(--sp-ink-secondary)] mt-0.5 leading-relaxed">
            Tap the QR code to open it full screen for college gate verification.
          </p>
        </div>
      </div>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="portal-student fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Expanded gate pass QR code"
            onClick={() => setOpen(false)}
          >
            <div
              className="sp-enter w-full max-w-[356px] rounded-[28px] bg-[var(--sp-white)] border border-[var(--sp-hairline)] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Branded Ticket Header */}
              <div className="relative bg-[var(--sp-black)] dark:bg-[#222230] dark:border-b dark:border-white/10 sp-id-grid text-white px-5 pt-5 pb-4">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close QR code"
                  className="absolute right-4 top-4 inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/12 text-white/80 hover:bg-white/20 hover:text-white cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" strokeWidth={1.9} />
                </button>

                <div className="flex items-center gap-2 mb-3">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[var(--sp-purple)] text-white shrink-0">
                    <GuardianMark className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-semibold tracking-tight text-white">Guardian</span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold ml-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    {title}
                  </span>
                </div>

                <h3 className="text-xl font-semibold tracking-tight text-white font-mono tabular-nums">
                  {passCode}
                </h3>
                <p className="text-xs text-white/65 mt-0.5 truncate">{destination}</p>
              </div>

              {/* QR Body */}
              <div className="px-6 pt-6 pb-5 text-center">
                <div className="relative inline-flex p-4 rounded-3xl bg-white border border-[var(--sp-hairline)] shadow-[0_6px_24px_rgba(0,0,0,0.06)]">
                  <span className="pointer-events-none absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-[2.5px] border-l-[2.5px] border-[var(--sp-purple)] rounded-tl-[6px]" aria-hidden="true" />
                  <span className="pointer-events-none absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-[2.5px] border-r-[2.5px] border-[var(--sp-purple)] rounded-tr-[6px]" aria-hidden="true" />
                  <span className="pointer-events-none absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-[2.5px] border-l-[2.5px] border-[var(--sp-purple)] rounded-bl-[6px]" aria-hidden="true" />
                  <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-[2.5px] border-r-[2.5px] border-[var(--sp-purple)] rounded-br-[6px]" aria-hidden="true" />

                  <QRCodeSVG
                    value={qrPayload}
                    size={196}
                    bgColor="#FFFFFF"
                    fgColor="#000000"
                    level="L"
                  />
                </div>
                <p className="text-[11px] font-medium text-[var(--sp-ink-muted)] mt-3">
                  Show this QR code at the college gate for verification
                </p>
              </div>

              {/* Dashed Perforation Divider */}
              <div className="relative flex items-center px-4">
                <div className="w-full border-t border-dashed border-[var(--sp-hairline-strong)]" />
              </div>

              {/* Ticket Metadata Footer */}
              <div className="p-5">
                <dl className="sp-tile p-3.5 text-xs space-y-2 tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sp-ink-secondary)]">Pass ID</dt>
                    <dd className="px-2 py-0.5 rounded-md bg-[var(--sp-white)] border border-[var(--sp-hairline)] font-mono font-semibold text-[var(--sp-ink)]">
                      {passCode}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sp-ink-secondary)]">Date</dt>
                    <dd className="font-semibold text-[var(--sp-ink)]">{dateLabel}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sp-ink-secondary)]">Time window</dt>
                    <dd className="font-semibold text-[var(--sp-ink)]">{timeLabel}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
