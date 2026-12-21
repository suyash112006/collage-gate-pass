"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function StudentRealtimeSync() {
  const router = useRouter();

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [router]);

  return null;
}
