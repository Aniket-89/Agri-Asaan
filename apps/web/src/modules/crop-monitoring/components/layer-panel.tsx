import Link from "next/link";
import { CaretDownIcon, StackIcon } from "@phosphor-icons/react/dist/ssr";

import type { Dictionary } from "@/lib/i18n";

import { isIndexKind, LAYER_GROUPS, type MapLayer } from "../indices";
import { STEADY_COLOR, WEAK_COLOR } from "../pass-summary";
import { legendGradient } from "./index-heatmap";

type Labels = Dictionary["cropHealth"];

export function layerLabel(layer: MapLayer, t: Labels): string {
  return isIndexKind(layer) ? t.indices[layer] : t.layers[layer];
}

// The map's colours for a layer, as a small swatch beside its name.
function layerSwatch(layer: MapLayer): string {
  if (isIndexKind(layer)) {
    return legendGradient(layer);
  }
  return layer === "patches"
    ? `linear-gradient(90deg, ${WEAK_COLOR} 50%, ${STEADY_COLOR} 50%)`
    : "linear-gradient(90deg, #4d5a34, #8d8a5c, #b59a76)";
}

// The choice of reading, laid over the field map (ADR 0038, ADR 0039):
// always open on desktops, folded to the current reading on phones so the
// field stays in view. Plain links, so it works without JavaScript.
export function LayerPanel({
  layer,
  viewHref,
  t,
}: {
  layer: MapLayer;
  viewHref: (layer: MapLayer) => string;
  t: Labels;
}) {
  const list = (
    <div className="space-y-2">
      {LAYER_GROUPS.map((group) => (
        <section key={group.key} aria-label={t.layerGroups[group.key]}>
          {/* A group of one needs no heading over its only row. */}
          {group.layers.length > 1 ? (
            <p className="px-2 pb-0.5 text-[11px] font-semibold text-ink-faint">
              {t.layerGroups[group.key]}
            </p>
          ) : null}
          <ul>
            {group.layers.map((entry: MapLayer) => {
              const active = entry === layer;
              return (
                <li key={entry}>
                  <Link
                    href={viewHref(entry)}
                    scroll={false}
                    aria-current={active ? "true" : undefined}
                    className={`flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 text-[13px] leading-tight transition lg:min-h-[30px] ${
                      active
                        ? "bg-olive-600 font-semibold text-white"
                        : "text-ink hover:bg-olive-100"
                    }`}
                  >
                    {layerLabel(entry, t)}
                    <span
                      aria-hidden
                      className="h-1.5 w-7 shrink-0 rounded-full ring-1 ring-white/60"
                      style={{ backgroundImage: layerSwatch(entry) }}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );

  return (
    <>
      <nav
        aria-label={t.layer}
        className="hidden max-h-full w-60 overflow-y-auto rounded-control bg-surface/95 p-2 shadow-float backdrop-blur lg:block"
      >
        {list}
      </nav>
      {/* Keyed by layer, so choosing one folds the list again. */}
      <details key={layer} className="group relative lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control bg-surface/95 px-3 text-[13px] font-semibold text-ink shadow-float backdrop-blur [&::-webkit-details-marker]:hidden">
          <StackIcon className="size-[18px] shrink-0 text-olive-700" aria-hidden />
          <span className="sr-only">{t.layer}</span>
          {layerLabel(layer, t)}
          <CaretDownIcon
            weight="bold"
            className="size-3.5 shrink-0 text-ink-faint transition group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <nav
          aria-label={t.layer}
          className="absolute top-full left-0 mt-1.5 max-h-[calc(60vh-5.5rem)] w-64 max-w-[calc(100vw-4rem)] overflow-y-auto rounded-control bg-surface p-2 shadow-float"
        >
          {list}
        </nav>
      </details>
    </>
  );
}
