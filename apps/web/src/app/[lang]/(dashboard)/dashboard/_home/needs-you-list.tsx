"use client";

import { useState, type ReactNode } from "react";

import { Panel } from "@/components/ui/panel";
import { QueueList, type QueueItem } from "@/components/ui/queue-list";
import { format } from "@/lib/i18n/format";

const SHOWN = 5;

export type TaskFilter = "all" | "review" | "assign" | "verify" | "late";
export type TaskRow = QueueItem & { filters: TaskFilter[] };

// The admin's queue with one-tap filters. Only filters that would show
// something are offered, and none when there is a single kind of task.
export function NeedsYouList({
  rows,
  labels,
  footer,
}: {
  rows: TaskRow[];
  labels: {
    heading: string;
    none: string;
    filter: string;
    filters: Record<TaskFilter, string>;
    more: string;
  };
  footer: ReactNode;
}) {
  const [chosen, setChosen] = useState<TaskFilter>("all");
  const count = (filter: TaskFilter) =>
    filter === "all" ? rows.length : rows.filter((row) => row.filters.includes(filter)).length;
  const offered = (Object.keys(labels.filters) as TaskFilter[]).filter((key) => count(key) > 0);
  // The last task of a kind may have gone since it was chosen.
  const active = offered.includes(chosen) ? chosen : "all";
  const shown = active === "all" ? rows : rows.filter((row) => row.filters.includes(active));
  const more = shown.length - SHOWN;

  return (
    <Panel
      id="needs-you"
      title={labels.heading}
      className="flex h-full flex-col"
      action={
        offered.length > 2 ? (
          <div
            role="group"
            aria-label={labels.filter}
            className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-field p-1 [scrollbar-width:none]"
          >
            {offered.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={key === active}
                onClick={() => setChosen(key)}
                className={`min-h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap transition ${
                  key === active ? "bg-olive-950 text-white" : "text-ink-muted hover:text-ink"
                }`}
              >
                {labels.filters[key]} <span className="tabular-nums">{count(key)}</span>
              </button>
            ))}
          </div>
        ) : null
      }
    >
      {rows.length === 0 ? (
        <p className="text-sm text-ink-muted">{labels.none}</p>
      ) : (
        <QueueList items={shown.slice(0, SHOWN)} />
      )}
      <div className="mt-auto flex items-center justify-between gap-3 pt-3">
        <span className="text-[13px] text-ink-muted">
          {more > 0 ? format(labels.more, { count: more }) : ""}
        </span>
        {footer}
      </div>
    </Panel>
  );
}
