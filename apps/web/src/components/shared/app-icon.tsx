"use client";

import { useState } from "react";

// The brand's app icon (/pwa/, drawn per hostname). Hidden if it cannot load,
// for example while the database is down: no icon beats a broken image or
// another brand's mark.
export function AppIcon({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return null;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- per-brand icon route.
    <img
      src="/pwa/icon-192.png"
      alt=""
      width={64}
      height={64}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
