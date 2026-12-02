import { SignOutIcon } from "@phosphor-icons/react/dist/ssr";

// A plain form post, so signing out works without JavaScript.
export function SignOutButton({ label }: { label: string }) {
  return (
    <form action="/api/auth/signout" method="post">
      <button
        type="submit"
        className="flex min-h-11 w-full items-center gap-2 rounded-[10px] px-3 font-semibold text-ink-muted transition hover:bg-canvas hover:text-clay"
      >
        <SignOutIcon className="size-5 shrink-0" aria-hidden />
        {label}
      </button>
    </form>
  );
}
