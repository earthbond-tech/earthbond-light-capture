## Roof fields, appliance solar/backup totals, CSV export

### 1. StepRoof — add two roof fields
In `src/components/audit/StepRoof.tsx`, inside the Roof details section (when `showRoof`):
- **Roof Slope (degrees)** → numeric input bound to existing `roof_slope_degrees` column.
- **No. of Building Floors** → numeric input bound to existing `number_of_building_floors` column.

Add both to the `F` form type, the empty default, the load mapping, and the upsert payload. No DB migration needed — both columns already exist on `roof_site_info`.

Placement: alongside the existing Material/Condition/Direction/Access grid (likely as a new 2-column row above "Usable roof area").

### 2. StepAppliances — solar & backup totals
In `src/components/audit/StepAppliances.tsx`, compute alongside the existing `totalKw` / `totalKwh`:
- **Solar kWh** = sum of `calculated_daily_kwh` where `proposed_for_solar === "Yes"`.
- **Backup Load (kW)** = sum of `calculated_total_connected_kw` where `outage_priority === "Critical"`.
- **Backup Energy (kWh)** = sum of `calculated_daily_kwh` where `outage_priority === "Critical"`.

Render them in the existing summary card at the top of the step (extend the current 2-column total card into a compact 2-row layout showing all five metrics: Total connected, Daily energy, Solar kWh, Backup Load, Backup Energy). Pure presentation — no schema change.

Note: confirm the exact stored string values for `proposed_for_solar` ("Yes") and `outage_priority` ("Critical") match what `ApplianceCard` writes; use the same constants used in that card.

### 3. CSV export — extend Audit summary
In `src/lib/audit.functions.ts` `getAuditCsv`, add rows to the `summary` array:
- Roof slope (degrees) → `r.roof_slope_degrees`
- Number of building floors → `r.number_of_building_floors`
- Solar kWh (proposed) → computed from `loads` filtered by `proposed_for_solar === "Yes"`
- Backup load (kW) → computed from `loads` filtered by `outage_priority === "Critical"`
- Backup energy (kWh) → same filter, daily kWh sum

These slot into the existing summary section (no new CSV section, no new file format).

### Files
- `src/components/audit/StepRoof.tsx`
- `src/components/audit/StepAppliances.tsx`
- `src/lib/audit.functions.ts`

No database migration required.
