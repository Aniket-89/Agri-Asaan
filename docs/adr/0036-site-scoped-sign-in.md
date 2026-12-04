# 0036. Sign-in follows the organization's site

- Status: Proposed, on hold (owner decision, 2026-12-03). Not implemented.
- Date: 2026-12-03

## Context

All organizations share one Supabase Auth user pool. The hostname decides
only the brand on public pages (ADR 0003); after sign-in the app opens the
account's own organization, chosen from its memberships and the
`agri_active_organization` cookie.

So an account of one organization can sign in on another organization's
site. Found with the Smart Crop Doctor demo (ADR 0035): signing in on
`smartcropdoctor-demo.vercel.app` with an AgriAsaan account opens the
AgriAsaan dashboard, in AgriAsaan's brand, on Smart Crop Doctor's address.
The reverse also works.

Tenant data stays isolated: RLS limits every read to the account's own
memberships, so no Smart Crop Doctor data is visible to an AgriAsaan account
or the other way round. The problem is the white-label experience, not a
data leak.

## Proposed decision

On a hostname mapped to an organization (a verified `organization_domains`
row of an active organization), only that organization counts:

- **Site membership lookup.** A new RPC, for example
  `resolve_site_membership(p_hostname)`, `SECURITY DEFINER` with an empty
  `search_path`, executable by `authenticated` only. It returns one status
  for the caller and that hostname:
  - `unmapped`: the hostname belongs to no organization (local tools,
    preview deployments). Today's behaviour applies.
  - `member`: the caller belongs to the site's organization; also returns
    its id.
  - `no_membership`: the caller belongs to no organization yet (a new
    sign-up), so the site's join flow applies (ADR 0018).
  - `other_organization`: the caller belongs only to other organizations.
    No other organization's id is returned.

  The RPC is needed because `organization_domains` is readable only by an
  organization's members, so the app cannot tell "unmapped" from "not your
  organization" through RLS alone.

- **Sign-in.** After a successful password sign-in, `other_organization`
  signs the session out again and returns to the sign-in page with "This
  account isn't part of {brand}". Platform staff are exempt and go to
  `/platform`.
- **Active organization.** On a mapped site, `resolveActiveOrganization`
  uses the site's organization when the caller is a member, ahead of the
  cookie, and ignores other memberships. A session that reaches a site it
  does not belong to (for example one that predates this change) sees the
  same message with a sign-out button instead of the farmer join form.
- **Tests.** pgTAP for every status, including cross-tenant callers,
  `anon` denied, and no organization ids leaked for `other_organization`;
  unit tests for the sign-in decision; a browser check with AgriAsaan and
  Smart Crop Doctor accounts on both sites.

## Alternatives

- **Leave it.** Isolation already holds; only the brand switches after
  sign-in. Acceptable while demos use separate accounts, which is why this
  is on hold.
- **Separate auth per organization** (one Supabase project per customer):
  contradicts the shared multi-tenant model (AGENTS.md 6.3) and belongs to
  the dedicated-deployment option, outside the MVP.
- **Open the site's organization without refusing others**: still lands
  AgriAsaan staff in a Smart Crop Doctor context with no membership there.

## Consequences when implemented

- An auth change: it must be called out at the top of the PR, with pgTAP
  and browser checks for both organizations and both sites.
- People who belong to several organizations use each organization's own
  site, or a hostname that is not mapped, to switch between them.
- Until then, demo accounts should only be used on their own organization's
  site.
