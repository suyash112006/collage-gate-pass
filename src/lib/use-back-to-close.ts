"use client"

import { useEffect, useRef } from "react"

/**
 * Closes an open mobile drawer, modal, or popover when the user presses
 * the browser / mobile hardware Back button, without leaving the page.
 * Leaves navigation untouched if the overlay closed because of a route change.
 */
export function useBackToClose(isOpen: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return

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
      if (closedByPop) return

      // Defer check to next tick so synchronous <Link> / router.push navigation
      // updates window.location.href and history.state before we inspect them.
      window.setTimeout(() => {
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
      }, 50)
    }
  }, [isOpen])
}
