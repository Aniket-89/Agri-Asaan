import { AppSplashHider } from "./app-splash-hider";

// The launch splash: the brand's app icon (drawn per hostname at /pwa/, so a
// white-label app shows its own mark) with a soft pulse and a moving line.
// Part of the static shell, so it paints at once; hidden when the app is
// ready, and by CSS after a few seconds whatever happens.
export function AppSplash({ label }: { label: string }) {
  return (
    <div id="app-splash" className="app-splash" role="status" aria-label={label}>
      <div className="app-splash-mark">
        {/* eslint-disable-next-line @next/next/no-img-element -- per-brand icon route, served and cached as is. */}
        <img src="/pwa/icon-192.png" alt="" width={104} height={104} />
      </div>
      <div className="app-splash-bar" aria-hidden="true">
        <span />
      </div>
      <AppSplashHider />
    </div>
  );
}
