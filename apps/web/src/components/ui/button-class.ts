export type ButtonVariant = "primary" | "accent" | "secondary" | "quiet" | "danger";
export type ButtonSize = "md" | "sm";

const VARIANTS: Record<ButtonVariant, string> = {
  // Deep olive: the one main action on a screen.
  primary: "bg-brand text-white shadow-button hover:bg-brand-strong active:shadow-none",
  // White with olive text, for the main action on a dark (brand) surface.
  accent: "bg-surface text-brand shadow-float hover:bg-canvas active:shadow-none",
  // Raised white; pressed in while tapped.
  secondary: "bg-surface text-ink shadow-soft hover:text-brand active:shadow-inset",
  quiet: "bg-transparent text-brand hover:bg-field",
  danger: "bg-clay text-white shadow-soft hover:brightness-95 active:shadow-none",
};

const SIZES: Record<ButtonSize, string> = {
  md: "min-h-12 px-5 text-sm",
  sm: "min-h-10 px-3.5 text-[13px]",
};

// Class string for anything that should look like a button (links too).
export function buttonClass({
  variant = "primary",
  size = "md",
  block = false,
}: { variant?: ButtonVariant; size?: ButtonSize; block?: boolean } = {}): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold transition",
    // A busy button (its form is sending) stays solid so its spinner shows.
    "disabled:pointer-events-none disabled:not-aria-busy:opacity-50 aria-busy:cursor-wait",
    VARIANTS[variant],
    SIZES[size],
    block ? "w-full" : "",
  ].join(" ");
}
