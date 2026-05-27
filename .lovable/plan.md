## 1. Step 5 — Roof multi-select + per-area detail cards

Schema already supports this (`proposed_installation_areas text[]`, `car_park_details jsonb`, `ground_mount_details jsonb`, `installation_area_distances jsonb`). Only the UI needs updating in `src/components/audit/StepRoof.tsx`.

- Replace the single Select for "Proposed installation area" with a checkbox group over `INSTALLATION_AREAS` writing to `proposed_installation_areas`. Keep `proposed_installation_area` synced to the first selected value for back-compat.
- Render the existing **Roof details** card only when `Roof` is selected.
- New **Car park / canopy details** card (when selected): usable area (m²), position relative to building, distance to inverter (m), typical cars parked, shading affected (textarea), notes.
- New **Ground mount details** card (when selected): usable area, position relative to building, distance to inverter, notes.
- **Cross-area distances:** when 2+ areas are selected, render an "Est. distance to [other area] (m)" input for each other selected area, stored in `installation_area_distances` keyed `"From → To"`.

## 2. Appliance picker — combobox with inline "+ Add"

Rewrite `src/components/audit/AppliancePicker.tsx` using the existing shadcn `Command` primitives.

- Remove the separate "Custom appliance" section at the bottom.
- The search input filters the appliance library live in a dropdown list.
- When the typed text has no exact match, append a final row: `+ Add "<typed value>"`. When no library entries match, that row is the only option.
- Clicking it calls `onPick({ name: typed, type: "Other" })`, which (via existing `addFromLibrary` in `StepAppliances`) creates a new card opened for editing — user fills type, load, etc. inside the card.

## 3. Move photo evidence inline to each topic

Create `src/components/audit/InlinePhotoCapture.tsx` — a small reusable component (extracted from `StepPhotos`) that takes `{ auditId, category, label, required }` and handles list/upload/remove against Supabase storage + `audit_media`.

Wire it into:
- **StepClient** — `front_of_business`
- **StepGenerator** — `generator` (required if hasGen) and `generator_nameplate`, only shown when `has_generator === "yes"`
- **StepGrid** — `db_board`, `meter_area`
- **StepRoof** — `roof` inside Roof details card; `shading` near shading concerns; `car_park` photos inside the Car park details card; `ground_mount` photos inside the Ground mount details card
- **StepAppliances** — optional `appliance` capture inside `ApplianceCard`, tagged with `load_item_id`

**`StepPhotos` becomes a final evidence + checklist step:** shows only categories not captured inline (`cable_route`, `other`), plus a read-only summary listing every required category with ✓/✗ from `audit_media`. The existing submit-blocking "missing required" gate is preserved here so nothing slips through.

## 4. Constants

Add two entries to `REQUIRED_MEDIA_CATEGORIES` in `src/lib/audit-constants.ts`:
- `car_park` — "Car park / canopy area" (required if Car park selected)
- `ground_mount` — "Ground mount area" (required if Ground mount selected)

The conditional-required check in `StepPhotos` will read `roof_site_info.proposed_installation_areas` and enforce these alongside the existing generator rule.

## Files

**New**
- `src/components/audit/InlinePhotoCapture.tsx`

**Edited**
- `src/components/audit/StepRoof.tsx`
- `src/components/audit/AppliancePicker.tsx`
- `src/components/audit/StepGenerator.tsx`
- `src/components/audit/StepClient.tsx`
- `src/components/audit/StepGrid.tsx`
- `src/components/audit/StepAppliances.tsx`
- `src/components/audit/ApplianceCard.tsx`
- `src/components/audit/StepPhotos.tsx`
- `src/lib/audit-constants.ts`

No DB migrations needed.

## Open question

For Car park / Ground mount areas, photos will be captured **inside** their detail cards on Step 5 so each area's data and evidence stay together. Say the word if you'd rather have them as separate cards lower in the step.
