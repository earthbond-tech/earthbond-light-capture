## Step 4 (Grid) — additions

### 1. Monthly kWh from NEPA (grid-only)

When `has_grid === "yes"`, add a new field next to "Monthly grid spend (₦)":
- **Average monthly grid consumption (kWh)** — number input
- "Client doesn't know" checkbox alongside it (same pattern as spend/hours)

### 2. Additional power equipment + per-item photo (always shown)

Render a **"Other power equipment on site"** card at the bottom of Step 4 regardless of the grid answer — sites with no NEPA can still have a changeover, ATS, UPS, etc. Single multi-select checkbox group:
- UPS
- Changeover switch
- ATS (Automatic Transfer Switch)
- Autostart
- Other

For each checked item, an inline `InlinePhotoCapture` block appears directly under that checkbox labelled **"Photo of [item]"** (required). Selecting nothing is valid — the card shows a quiet helper line "Select any that apply, then add a photo for each".

If "Other" is selected, a small free-text input appears so the user can name the device.

Page reads top-to-bottom: grid yes/no → (grid details if yes) → electrical photos (DB / meter) → other power equipment.

### 3. Schema changes (`grid_info`)

Add columns:
- `monthly_grid_kwh numeric` (nullable)
- `monthly_grid_kwh_unknown boolean default false`
- `additional_power_equipment text[] default '{}'`
- `additional_power_equipment_other_note text` (nullable)

### 4. Media categories (`src/lib/audit-constants.ts`)

Extend `MediaCategory` with an optional `requiredIfEquipment?: string` flag and add:
- `ups`, `changeover`, `ats`, `autostart`, `other_equipment`

Each marked required when the matching equipment is selected. `StepPhotos` checklist iterates `REQUIRED_MEDIA_CATEGORIES`; extend the conditional gate to read `grid_info.additional_power_equipment`.

### 5. Files

**DB migration**
- Add the four columns to `grid_info`.

**Edited**
- `src/components/audit/StepGrid.tsx` — new kWh field (grid-only); equipment multi-select card (always shown) with inline `InlinePhotoCapture` per selection; save logic for new columns.
- `src/lib/audit-constants.ts` — new `MediaCategory` flag + 5 new entries.
- `src/components/audit/StepPhotos.tsx` — extend conditional-required gate to include `additional_power_equipment`.
- `src/lib/audit.functions.ts` / CSV export — include the new fields.

No changes needed to `InlinePhotoCapture.tsx` — it already accepts an arbitrary `category`.
