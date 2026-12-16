"use client";

import { useEffect } from "react";

// Registers the installed app's service worker (ADR 0041) in production
// builds only, so development never serves stale code.
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
      return;
    }
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error: unknown) => {
      console.error("Service worker registration failed:", error);
    });
  }, []);
  return null;
}
