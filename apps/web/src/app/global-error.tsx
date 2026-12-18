"use client";

import { ERROR_STRINGS } from "@/lib/i18n/error-strings";

// Last resort: the app's own frame failed, so there are no styles, fonts or
// language. Plain, bilingual and self-contained, like the offline page.
const { en, hi } = ERROR_STRINGS;

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/pwa/favicon-32.png" sizes="32x32" type="image/png" />
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          boxSizing: "border-box",
          background: "#f5f7f4",
          color: "#14181a",
          fontFamily: 'system-ui, -apple-system, "Segoe UI", "Noto Sans Devanagari", sans-serif',
          textAlign: "center",
        }}
      >
        <title>{`${en.errorTitle} · ${hi.errorTitle}`}</title>
        <main role="alert" style={{ maxWidth: 360 }}>
          <h1 style={{ margin: "0 0 8px", fontSize: 24 }}>{en.errorTitle}</h1>
          <p style={{ margin: 0, color: "#4d585a" }}>{en.errorText}</p>
          <h1 lang="hi" style={{ margin: "20px 0 8px", fontSize: 24 }}>
            {hi.errorTitle}
          </h1>
          <p lang="hi" style={{ margin: 0, color: "#4d585a" }}>
            {hi.errorText}
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: 24,
              minHeight: 48,
              padding: "0 28px",
              border: 0,
              borderRadius: 999,
              background: "#15191b",
              color: "#ffffff",
              font: "inherit",
              fontWeight: 600,
            }}
          >
            {`${en.retry} · ${hi.retry}`}
          </button>
          <p style={{ marginTop: 16 }}>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full reload is the point here. */}
            <a href="/" style={{ color: "#1f7a46", fontWeight: 600 }}>
              {`${en.home} · ${hi.home}`}
            </a>
          </p>
          {error.digest ? (
            <p style={{ marginTop: 16, fontSize: 12, color: "#616c6e" }}>
              {en.reference.replace("{digest}", error.digest)}
            </p>
          ) : null}
        </main>
      </body>
    </html>
  );
}
