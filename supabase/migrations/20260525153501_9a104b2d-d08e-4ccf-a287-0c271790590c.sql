ALTER TABLE public.roof_site_info
  ADD COLUMN IF NOT EXISTS proposed_installation_areas text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS car_park_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS ground_mount_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS installation_area_distances jsonb NOT NULL DEFAULT '{}'::jsonb;

UPDATE public.roof_site_info
SET proposed_installation_areas = ARRAY[proposed_installation_area]
WHERE proposed_installation_area IS NOT NULL
  AND proposed_installation_area <> ''
  AND (proposed_installation_areas IS NULL OR cardinality(proposed_installation_areas) = 0);