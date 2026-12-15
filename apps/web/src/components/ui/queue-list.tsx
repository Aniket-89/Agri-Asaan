import Link from "next/link";
import type { ReactNode } from "react";
import { CaretRightIcon, UserIcon } from "@phosphor-icons/react/dist/ssr";

export type QueueItem = {
  key: string;
  href: string;
  title: ReactNode;
  detail: ReactNode;
  // Where it stands: a Badge.
  badge?: ReactNode;
  when: ReactNode;
  // Its date has passed.
  late?: boolean;
  // A person unless told otherwise.
  icon?: ReactNode;
  // What opening the row is for, such as "Assign".
  action?: ReactNode;
};

// Short work lists on Home: one tappable row per item, with who it is, where
// it stands, when, and what to do next.
export function QueueList({ items }: { items: QueueItem[] }) {
  return (
    <ul className="-mx-2 divide-y divide-line">
      {items.map((item) => (
        <li key={item.key}>
          <Link
            href={item.href}
            className="flex min-h-16 items-center gap-3 rounded-control px-2 py-3 transition hover:bg-canvas"
          >
            <span
              aria-hidden
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sand-soft text-sand-ink [&>svg]:size-5"
            >
              {item.icon ?? <UserIcon />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm leading-snug font-semibold text-ink">
                {item.title}
              </span>
              <span className="mt-0.5 block text-[13px] leading-snug text-ink-muted">
                {item.detail}
              </span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-4">
              {item.badge}
              <span
                className={`text-right text-[13px] tabular-nums sm:min-w-14 ${
                  item.late ? "font-semibold text-ember-ink" : "text-ink-muted"
                }`}
              >
                {item.when}
              </span>
            </span>
            {item.action ? (
              <span className="hidden min-w-24 shrink-0 rounded-full border border-line px-4 py-2 text-center text-[13px] font-semibold text-ink sm:block">
                {item.action}
              </span>
            ) : null}
            <CaretRightIcon
              className={`size-4 shrink-0 text-ink-faint ${item.action ? "sm:hidden" : ""}`}
              aria-hidden
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
