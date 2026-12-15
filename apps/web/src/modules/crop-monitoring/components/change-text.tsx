import { ArrowDownRightIcon, ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";

// A change in an index since the previous reading: green and up when it
// rose, red and down when it fell. Changes under 0.005 read as level.
export function ChangeText({
  change,
  formatValue,
  small = false,
  onDark = false,
}: {
  change: number;
  formatValue: (value: number) => string;
  small?: boolean;
  // On a black card, where the arrow and sign carry the meaning.
  onDark?: boolean;
}) {
  const rounded = Math.round(change * 100) / 100;
  const tone = onDark
    ? "text-white"
    : rounded > 0
      ? "text-leaf-ink"
      : rounded < 0
        ? "text-clay"
        : "text-ink-muted";
  const Icon = rounded < 0 ? ArrowDownRightIcon : ArrowUpRightIcon;
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${tone} ${
        small ? "text-xs" : "text-sm"
      }`}
    >
      {rounded !== 0 ? (
        <Icon weight="bold" className={small ? "size-3" : "size-3.5"} aria-hidden />
      ) : null}
      {rounded > 0 ? "+" : rounded < 0 ? "−" : "±"}
      {formatValue(Math.abs(rounded))}
    </span>
  );
}
