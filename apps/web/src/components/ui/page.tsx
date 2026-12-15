import type { ReactNode } from "react";

const WIDTHS = { narrow: "max-w-2xl", default: "max-w-4xl", wide: "max-w-[1440px]" } as const;

// Standard page body inside the app shell: one column, left-aligned beside
// the sidebar, 16px side padding on phones and 32px on desktops, 24px
// between sections.
export function Page({
  children,
  width = "default",
}: {
  children: ReactNode;
  width?: keyof typeof WIDTHS;
}) {
  return (
    <main className={`w-full ${WIDTHS[width]} space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-7`}>
      {children}
    </main>
  );
}
