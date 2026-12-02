# Show audit photos next to the answers they belong to (admin audit view)

## What the reviewer will see
- No separate "Photos & Videos" list of file paths any more. Each photo sits inside the section it was taken for, as a small thumbnail grid.
- Each thumbnail has two small actions: **Open** (full size in a new tab) and **Download**. Videos show a play tile with the same two actions.
- A short "No photo" note appears where a required photo is missing, so gaps are obvious.

## Where each photo goes
```text
Client & Site Contact   -> Front of business
Generator               -> Generator (front & back), Generator nameplate
Grid / PHCN / NEPA      -> Distribution box / electrical panel, Meter area,
                           UPS, Changeover, ATS, Autostart, Other equipment
Roof & Installation     -> Roof, Car park / canopy, Ground mount, Shading,
                           Proposed inverter / battery location, Cable route
Appliances              -> each appliance row gets its own Appliance photo
                           and Nameplate photo, matched to that exact item
Other site evidence     -> only shown if any "other" photos exist
```
- The appliance table becomes one card per appliance (name, type, qty, load, hours, kW, kWh/day) with its two photos underneath, so the reviewer sees the item and its nameplate together.
- Grid and Roof sections now show even if those forms were skipped, when they have photos.

## Technical details
- `getAuditForAdmin` (src/lib/admin.functions.ts): for each media row, create a signed URL from the private `audit-media` bucket (1 hour) plus a second signed URL with `download` option; return them on each media item.
- New `src/components/admin/MediaGallery.tsx`: takes media rows filtered by category (and optionally `load_item_id`), renders thumbnails with Open (target=_blank) and Download links.
- `src/routes/admin.audits.$id.tsx`: group media by `media_category` and by `load_item_id`; place galleries per the map above; remove the standalone media accordion; replace appliance table with per-appliance cards. Category labels reuse `audit-constants.ts`.
- No database changes.
