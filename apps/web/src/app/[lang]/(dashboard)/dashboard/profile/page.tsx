import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { TranslateIcon, UserIcon } from "@phosphor-icons/react/dist/ssr";

import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { SignOutButton } from "@/components/shared/sign-out-button";
import { Page, PageHeader, Panel, PageSkeleton } from "@/components/ui";
import { withLocale, type Dictionary, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n/dictionary";
import { resolveActiveOrganization } from "@/modules/organizations";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.profile.title };
}

// The signed-in person's account: who they are, where, the language, and
// signing out. The farmer's fourth tab; other roles open it from the avatar.
async function ProfileContent({ t, locale }: { t: Dictionary; locale: Locale }) {
  await connection();
  const context = await resolveActiveOrganization();
  if (!context) {
    redirect(withLocale(locale, "/login"));
  }
  const { data: profile } = await context.supabase
    .from("profiles")
    .select("full_name")
    .eq("id", context.user.id)
    .maybeSingle();
  const membership = context.membership;
  const rows = [
    { label: t.profile.role, value: membership ? t.shell.roles[membership.role] : "" },
    { label: t.profile.organization, value: membership?.organization.name ?? "" },
  ].filter((row) => row.value);

  return (
    <>
      <Panel title={t.profile.account} icon={<UserIcon className="size-5" />}>
        <p className="text-base font-semibold text-ink">
          {profile?.full_name || context.user.email || ""}
        </p>
        <dl className="mt-3 divide-y divide-line">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4 py-2.5">
              <dt className="text-ink-muted">{row.label}</dt>
              <dd className="text-right font-semibold text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel title={t.profile.preferences} icon={<TranslateIcon className="size-5" />}>
        <LanguageSwitcher
          current={locale}
          label={t.language.label}
          names={{ en: t.language.en, hi: t.language.hi }}
        />
      </Panel>

      <div className="rounded-[14px] bg-surface p-2 shadow-soft">
        <SignOutButton label={t.shell.signOut} />
      </div>
    </>
  );
}

export default async function ProfilePage() {
  const { locale, t } = await getDictionary();
  return (
    <Page width="narrow">
      <PageHeader title={t.profile.title} />
      <Suspense fallback={<PageSkeleton />}>
        <ProfileContent t={t} locale={locale} />
      </Suspense>
    </Page>
  );
}
