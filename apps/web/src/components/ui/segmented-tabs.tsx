import Link from "next/link";
// Link-based tabs, so they work without JavaScript. A compact olive-tinted
// track; the active tab is a white chip on it.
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
      className="inline-grid max-w-full auto-cols-fr grid-flow-col gap-1 rounded-control bg-olive-100 p-1"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
          className={`flex min-h-9 items-center justify-center gap-1.5 rounded-[9px] px-3.5 text-center text-[13px] font-semibold whitespace-nowrap transition ${
            item.active
              ? "bg-white text-olive-900 shadow-lift"
              : "text-olive-800/70 hover:text-olive-950"
          }`}
        >
          {item.label}
          {item.count !== undefined ? (
            <span
              className={`min-w-6 rounded-full px-1.5 text-xs leading-5 ${
                item.active ? "bg-olive-600 text-white" : "bg-olive-200 text-olive-800"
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
