import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { EnvelopeSimpleIcon, PaperPlaneTiltIcon } from "@phosphor-icons/react/dist/ssr";
import { z } from "zod";

import { AuthScreen } from "@/components/layout/auth-screen";
import { StatusBanner } from "@/components/shared/status-banner";
import { Button, buttonClass, controlClass, Field } from "@/components/ui";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";

import { forgotPasswordAction } from "./actions";

const searchSchema = z.object({
  sent: z.literal("1").optional().catch(undefined),
  error: z
    .enum(["invalid_email", "rate_limited", "failed", "link_expired"])
    .optional()
    .catch(undefined),
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.forgotPassword.title };
}

const headingClass = "text-2xl font-bold tracking-tight text-ink";

async function ForgotPasswordBody({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/forgot-password">["searchParams"];
  t: Dictionary["forgotPassword"];
  locale: Locale;
}) {
  const search = searchSchema.parse(await searchParams);
  const backToLogin = (
    <Link
      className={buttonClass({ variant: "quiet", block: true })}
      href={withLocale(locale, "/login")}
    >
      {t.backToLogin}
    </Link>
  );

  if (search.sent) {
    return (
      <div className="space-y-4" role="status">
        <span
          aria-hidden="true"
          className="flex size-14 items-center justify-center rounded-card bg-brand-soft text-brand"
        >
          <EnvelopeSimpleIcon className="size-8" />
        </span>
        <h1 className={headingClass}>{t.sentTitle}</h1>
        <p className="text-ink-muted">{t.sentText}</p>
        {backToLogin}
      </div>
    );
  }

  return (
    <>
      <h1 className={headingClass}>{t.title}</h1>
      <p className="text-ink-muted">{t.intro}</p>
      {search.error ? <StatusBanner kind="error" text={t.errors[search.error]} /> : null}
      <form action={forgotPasswordAction} className="space-y-4">
        <Field label={t.email}>
          <input
            className={controlClass}
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
          />
        </Field>
        <Button block icon={<PaperPlaneTiltIcon weight="bold" className="size-5" aria-hidden />}>
          {t.submit}
        </Button>
      </form>
      {backToLogin}
    </>
  );
}

export default async function ForgotPasswordPage({
  searchParams,
}: PageProps<"/[lang]/forgot-password">) {
  const { locale, t } = await getDictionary();
  return (
    <AuthScreen>
      <Suspense fallback={<h1 className={headingClass}>{t.forgotPassword.title}</h1>}>
        <ForgotPasswordBody searchParams={searchParams} t={t.forgotPassword} locale={locale} />
      </Suspense>
    </AuthScreen>
  );
}
