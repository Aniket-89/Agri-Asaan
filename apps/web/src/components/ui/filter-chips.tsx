import Link from "next/link";
// Filter links on a pressed-in mineral track, like SegmentedTabs, for lists
// with more filters than fit side by side: one row that scrolls sideways
// when it does not fit. The active filter is a raised white chip.
export function FilterChips({
  label,
  items,
}: {
  label: string;
  items: { key: string; href: string; label: string; active: boolean }[];
}) {
  return (
    <nav
      aria-label={label}
      className="-mx-4 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)] [scrollbar-width:none] sm:mx-0 sm:pr-6 sm:pl-0 [&::-webkit-scrollbar]:hidden"
    >
      <ul className="flex w-max gap-1 rounded-xl bg-field p-1 shadow-inset">
        {items.map((item) => (
          <li key={item.key}>
            <Link
              href={item.href}
              scroll={false}
              aria-current={item.active ? "page" : undefined}
              className={`flex min-h-10 items-center rounded-[10px] px-4 text-[13px] font-semibold whitespace-nowrap transition ${
                item.active ? "bg-surface text-brand shadow-soft" : "text-ink-muted hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
