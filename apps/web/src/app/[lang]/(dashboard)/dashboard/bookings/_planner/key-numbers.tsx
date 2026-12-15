import Link from "next/link";

export type KeyNumber = {
  label: string;
  value: string | number;
  href: string;
  tone?: "highlight" | "warn";
};

// The page's few numbers in one row, each opening its bookings. Scrolls
// sideways on phones so the week stays near the top.
export function KeyNumbers({ items, label }: { items: KeyNumber[]; label: string }) {
  return (
    <section>
      <h2 className="sr-only">{label}</h2>
      <ul className="-mx-4 flex scrollbar-none gap-2.5 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-4 sm:overflow-visible sm:p-0">
        {items.map((item) => (
          <li key={item.label} className="shrink-0 max-sm:w-32">
            <Link
              href={item.href}
              scroll={false}
              className={`flex h-full flex-col justify-between gap-3 rounded-card px-4 py-3.5 text-ink shadow-raised transition hover:brightness-95 ${
                item.tone === "highlight" ? "bg-sand" : "bg-surface"
              }`}
            >
              <span className="text-[13px] leading-snug font-medium">{item.label}</span>
              <span
                className={`text-[30px] leading-none tracking-[-0.04em] tabular-nums ${
                  item.tone === "warn" ? "text-ember-ink" : ""
                }`}
              >
                {item.value}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
