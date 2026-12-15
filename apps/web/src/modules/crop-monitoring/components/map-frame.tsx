import type { ReactNode } from "react";

import { GLASS } from "./glass";

export type MapStat = { key: string; value: string; label: string };

// The field map's frame: the map (or a note when there is none) with the
// pass shown top right and the key numbers along the bottom, on dark frosted
// glass. The map's own zoom buttons keep the bottom right corner, and the
// layer tabs take the top left on desktops.
export function MapFrame({
  children,
  pass,
  stats,
}: {
  children: ReactNode;
  pass: ReactNode;
  stats: MapStat[];
}) {
  return (
    <div className="relative isolate h-[52vh] max-h-[520px] min-h-[380px] overflow-hidden rounded-card bg-field shadow-photo lg:h-[520px]">
      {children}
      <div className="absolute top-3 right-3 z-10">{pass}</div>
      {stats.length > 0 ? (
        <dl className="absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-4.5rem)] gap-1.5">
          {stats.map((stat) => (
            <div
              key={stat.key}
              className={`${GLASS} flex flex-col-reverse justify-end rounded-[16px] px-3.5 py-2.5 text-white sm:px-4`}
            >
              <dt className="mt-1 text-[12px] leading-tight text-white/85">{stat.label}</dt>
              <dd className="text-[21px] leading-none tracking-tight whitespace-nowrap tabular-nums lg:text-[24px]">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}
