"use client";

import { useEffect } from "react";

import { SPLASH_MIN_VISIBLE_MS, SPLASH_SEEN_KEY } from "@/lib/pwa/splash";

// Fades the launch splash out once the app is interactive, and remembers for
// this session that it has been seen. The node stays in place (React owns it);
// CSS hides it.
export function AppSplashHider() {
  useEffect(() => {
    const splash = document.getElementById("app-splash");
    if (!splash) {
      return;
    }
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, "1");
    } catch {
      // Private modes may refuse storage; the splash then shows on reloads too.
    }
    if (document.documentElement.dataset.splash === "off") {
      return;
    }
    let goneTimer = 0;
    const leaveTimer = window.setTimeout(
      () => {
        splash.dataset.state = "leaving";
        goneTimer = window.setTimeout(() => {
          splash.dataset.state = "gone";
        }, 450);
      },
      Math.max(0, SPLASH_MIN_VISIBLE_MS - performance.now())
    );
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(goneTimer);
    };
  }, []);
  return null;
}
