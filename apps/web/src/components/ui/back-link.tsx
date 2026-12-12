import Link from "next/link";
import { CaretLeftIcon } from "@phosphor-icons/react/dist/ssr";

// A small "back to the list" link above a detail or form page, read like a
// breadcrumb: it sits close to the title instead of taking a row of its own.
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      className="-my-3 inline-flex min-h-9 items-center gap-1 rounded-control pr-2 text-[13px] font-medium text-ink-muted transition hover:text-brand"
      href={href}
    >
      <CaretLeftIcon weight="bold" className="size-3.5" aria-hidden />
      {children}
    </Link>
  );
}
