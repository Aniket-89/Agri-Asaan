"use client";

import type { ReactNode, SelectHTMLAttributes } from "react";

// A menu that sends its form as soon as something is chosen. Without
// JavaScript the form's own button (inside <noscript>) does it.
export function AutoSubmitSelect({
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  return (
    <select {...props} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
      {children}
    </select>
  );
}
