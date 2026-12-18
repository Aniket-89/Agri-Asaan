// The launch splash (ADR 0041): shown once each time the app or tab is
// opened, then skipped on reloads in the same session.
export const SPLASH_SEEN_KEY = "agri-splash-seen";

// Runs in the head before the first paint, so a reload in the same session
// never flashes the splash. Fixed text, no request data.
export const SPLASH_SKIP_SCRIPT = `try{if(sessionStorage.getItem("${SPLASH_SEEN_KEY}"))document.documentElement.dataset.splash="off"}catch(e){}`;

// The splash stays at least this long after the page starts loading, so a
// fast start shows the logo rather than a flicker.
export const SPLASH_MIN_VISIBLE_MS = 700;
