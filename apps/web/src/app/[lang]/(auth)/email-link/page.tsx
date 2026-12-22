import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRightIcon, EnvelopeOpenIcon } from "@phosphor-icons/react/dist/ssr";

import { AuthScreen } from "@/components/layout/auth-screen";
import { Button } from "@/components/ui";
import { emailLinkSchema } from "@/lib/auth/confirm-destinations";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { format } from "@/lib/i18n/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { continueEmailLinkAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  // The address carries a one-time token: keep it out of search results.
  return { title: t.emailLink.continue, robots: { index: false, follow: false } };
}

const headingClass = "text-2xl font-bold tracking-tight text-ink";

// The Continue step of an email link (ADR 0043). Opening the page uses
// nothing; the token is spent only when the button is tapped.
async function EmailLinkBody({
  searchParams,
  t,
  locale,
}: {
  searchParams: PageProps<"/[lang]/email-link">["searchParams"];
  t: Dictionary["emailLink"];
  locale: Locale;
}) {
  const parsed = emailLinkSchema.safeParse(await searchParams);
  if (!parsed.success) {
    redirect(withLocale(locale, "/login?error=link_invalid"));
  }
  const { token_hash, type } = parsed.data;

  // Someone already signed in on this phone: say so, because continuing
  // switches to the account the link was sent to.
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="space-y-4">
      <span
        aria-hidden="true"
        className="flex size-14 items-center justify-center rounded-card bg-brand-soft text-brand"
      >
        <EnvelopeOpenIcon className="size-8" />
      </span>
      <h1 className={headingClass}>{type === "invite" ? t.inviteTitle : t.recoveryTitle}</h1>
      <p className="text-ink-muted">{type === "invite" ? t.inviteText : t.recoveryText}</p>
      {user?.email ? (
        <p className="rounded-card bg-brand-soft px-4 py-3 text-sm text-ink">
          {format(t.signedInAs, { email: user.email })}
        </p>
      ) : null}
      <form action={continueEmailLinkAction}>
        <input type="hidden" name="token_hash" value={token_hash} />
        <input type="hidden" name="type" value={type} />
        <Button block icon={<ArrowRightIcon weight="bold" className="size-5" aria-hidden />}>
          {t.continue}
        </Button>
      </form>
      <p className="text-sm text-ink-faint">{t.notYou}</p>
    </div>
  );
}

export default async function EmailLinkPage({ searchParams }: PageProps<"/[lang]/email-link">) {
  const { locale, t } = await getDictionary();
  return (
    <AuthScreen>
      <Suspense fallback={<h1 className={headingClass}>{t.emailLink.continue}</h1>}>
        <EmailLinkBody searchParams={searchParams} t={t.emailLink} locale={locale} />
      </Suspense>
    </AuthScreen>
  );
}
