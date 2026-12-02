import type { ReactNode } from "react";

// A section title on the canvas (outside a card): a short primary-green mark,
// the title, an optional one-line description and an optional link on the
// right, such as "See all".
export function SectionHeading({
  id,
  title,
  description,
  action,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <span aria-hidden className="h-4 w-1 shrink-0 rounded-full bg-leaf" />
        <h2 id={id} className="text-lg font-semibold text-ink">
          {title}
        </h2>
        {action ? <div className="ml-auto">{action}</div> : null}
      </div>
      {description ? <p className="text-[13px] text-ink-muted">{description}</p> : null}
    </div>
  );
}
