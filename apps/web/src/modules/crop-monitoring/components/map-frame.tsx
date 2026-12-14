import type { ReactNode } from "react";

// The field map's frame: the map (or a note when there is none) with the
// layer list top left, the pass shown top right and the weather bottom left.
// The map's own zoom buttons keep the bottom right corner.
export function MapFrame({
  children,
  layers,
  pass,
  weather,
}: {
  children: ReactNode;
  layers: ReactNode;
  pass: ReactNode;
  weather: ReactNode;
}) {
  return (
    <div className="relative isolate h-[60vh] max-h-[600px] min-h-96 overflow-hidden rounded-card border-4 border-surface bg-field shadow-raised lg:h-[600px]">
      {children}
      <div className="absolute top-3 left-3 z-20 lg:max-h-[calc(100%-5rem)]">{layers}</div>
      <div className="absolute top-3 right-3 z-10">{pass}</div>
      <div className="absolute bottom-3 left-3 z-10 max-w-[calc(100%-4.5rem)]">{weather}</div>
    </div>
  );
}
