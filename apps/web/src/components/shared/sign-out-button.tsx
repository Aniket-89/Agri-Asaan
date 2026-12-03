import { SignOutIcon } from "@phosphor-icons/react/dist/ssr";

// A plain form post, so signing out works without JavaScript. `compact`
// shows only the icon on phones, keeping the label for screen readers.
export function SignOutButton({ label, compact = false }: { label: string; compact?: boolean }) {
  return (
    <form action="/api/auth/signout" method="post">
      <button
        type="submit"
        className="flex min-h-11 w-full items-center gap-2 rounded-[10px] px-3 font-semibold whitespace-nowrap text-ink-muted transition hover:bg-canvas hover:text-clay"
      >
        <SignOutIcon className="size-5 shrink-0" aria-hidden />
        <span className={compact ? "sr-only sm:not-sr-only" : undefined}>{label}</span>
      </button>
    </form>
  );
}
