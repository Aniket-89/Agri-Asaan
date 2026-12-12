-- More satellite readings per pass (ADR 0038).
--
-- The worker's processing version s2c1-l2a-v4 stores six more field means
-- next to NDVI, NDRE and NDMI:
--   evi2   vigour in dense crops (red, near-infrared)
--   msavi2 vigour early in the season, less thrown by bare soil
--   gndvi  chlorophyll and nitrogen (green, near-infrared)
--   cire   red-edge chlorophyll index (B07 / B05 - 1); not bounded to [-1, 1]
--   ndwi   open water (green against near-infrared)
--   nbr    burnt ground and crop residue (narrow NIR against B12)
--
-- Earlier passes keep these empty; observations are append-only, so the
-- worker adds v4 rows for recent passes instead of updating old ones.
--
-- No RLS or grant changes: the worker's table-level insert grant and the
-- existing select grant to authenticated already cover new columns, and the
-- existing row policies still decide which rows anyone may read or write.

alter table public.field_observations
  add column evi2_mean numeric(4, 3),
  add column msavi2_mean numeric(4, 3),
  add column gndvi_mean numeric(4, 3),
  add column cire_mean numeric(5, 3),
  add column ndwi_mean numeric(4, 3),
  add column nbr_mean numeric(4, 3);

alter table public.field_observations
  add constraint field_observations_more_index_range check (
    (evi2_mean is null or evi2_mean between -1 and 1)
    and (msavi2_mean is null or msavi2_mean between -1 and 1)
    and (gndvi_mean is null or gndvi_mean between -1 and 1)
    and (cire_mean is null or cire_mean between -1 and 10)
    and (ndwi_mean is null or ndwi_mean between -1 and 1)
    and (nbr_mean is null or nbr_mean between -1 and 1)
  ),
  -- A pass has all six new readings or none (older processing, cloudy).
  add constraint field_observations_more_index_all_or_none check (
    num_nulls(evi2_mean, msavi2_mean, gndvi_mean, cire_mean, ndwi_mean, nbr_mean) in (0, 6)
  ),
  add constraint field_observations_more_index_not_cloudy check (
    quality <> 'cloudy' or evi2_mean is null
  );
