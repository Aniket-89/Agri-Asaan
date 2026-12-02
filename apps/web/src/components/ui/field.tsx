import type { ReactNode } from "react";

// Pressed-in controls: the mineral surface with a soft inset shadow, turning
// white with an olive ring on focus. 16px text so phones do not zoom in.
export const controlClass =
  "min-h-12 w-full rounded-[10px] bg-field px-4 py-2.5 text-base text-ink shadow-inset placeholder:text-ink-faint focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/60 disabled:opacity-60";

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
      <span className="mb-1.5 block text-[13px] font-semibold text-ink">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs text-ink-muted">{hint}</span> : null}
    </label>
  );
}

// The same control on a tinted background, where the mineral fill would
// disappear: white fill instead.
export const controlOnTintClass = controlClass.replace("bg-field", "bg-surface");
