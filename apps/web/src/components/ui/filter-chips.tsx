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
      <ul className="flex w-max gap-1 rounded-control bg-olive-100 p-1">
        {items.map((item) => (
          <li key={item.key}>
            <Link
              href={item.href}
              scroll={false}
              aria-current={item.active ? "page" : undefined}
              className={`flex min-h-9 items-center rounded-[9px] px-3.5 text-[13px] font-semibold whitespace-nowrap transition ${
                item.active
                  ? "bg-white text-olive-900 shadow-lift"
                  : "text-olive-800/70 hover:text-olive-950"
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
