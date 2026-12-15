"use client";

import Form from "next/form";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";

export type FilterSelect = {
  name: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
};

// Search and filters in one row. Choosing from a menu applies at once; the
// search applies on Enter or with its button, also without JavaScript.
export function FilterBar({
  action,
  day,
  query,
  selects,
  labels,
}: {
  action: string;
  // Keeps the chosen day while filtering it.
  day?: string;
  query: string;
  selects: FilterSelect[];
  labels: { search: string; submit: string };
}) {
  return (
    <Form action={action} scroll={false} role="search" className="flex flex-wrap gap-2.5">
      {day ? <input type="hidden" name="day" value={day} /> : null}
      <label className="relative min-w-0 flex-1 basis-72">
        <span className="sr-only">{labels.search}</span>
        <MagnifyingGlassIcon
          className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-ink-faint"
          aria-hidden
        />
        <input
          name="q"
          type="search"
          defaultValue={query}
          maxLength={60}
          placeholder={labels.search}
          className="min-h-11 w-full rounded-full bg-surface pr-24 pl-11 text-[16px] text-ink shadow-soft placeholder:text-ink-faint focus:ring-2 focus:ring-brand/50 focus:outline-none lg:text-sm"
        />
        <button className="absolute top-1/2 right-1.5 min-h-8 -translate-y-1/2 rounded-full bg-olive-950 px-4 text-[13px] font-semibold text-white">
          {labels.submit}
        </button>
      </label>
      {selects.length > 0 ? (
        <div className="-mx-4 flex scrollbar-none gap-2.5 overflow-x-auto px-4 pb-2 max-sm:w-screen sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {selects.map((select) => (
            <select
              key={select.name}
              name={select.name}
              aria-label={select.label}
              defaultValue={select.value}
              onChange={(event) => event.currentTarget.form?.requestSubmit()}
              className={`min-h-11 max-w-56 shrink-0 cursor-pointer rounded-full px-4 text-[16px] font-medium shadow-soft focus:ring-2 focus:ring-brand/50 focus:outline-none lg:text-sm ${
                select.value ? "bg-olive-950 text-white" : "bg-surface text-ink"
              }`}
            >
              <option value="">{select.label}</option>
              {select.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ))}
        </div>
      ) : null}
    </Form>
  );
}
