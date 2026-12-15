import type { ReactNode } from "react";

// Pale filled controls with a hairline edge and a brand ring on focus. 16px text so phones do not zoom in.
export const controlClass =
  "min-h-11 w-full rounded-control bg-field px-4 py-2.5 text-[16px] text-ink lg:text-sm shadow-inset placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-brand/50 disabled:opacity-60";

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] font-semibold text-olive-950">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs text-ink-faint">{hint}</span> : null}
    </label>
  );
}

// The same control on a tinted background, where the mineral fill would
// disappear: white fill instead.
export const controlOnTintClass = controlClass.replace("bg-field", "bg-surface");
