-- Onboarding a new organization (ADR 0035).
--
-- 1. Every new organization starts with the standard Indian crop list
--    (migration 20261201100000_indian_crop_list), so fields can be added
--    straight away. Organizations can still change their list afterwards.
-- 2. The crop_monitoring feature now decides whether crop monitoring is shown
--    (application change in the same release). Organizations that exist today
--    have always seen it, so they get it switched on explicitly; an
--    organization that already has a crop_monitoring row keeps its value.
--
-- No RLS policy changes. The trigger function runs as its owner so the crop
-- rows are written whoever creates the organization (platform provisioning
-- or a migration); it only ever writes the new organization's own crops.

create or replace function public.seed_standard_crops()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.tenant_crops (tenant_id, code, name_en, name_hi, category, sort_order)
  select new.id, standard.code, standard.name_en, standard.name_hi, standard.category, standard.sort_order
  from (
    values
      ('wheat', 'Wheat', 'गेहूँ', 'cereal', 10),
      ('paddy', 'Paddy', 'धान', 'cereal', 20),
      ('maize', 'Maize', 'मक्का', 'cereal', 60),
      ('bajra', 'Bajra (pearl millet)', 'बाजरा', 'cereal', 100),
      ('jowar', 'Jowar (sorghum)', 'ज्वार', 'cereal', 110),
      ('barley', 'Barley', 'जौ', 'cereal', 120),
      ('ragi', 'Ragi (finger millet)', 'रागी', 'cereal', 130),

      ('chana', 'Chana (gram)', 'चना', 'pulse', 100),
      ('arhar', 'Arhar (tur)', 'अरहर', 'pulse', 110),
      ('moong', 'Moong', 'मूँग', 'pulse', 120),
      ('urad', 'Urad', 'उड़द', 'pulse', 130),
      ('masoor', 'Masoor (lentil)', 'मसूर', 'pulse', 140),
      ('peas', 'Peas', 'मटर', 'pulse', 150),

      ('mustard', 'Mustard', 'सरसों', 'oilseed', 50),
      ('soybean', 'Soybean', 'सोयाबीन', 'oilseed', 100),
      ('groundnut', 'Groundnut', 'मूँगफली', 'oilseed', 110),
      ('sunflower', 'Sunflower', 'सूरजमुखी', 'oilseed', 120),
      ('sesame', 'Sesame', 'तिल', 'oilseed', 130),
      ('castor', 'Castor', 'अरंडी', 'oilseed', 140),
      ('linseed', 'Linseed', 'अलसी', 'oilseed', 150),

      ('sugarcane', 'Sugarcane', 'गन्ना', 'cash', 30),
      ('cotton', 'Cotton', 'कपास', 'cash', 40),
      ('jute', 'Jute', 'जूट', 'cash', 100),
      ('tobacco', 'Tobacco', 'तंबाकू', 'cash', 110),

      ('potato', 'Potato', 'आलू', 'vegetable', 100),
      ('onion', 'Onion', 'प्याज़', 'vegetable', 110),
      ('tomato', 'Tomato', 'टमाटर', 'vegetable', 120),
      ('brinjal', 'Brinjal', 'बैंगन', 'vegetable', 130),
      ('cauliflower', 'Cauliflower', 'फूलगोभी', 'vegetable', 140),
      ('cabbage', 'Cabbage', 'पत्तागोभी', 'vegetable', 150),
      ('okra', 'Okra (bhindi)', 'भिंडी', 'vegetable', 160),
      ('chilli', 'Chilli', 'मिर्च', 'vegetable', 170),
      ('garlic', 'Garlic', 'लहसुन', 'vegetable', 180),

      ('turmeric', 'Turmeric', 'हल्दी', 'spice', 100),
      ('cumin', 'Cumin', 'जीरा', 'spice', 110),
      ('coriander', 'Coriander', 'धनिया', 'spice', 120),
      ('ginger', 'Ginger', 'अदरक', 'spice', 130),

      ('mango', 'Mango', 'आम', 'fruit', 100),
      ('banana', 'Banana', 'केला', 'fruit', 110),
      ('guava', 'Guava', 'अमरूद', 'fruit', 120),
      ('kinnow', 'Kinnow', 'किन्नू', 'fruit', 130),
      ('pomegranate', 'Pomegranate', 'अनार', 'fruit', 140),
      ('papaya', 'Papaya', 'पपीता', 'fruit', 150),
      ('grapes', 'Grapes', 'अंगूर', 'fruit', 160),
      ('tea', 'Tea', 'चाय', 'fruit', 170),
      ('coconut', 'Coconut', 'नारियल', 'fruit', 180),

      ('berseem', 'Berseem', 'बरसीम', 'fodder', 100),

      ('other', 'Other', 'अन्य', 'other', 1000)
  ) as standard (code, name_en, name_hi, category, sort_order)
  on conflict (tenant_id, code) do nothing;
  return null;
end;
$$;

revoke all on function public.seed_standard_crops() from public, anon, authenticated;

create trigger organizations_seed_standard_crops
after insert on public.organizations
for each row execute function public.seed_standard_crops();

insert into public.organization_features (tenant_id, feature_key, enabled)
select organization.id, 'crop_monitoring', true
from public.organizations as organization
on conflict (tenant_id, feature_key) do nothing;
