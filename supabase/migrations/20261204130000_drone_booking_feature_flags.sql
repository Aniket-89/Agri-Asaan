-- Feature switches for drone spray and drone scan bookings.
-- Both are disabled by default; missing rows are also treated as disabled.

insert into public.organization_features (tenant_id, feature_key, enabled)
select organization.id, feature.key, false
from public.organizations as organization
cross join (values ('drone_spraying'), ('drone_scan')) as feature(key)
on conflict (tenant_id, feature_key) do update
set enabled = false;

-- Explicitly preserve presentation-only semantics. These switches never replace
-- RLS or server-side authorization; they control whether booking UI is shown.
