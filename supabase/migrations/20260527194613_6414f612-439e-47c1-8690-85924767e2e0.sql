ALTER TABLE public.grid_info
  ADD COLUMN IF NOT EXISTS monthly_grid_kwh numeric,
  ADD COLUMN IF NOT EXISTS monthly_grid_kwh_unknown boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS additional_power_equipment text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS additional_power_equipment_other_note text;