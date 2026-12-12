import { SignOutIcon } from "@phosphor-icons/react/dist/ssr";

// A plain form post, so signing out works without JavaScript. `compact`
// shows only the icon on phones, keeping the label for screen readers;
// `iconOnly` always does, for the sidebar's profile row (dark surface).
export function SignOutButton({
  label,
  compact = false,
  iconOnly = false,
}: {
  label: string;
  compact?: boolean;
  iconOnly?: boolean;
}) {
  if (iconOnly) {
    return (
      <form action="/api/auth/signout" method="post">
        <button
          type="submit"
          title={label}
          className="flex size-9 items-center justify-center rounded-control text-olive-300 transition hover:bg-olive-800 hover:text-white"
        >
          <SignOutIcon className="size-[18px]" aria-hidden />
          <span className="sr-only">{label}</span>
        </button>
      </form>
    );
  }
  return (
    <form action="/api/auth/signout" method="post">
      <button
        type="submit"
        className="flex min-h-11 w-full items-center gap-2 rounded-control px-3 font-semibold whitespace-nowrap text-ink-muted transition hover:bg-field hover:text-clay-ink"
      >
        <SignOutIcon className="size-5 shrink-0" aria-hidden />
        <span className={compact ? "sr-only sm:not-sr-only" : undefined}>{label}</span>
      </button>
    </form>
  );
}
