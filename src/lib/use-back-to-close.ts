"use client"

import { useEffect, useRef } from "react"

/**
 * Closes an open mobile drawer, modal, or popover when the user presses
 * the browser / mobile hardware Back button, without leaving the page.
 * Leaves navigation untouched if the overlay closed because of a route change
 * or when `skipHistoryBackRef.current` is true.
 */
export function useBackToClose(
  isOpen: boolean,
  onClose: () => void,
  skipHistoryBackRef?: React.MutableRefObject<boolean>
) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return

    if (skipHistoryBackRef) {
      skipHistoryBackRef.current = false
    }

    const overlayId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const pushedHref = window.location.href
    let closedByPop = false

    const prevState =
      window.history.state && typeof window.history.state === "object"
        ? window.history.state
        : {}

    window.history.pushState({ ...prevState, __cpOverlayId: overlayId }, "")

    const handlePopState = () => {
      closedByPop = true
      onCloseRef.current()
    }

    window.addEventListener("popstate", handlePopState)

    return () => {
      window.removeEventListener("popstate", handlePopState)
      if (closedByPop || skipHistoryBackRef?.current) return

      const currentOverlayId =
        window.history.state && typeof window.history.state === "object"
          ? (window.history.state as { __cpOverlayId?: string }).__cpOverlayId
          : undefined

      if (
        window.location.href === pushedHref &&
        currentOverlayId === overlayId
      ) {
        window.history.back()
      }
    }
  }, [isOpen, skipHistoryBackRef])
}
