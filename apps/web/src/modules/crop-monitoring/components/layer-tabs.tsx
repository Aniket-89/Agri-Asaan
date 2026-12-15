import Link from "next/link";

import type { Dictionary } from "@/lib/i18n";

import { isIndexKind, LAYER_GROUPS, layerGroup, type MapLayer } from "../indices";

type Labels = Dictionary["cropHealth"];

export function layerLabel(layer: MapLayer, t: Labels): string {
  return isIndexKind(layer) ? t.indices[layer] : t.layers[layer];
}

// The choice of reading (ADR 0038, ADR 0040): one tab per question a farmer
// asks, then the readings that answer the chosen one. A group with a single
// reading needs no second row. Plain links, so it works without JavaScript.
// Phones show it under the map, swiped sideways; from 1280px it lies on the
// map's top left corner (the parent must be positioned).
export function LayerTabs({
  layer,
  viewHref,
  t,
}: {
  layer: MapLayer;
  viewHref: (layer: MapLayer) => string;
  t: Labels;
}) {
  const open = LAYER_GROUPS.find((group) => group.key === layerGroup(layer))!;
  const readings: readonly MapLayer[] = open.layers;
  return (
    <nav
      aria-label={t.layer}
      className="space-y-2 xl:absolute xl:top-3 xl:left-3 xl:z-20 xl:max-w-[calc(100%-1.5rem)]"
    >
      <ul className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 xl:mx-0 xl:w-fit xl:gap-0 xl:rounded-full xl:bg-surface xl:p-1 xl:shadow-float">
        {LAYER_GROUPS.map((group) => {
          const active = group.key === open.key;
          return (
            <li key={group.key} className="shrink-0">
              <Link
                href={viewHref(group.layers[0])}
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={`flex min-h-11 items-center rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition xl:min-h-9 ${
                  active
                    ? "bg-olive-950 text-white"
                    : "bg-surface text-ink shadow-soft hover:bg-field xl:shadow-none"
                }`}
              >
                {t.layerGroups[group.key]}
              </Link>
            </li>
          );
        })}
      </ul>
      {readings.length > 1 ? (
        <ul className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          {readings.map((entry) => {
            const active = entry === layer;
            return (
              <li key={entry} className="shrink-0">
                <Link
                  href={viewHref(entry)}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  className={`flex min-h-11 items-center rounded-full px-3.5 text-[12.5px] font-medium whitespace-nowrap transition xl:min-h-8 xl:backdrop-blur-md xl:backdrop-saturate-150 ${
                    active
                      ? "bg-leaf-soft text-leaf-ink xl:bg-white xl:text-ink"
                      : "text-ink-muted hover:bg-field xl:bg-black/45 xl:text-white xl:hover:bg-black/60"
                  }`}
                >
                  {layerLabel(entry, t)}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </nav>
  );
}
