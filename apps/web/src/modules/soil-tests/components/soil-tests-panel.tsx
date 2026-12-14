import Link from "next/link";
import type { ReactNode } from "react";
import {
  FlaskIcon,
  PaperclipIcon,
  PencilSimpleIcon,
  PlusIcon,
} from "@phosphor-icons/react/dist/ssr";

import { Badge, buttonClass, type BadgeTone } from "@/components/ui";
import { format, type Dictionary, type Locale } from "@/lib/i18n";

import {
  rateSoilValue,
  SOIL_PARAM_SPECS,
  SOIL_PARAMS,
  type SoilParam,
  type SoilTone,
} from "../soil-params";
import type { SoilTest } from "../soil-test.service";

type Texts = Dictionary["soilTests"];

const TONES: Record<SoilTone, BadgeTone> = { good: "leaf", watch: "sun", poor: "clay" };

// Soil tests of one field (ADR 0029): the latest with a rating for each
// value, earlier tests folded below. `form` is the add/edit form when open.
export function SoilTestsPanel({
  tests,
  canEdit,
  addHref,
  editHref,
  reportHref,
  banner,
  form,
  locale,
  t,
}: {
  tests: SoilTest[];
  canEdit: boolean;
  addHref: string;
  editHref: (testId: string) => string;
  reportHref: (testId: string) => string;
  banner: ReactNode;
  form: ReactNode;
  locale: Locale;
  t: Texts;
}) {
  const [latest, ...earlier] = tests;
  const numbers = new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: 2,
  });
  const formatDate = (day: string) =>
    new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${day}T00:00:00Z`));

  return (
    <section
      id="soil-tests"
      aria-labelledby="soil-tests-heading"
      className="scroll-mt-4 rounded-card bg-surface p-4 shadow-raised sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="soil-tests-heading"
          className="flex items-center gap-2.5 text-[15px] leading-tight font-semibold text-olive-950"
        >
          <span className="flex size-8 items-center justify-center rounded-control bg-olive-100 text-olive-700">
            <FlaskIcon className="size-[18px]" aria-hidden />
          </span>
          {t.heading}
        </h2>
        {canEdit && !form ? (
          <Link
            href={addHref}
            scroll={false}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            <PlusIcon weight="bold" className="size-4" aria-hidden />
            {t.add}
          </Link>
        ) : null}
      </div>

      <div className="space-y-3">
        <p className="text-[13px] text-ink-muted">{t.intro}</p>
        {banner}
        {form}

        {!latest ? (
          <p className="rounded-xl bg-field px-3 py-2 text-sm text-ink-muted">{t.none}</p>
        ) : (
          <>
            <div className="space-y-3">
              <TestHeader
                test={latest}
                title={format(t.latest, { date: formatDate(latest.testedOn) })}
                canEdit={canEdit}
                editHref={editHref(latest.id)}
                reportHref={reportHref(latest.id)}
                t={t}
              />
              <ValueList test={latest} numbers={numbers} t={t} />
              <p className="text-xs text-ink-muted">{t.rangesNote}</p>
            </div>

            {earlier.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-[13px] font-semibold text-olive-950">{t.earlier}</h3>
                {earlier.map((test) => (
                  <details key={test.id} className="group rounded-xl bg-canvas">
                    <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                      {formatDate(test.testedOn)}
                      <span className="text-sm font-normal text-ink-muted">
                        {format(t.otherValues, {
                          count: numbers.format(Object.keys(test.values).length),
                        })}
                      </span>
                    </summary>
                    <div className="space-y-3 p-4 pt-1">
                      <TestHeader
                        test={test}
                        title={null}
                        canEdit={canEdit}
                        editHref={editHref(test.id)}
                        reportHref={reportHref(test.id)}
                        t={t}
                      />
                      <ValueList test={test} numbers={numbers} t={t} />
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

function TestHeader({
  test,
  title,
  canEdit,
  editHref,
  reportHref,
  t,
}: {
  test: SoilTest;
  title: string | null;
  canEdit: boolean;
  editHref: string;
  reportHref: string;
  t: Texts;
}) {
  const source =
    test.labName && test.sampleId
      ? format(t.labSample, { lab: test.labName, sample: test.sampleId })
      : test.sampleId
        ? format(t.sampleOnly, { sample: test.sampleId })
        : test.labName;
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="space-y-0.5">
        {title ? <h3 className="font-bold text-ink">{title}</h3> : null}
        {source ? <p className="text-sm text-ink-muted">{source}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {test.reportPath ? (
          <a
            href={reportHref}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass({ variant: "quiet", size: "sm" })}
          >
            <PaperclipIcon weight="bold" className="size-4" aria-hidden />
            {t.viewReport}
          </a>
        ) : null}
        {canEdit ? (
          <Link
            href={editHref}
            scroll={false}
            className={buttonClass({ variant: "quiet", size: "sm" })}
          >
            <PencilSimpleIcon weight="bold" className="size-4" aria-hidden />
            {t.edit}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

function ValueList({ test, numbers, t }: { test: SoilTest; numbers: Intl.NumberFormat; t: Texts }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {SOIL_PARAMS.flatMap((param) => {
        const value = test.values[param];
        return value === undefined
          ? []
          : [<ValueRow key={param} param={param} value={value} numbers={numbers} t={t} />];
      })}
    </ul>
  );
}

function ValueRow({
  param,
  value,
  numbers,
  t,
}: {
  param: SoilParam;
  value: number;
  numbers: Intl.NumberFormat;
  t: Texts;
}) {
  const { unit } = SOIL_PARAM_SPECS[param];
  const rating = rateSoilValue(param, value);
  return (
    <li className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-field px-3 py-2">
      <span className="text-sm text-ink">{t.params[param]}</span>
      <span className="flex items-center gap-2">
        <span className="font-bold text-ink tabular-nums">
          {numbers.format(value)}
          {unit === "none" ? null : (
            <span className="ml-1 text-xs font-normal text-ink-muted">{t.units[unit]}</span>
          )}
        </span>
        <Badge tone={TONES[rating.tone]}>{t.levels[rating.level]}</Badge>
      </span>
    </li>
  );
}
