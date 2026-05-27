## Step 5 (Roof & Installation Area) — label & UX updates

### 1. Label changes (Roof card)
- "Panels → inverter (m)" → **"Distance from Panels to Inverter (m)"**
- "Inverter → DB (m)" → **"Distance from Inverter to DB (m)"**
- "Access notes" → **"Notes"** with placeholder: *"Access via stairs or requires scaffolding to reach roof or roof requires sealing before installation"*

### 2. Car park card
- "Typical cars parked" → **"Capacity (no. of cars)"**

### 3. Inline cross-location distance fields (replaces the separate "Distances between installation areas" card)

When the user selects more than one installation area (Roof, Car park / canopy, Ground mount), each card gets its own **"Distance to [other location] (m)"** field(s) for every other selected area.

- Roof + Ground mount selected → Roof card shows "Distance to Ground Mount (m)"; Ground mount card shows "Distance to Roof (m)"
- All three selected → each card shows two distance-to fields
- Editing one side automatically mirrors to the other (single shared value per pair)
- Unselecting an area removes the corresponding field from the other cards
- The standalone "Distances between installation areas" section at the bottom is removed (now redundant)

### Technical notes
- Storage stays on `installation_area_distances` as a record keyed by an unordered pair (e.g. `"Roof|Ground mount"`) so both directions read the same value. On load, migrate any legacy `"A → B"` keys by reading both directions and using whichever is set.
- Add a small `<CrossDistanceFields currentArea={...} />` helper rendered inside each area card (Roof / Car park / Ground mount).
- No database migration needed — `installation_area_distances` already exists as JSONB.

### Files
- `src/components/audit/StepRoof.tsx` — all label updates, placeholder, inline distance fields, remove the standalone distances card.
