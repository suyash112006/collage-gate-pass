"use client"

import React from "react"
import { Sun, Moon } from "lucide-react"
import { useTheme, useIsMounted } from "@/components/theme/theme-provider"

export function LandingThemeToggle() {
  const { theme, setTheme } = useTheme()
  const mounted = useIsMounted()
  const isLightActive = mounted ? theme === "light" : true

  return (
    <div className="relative inline-flex items-center gap-1 p-1.5 sp-pill-surface">
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1.5 top-1.5 w-8 h-8 rounded-full sp-liquid-theme ${
          isLightActive ? "sp-liquid-theme-sun" : "sp-liquid-theme-moon"
        }`}
        style={{
          transform: isLightActive ? "translateX(0px)" : "translateX(36px)",
        }}
      />
      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-label="Light mode"
        className={`relative z-10 inline-flex items-center justify-center w-8 h-8 rounded-full cursor-pointer transition-colors duration-250 ${
          isLightActive
            ? "sp-sun-active"
            : "text-[var(--sp-ink-secondary)] hover:text-amber-500"
        }`}
      >
        <Sun className="w-4 h-4" strokeWidth={isLightActive ? 2 : 1.6} />
      </button>
      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-label="Dark mode"
        className={`relative z-10 inline-flex items-center justify-center w-8 h-8 rounded-full cursor-pointer transition-colors duration-250 ${
          !isLightActive
            ? "sp-moon-active"
            : "text-[var(--sp-ink-secondary)] hover:text-[var(--sp-purple)]"
        }`}
      >
        <Moon className="w-4 h-4" strokeWidth={!isLightActive ? 2 : 1.6} />
      </button>
    </div>
  )
}
