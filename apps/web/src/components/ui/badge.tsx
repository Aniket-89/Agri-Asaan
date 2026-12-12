import type { ReactNode } from "react";

// Status tones, traffic colours outside the brand: leaf = good or done,
// sun = waiting or needs a look, ember = dropped or late, clay = critical or
// cancelled, sky = info, brass = confirmed or scheduled.
export type BadgeTone = "sun" | "sky" | "leaf" | "brand" | "clay" | "ember" | "brass" | "neutral";

const TONES: Record<BadgeTone, string> = {
  sun: "bg-sun-soft text-sun-ink",
  sky: "bg-sky-soft text-sky",
  leaf: "bg-leaf-soft text-leaf-ink",
  brand: "bg-brand text-white",
  clay: "bg-clay-soft text-clay-ink",
  ember: "bg-ember-soft text-ember-ink",
  brass: "bg-brass-soft text-brass-ink",
  neutral: "bg-olive-100 text-olive-800",
};

// The dot before the label repeats the tone for a quick scan.
const DOTS: Partial<Record<BadgeTone, string>> = {
  sun: "bg-sun",
  leaf: "bg-health-good",
  clay: "bg-clay",
  ember: "bg-ember",
  brass: "bg-brass",
  sky: "bg-sky",
};

export function Badge({
  tone,
  icon,
  children,
}: {
  tone: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex min-h-6 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-none font-semibold whitespace-nowrap ${TONES[tone]}`}
    >
      {icon ??
        (DOTS[tone] ? (
          <span aria-hidden className={`size-1.5 rounded-full ${DOTS[tone]}`} />
        ) : null)}
      {children}
    </span>
  );
}
