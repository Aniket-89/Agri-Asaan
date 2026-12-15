import Link from "next/link";
import type { ReactNode } from "react";

const NOTE_TONES = {
  good: "text-leaf-ink",
  warn: "text-ember-ink font-semibold",
  plain: "text-ink-muted",
} as const;

// The first tile is the highlight and a "dark" one is black, so the row has
// a clear order; the rest are white.
const LOOKS = {
  highlight: { card: "bg-highlight", text: "text-ink", note: "text-ink", icon: "bg-ink/10" },
  dark: {
    card: "bg-olive-950",
    text: "text-white",
    note: "text-white/80",
    icon: "bg-sand text-sand-ink",
  },
  plain: { card: "bg-surface", text: "text-ink", note: null, icon: "bg-field" },
} as const;

// More jobs than this are counted in words only.
const MAX_DOTS = 8;

export type Stat = {
  label: string;
  icon: ReactNode;
  value: number;
  // Tiles without a page of their own are not links.
  href?: string;
  dark?: boolean;
  note?: { text: string; tone: keyof typeof NOTE_TONES };
  // One dot per job, filled once it is done. The note says the same.
  progress?: { done: number; total: number };
};

// The few numbers a role acts on, each opening the matching list.
export function StatTiles({ stats, label }: { stats: Stat[]; label: string }) {
  return (
    <section>
      <h2 className="sr-only">{label}</h2>
      <ul
        className={`grid gap-3 sm:gap-4 ${
          stats.length === 3 ? "grid-cols-3" : "grid-cols-2 lg:grid-cols-4"
        }`}
      >
        {stats.map((stat, index) => {
          const look = LOOKS[index === 0 ? "highlight" : stat.dark ? "dark" : "plain"];
          const dots = stat.progress && stat.progress.total <= MAX_DOTS ? stat.progress : null;
          const body = (
            <>
              <span className={`flex items-start justify-between gap-2 ${look.text}`}>
                <span className="text-sm leading-snug font-medium">{stat.label}</span>
                <span
                  className={`hidden size-9 shrink-0 items-center justify-center rounded-full sm:flex [&>svg]:size-[18px] ${look.icon}`}
                >
                  {stat.icon}
                </span>
              </span>
              <span className="mt-auto flex flex-wrap items-end gap-x-3 gap-y-1.5 pt-3">
                <span
                  className={`text-[36px] leading-none font-normal tracking-[-0.04em] tabular-nums lg:text-[40px] ${look.text}`}
                >
                  {stat.value}
                </span>
                <span
                  className={`min-w-0 space-y-1.5 pb-0.5 text-[12.5px] leading-tight ${
                    look.note ?? NOTE_TONES[stat.note?.tone ?? "plain"]
                  }`}
                >
                  {dots ? (
                    <span aria-hidden className="flex flex-wrap gap-1">
                      {Array.from({ length: dots.total }, (_, dot) => (
                        <span
                          key={dot}
                          className={`size-3 rounded-full border-[1.5px] border-ink ${
                            dot < dots.done ? "bg-ink" : ""
                          }`}
                        />
                      ))}
                    </span>
                  ) : null}
                  {stat.note ? <span className="block">{stat.note.text}</span> : null}
                </span>
              </span>
            </>
          );
          const card = `flex h-full min-h-28 flex-col rounded-card p-4 shadow-raised sm:p-5 ${look.card}`;
          return (
            <li key={stat.label}>
              {stat.href ? (
                <Link href={stat.href} className={`${card} transition hover:brightness-95`}>
                  {body}
                </Link>
              ) : (
                <div className={card}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
