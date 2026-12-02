import Link from "next/link";
// Link-based tabs, so they work without JavaScript. The active tab is a raised
// white chip on a pressed-in mineral track.
export function SegmentedTabs({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; count?: number; active: boolean }[];
}) {
  return (
    <nav
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-field p-1 shadow-inset"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
          className={`flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] px-2 text-center text-[13px] font-semibold transition ${
            item.active ? "bg-surface text-brand shadow-soft" : "text-ink-muted hover:text-ink"
          }`}
        >
          {item.label}
          {item.count !== undefined ? (
            <span
              className={`min-w-6 rounded-full px-1.5 text-xs leading-5 ${
                item.active ? "bg-brand text-white" : "bg-surface text-ink-muted"
              }`}
            >
              {item.count}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
