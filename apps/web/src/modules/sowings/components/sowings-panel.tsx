import Link from "next/link";
import type { ReactNode } from "react";
import { PlantIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react/dist/ssr";

import { Button, buttonClass } from "@/components/ui";
import { format, type Dictionary, type Locale } from "@/lib/i18n";

import { SOWING_INPUTS } from "../sowing.schema";
import type { Sowing } from "../sowing.service";

type Texts = Dictionary["sowings"];

// Sowings of one field (ADR 0033): the current season in full, earlier
// seasons folded below. `form` is the "Record a sowing" form when open.
export function SowingsPanel({
  sowings,
  canEdit,
  recordHref,
  deleteAction,
  banner,
  form,
  locale,
  t,
}: {
  sowings: Sowing[];
  canEdit: boolean;
  recordHref: string;
  deleteAction: (sowingId: string) => (formData: FormData) => Promise<void>;
  banner: ReactNode;
  form: ReactNode;
  locale: Locale;
  t: Texts;
}) {
  const [latest, ...earlier] = sowings;
  const formatDate = (day: string) =>
    new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${day}T00:00:00Z`));

  return (
    <section
      id="sowing"
      aria-labelledby="sowing-heading"
      className="scroll-mt-4 rounded-card bg-surface p-4 shadow-raised sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="sowing-heading"
          className="flex items-center gap-2.5 text-[15px] leading-tight font-semibold text-olive-950"
        >
          <span className="flex size-8 items-center justify-center rounded-control bg-olive-100 text-olive-700">
            <PlantIcon className="size-[18px]" aria-hidden />
          </span>
          {t.heading}
        </h2>
        {canEdit && !form ? (
          <Link
            href={recordHref}
            scroll={false}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            <PlusIcon weight="bold" className="size-4" aria-hidden />
            {t.record}
          </Link>
        ) : null}
      </div>

      <div className="space-y-3">
        <p className="text-[13px] text-ink-muted">{t.intro}</p>
        {banner}
        {form}

        {!latest ? (
          <p className="rounded-control bg-field px-3 py-2 text-sm text-ink-muted">{t.none}</p>
        ) : (
          <>
            <div className="space-y-3">
              <h3 className="text-[13px] font-semibold text-ink-muted">{t.latest}</h3>
              <SowingDetails
                sowing={latest}
                date={formatDate(latest.sownOn)}
                canEdit={canEdit}
                deleteAction={deleteAction(latest.id)}
                t={t}
              />
            </div>

            {earlier.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-[13px] font-semibold text-olive-950">{t.earlier}</h3>
                {earlier.map((sowing) => (
                  <details key={sowing.id} className="group rounded-control bg-canvas">
                    <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                      {format(t.seasons[sowing.season.season], { years: sowing.season.years })}
                      <span className="text-sm font-normal text-ink-muted">{sowing.cropName}</span>
                    </summary>
                    <div className="p-4 pt-1">
                      <SowingDetails
                        sowing={sowing}
                        date={formatDate(sowing.sownOn)}
                        canEdit={canEdit}
                        deleteAction={deleteAction(sowing.id)}
                        t={t}
                      />
                    </div>
                  </details>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}

function SowingDetails({
  sowing,
  date,
  canEdit,
  deleteAction,
  t,
}: {
  sowing: Sowing;
  date: string;
  canEdit: boolean;
  deleteAction: (formData: FormData) => Promise<void>;
  t: Texts;
}) {
  const inputs = SOWING_INPUTS.filter((kind) => sowing.inputs[kind]);
  return (
    <div className="space-y-3">
      <div className="space-y-0.5">
        <p className="font-bold text-ink">
          {sowing.cropName}
          <span className="font-normal text-ink-muted">
            {" · "}
            {format(t.seasons[sowing.season.season], { years: sowing.season.years })}
          </span>
        </p>
        <p className="text-sm text-ink-muted">
          {format(t.sownOnDate, { date })} · {sowing.variety ?? t.noVariety}
        </p>
      </div>
      {inputs.length === 0 ? (
        <p className="text-sm text-ink-muted">{t.noInputs}</p>
      ) : (
        <dl className="grid gap-2 sm:grid-cols-2">
          {inputs.map((kind) => (
            <div key={kind} className="rounded-control bg-field px-3 py-2">
              <dt className="text-xs text-ink-muted">{t.inputs[kind]}</dt>
              <dd className="text-sm text-ink">{sowing.inputs[kind]}</dd>
            </div>
          ))}
        </dl>
      )}
      {canEdit ? (
        // Folded so a stray tap cannot delete; plain <details>, no JavaScript.
        <details className="group">
          <summary
            className={`${buttonClass({ variant: "quiet", size: "sm" })} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
          >
            <TrashIcon weight="bold" className="size-4" aria-hidden />
            {t.delete}
          </summary>
          <form action={deleteAction} className="mt-2 space-y-2 rounded-control bg-clay-soft p-3">
            <p className="text-sm text-clay">{t.deleteConfirm}</p>
            <Button variant="danger" size="sm">
              {t.deleteConfirmButton}
            </Button>
          </form>
        </details>
      ) : null}
    </div>
  );
}
