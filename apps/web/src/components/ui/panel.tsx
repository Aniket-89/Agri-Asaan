import type { ReactNode } from "react";

// A cream card raised off the cream page by a neumorphic shadow. The title
// can carry an icon; an action sits to its right.
export function Panel({
  title,
  icon,
  action,
  children,
  className = "",
  id,
}: {
  title?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const headingId = title && id ? `${id}-heading` : undefined;
  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-card bg-surface p-4 shadow-raised sm:p-6 ${className}`}
    >
      {title ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2
            id={headingId}
            className="flex items-center gap-2.5 text-[15px] leading-tight font-semibold text-olive-950"
          >
            {icon ? (
              <span className="flex size-8 items-center justify-center rounded-control bg-olive-100 text-olive-700 [&>svg]:size-[18px]">
                {icon}
              </span>
            ) : null}
            {title}
          </h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}
