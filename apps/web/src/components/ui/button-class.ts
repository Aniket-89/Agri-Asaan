export type ButtonVariant = "primary" | "accent" | "secondary" | "quiet" | "danger";
export type ButtonSize = "md" | "sm";

const VARIANTS: Record<ButtonVariant, string> = {
  // Mid olive, a step livelier than the sidebar: the one main action.
  primary:
    "bg-olive-600 text-white shadow-button hover:bg-olive-700 active:bg-olive-800 active:shadow-none",
  // Light, for the main action on a dark (brand) surface.
  accent: "bg-olive-50 text-olive-900 shadow-lift hover:bg-white active:bg-olive-100",
  // White with a thin olive edge.
  secondary:
    "border border-olive-200 bg-surface text-olive-900 hover:border-olive-300 hover:bg-olive-50 active:bg-olive-100",
  quiet: "bg-transparent text-olive-700 hover:bg-olive-100 active:bg-olive-200",
  danger:
    "border border-clay-soft bg-surface text-clay-ink hover:bg-clay-soft active:brightness-95",
};

const SIZES: Record<ButtonSize, string> = {
  md: "min-h-11 px-5 text-sm",
  sm: "min-h-9 px-3.5 text-[13px]",
};

// Class string for anything that should look like a button (links too).
export function buttonClass({
  variant = "primary",
  size = "md",
  block = false,
}: { variant?: ButtonVariant; size?: ButtonSize; block?: boolean } = {}): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition",
    // A busy button (its form is sending) stays solid so its spinner shows.
    "disabled:pointer-events-none disabled:not-aria-busy:opacity-50 aria-busy:cursor-wait",
    VARIANTS[variant],
    SIZES[size],
    block ? "w-full" : "",
  ].join(" ");
}
