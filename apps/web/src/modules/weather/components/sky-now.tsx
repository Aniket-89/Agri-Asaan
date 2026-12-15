import {
  CloudFogIcon,
  CloudIcon,
  CloudLightningIcon,
  CloudMoonIcon,
  CloudRainIcon,
  CloudSnowIcon,
  CloudSunIcon,
  MoonIcon,
  SunIcon,
} from "@phosphor-icons/react/dist/ssr";

import type { Dictionary } from "@/lib/i18n";

import type { Sky } from "../forecast";
import { getFieldWeather } from "../weather.service";

function SkyIcon({ sky, isDay }: { sky: Sky; isDay: boolean }) {
  const props = { weight: "fill", className: "size-[18px]", "aria-hidden": true } as const;
  switch (sky) {
    case "clear":
      return isDay ? (
        <SunIcon {...props} className="size-[18px] text-sun" />
      ) : (
        <MoonIcon {...props} />
      );
    case "partly":
      return isDay ? <CloudSunIcon {...props} /> : <CloudMoonIcon {...props} />;
    case "cloudy":
      return <CloudIcon {...props} />;
    case "fog":
      return <CloudFogIcon {...props} />;
    case "drizzle":
    case "rain":
      return <CloudRainIcon {...props} />;
    case "storm":
      return <CloudLightningIcon {...props} />;
    case "snow":
      return <CloudSnowIcon {...props} />;
  }
}

// The sky over a field right now, as one icon in a round chip. Its name is
// there for screen readers and on hover. Renders nothing when the forecast
// cannot be reached, so callers wrap it in Suspense and the card never waits.
export async function SkyNow({
  latitude,
  longitude,
  className,
  t,
}: {
  latitude: number;
  longitude: number;
  // The chip's look: glass over a photo, or a plain tile.
  className: string;
  t: Dictionary["weather"]["sky"];
}) {
  const forecast = await getFieldWeather({ latitude, longitude });
  const sky = forecast?.now.sky;
  if (!forecast || !sky) {
    return null;
  }
  return (
    <span
      role="img"
      aria-label={t[sky]}
      title={t[sky]}
      className={`flex size-8 shrink-0 items-center justify-center rounded-full ${className}`}
    >
      <SkyIcon sky={sky} isDay={forecast.now.isDay} />
    </span>
  );
}
