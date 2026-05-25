# Earthbond Site Audit — MVP Build Plan

A mobile-first web app for external electricians to capture site/load audits, plus a Solar Ops review dashboard. Backend on Lovable Cloud (Postgres + Auth + Storage). Magic-link auth by email. Designed to feel like a guided mobile flow, not a spreadsheet.

## Visual Direction

Earthbond-inspired clean utility: white background, deep green primary (`#0f6b3c`-ish in oklch), charcoal text, soft rounded cards, generous spacing, large tap targets, sticky bottom CTAs. Inter / system sans. Subtle progress bar, step chips, status badges. No purple, no gradients-for-the-sake-of-it.

## Scope (MVP)

### Electrician mobile flow (`/`)
1. **Start** — name, phone, email, optional EPC company. Buttons: Start New Audit · Continue Draft · View Previous Audits (magic link for last two).
2. **10-step guided wizard** with progress chip ("Step 5 of 10"), Back · Save Draft · Continue, autosave every change:
   - Client & Site Contact
   - Location & GPS (capture button, missing-reason picker)
   - Generator (conditional; kVA→kW estimate)
   - Grid / NEPA (conditional)
   - Roof & Installation Area
   - Appliances (card system, see below)
   - Photos & Videos (categories, required + recommended)
   - Review & Submit (warnings, confirmation checkbox)
   - Confirmation (reference number, share via WhatsApp link)
3. **Appliance capture** — sticky `+ Add Appliance` button opens slide-up sheet. Searchable library with manual entry, quantity, unit load + unit (W/kW/HP/Amps), voltage (if Amps), phase, hours/day, days/week, day/night, proposed-for-solar, outage priority, optional photo. Cards show calculated unit kW, connected load, daily kWh. Edit / Duplicate / Delete. Running summary at top.
4. **Photos** — required categories (front, roof, DB board, inverter location, generator if applicable). Optional video. Stored in Cloud storage; metadata watermark (auditor, date, GPS) displayed in admin.

### Solar Ops admin (`/admin`)
- Auth-gated (admin role).
- Audit list with filters: status, missing GPS, missing photos, unsafe roof, appliances needing review; search by client / electrician.
- Audit detail: full data, warnings panel, media gallery, appliance table, load summary.
- Actions: mark reviewed · request clarification · approve for Zoho · mark uploaded · reject.
- Exports: **Audit Summary CSV** + **Appliance Detail CSV** + media ZIP download.
- Electrician quality view: per-electrician stats (started, submitted, drafts, GPS%, photos%, avg appliances, etc.).

### Calculations
- kVA→kW estimate (× 0.8), stored alongside original.
- Unit kW from W/kW/HP/Amps×V (single or three-phase ×1.732). If Amps without voltage → mark appliance `needs_review`.
- Daily kWh = qty × unit kW × hours/day. Per-audit totals: connected, daily kWh, solar-proposed, daytime/nighttime, must-run / nice-to-have / review counts.

### Validation & warnings
- Block submission only on the hard-required fields listed in spec §27.
- Generate warning rows for "not sure" answers, missing GPS, missing recommended photos, unsafe roof, missing distances, unknown voltage.

## Data Model (Lovable Cloud / Postgres)

Tables per spec §26: `electricians`, `audits`, `generator_info`, `grid_info`, `roof_site_info`, `load_items`, `audit_media`, `audit_warnings`, `solar_ops_reviews`, plus `user_roles` (enum: `admin`, `electrician`) using the security-definer `has_role()` pattern.

**RLS:**
- Electricians: can read/write only audits where `electrician_id` matches their auth user (joined via email).
- Admins (`has_role(uid, 'admin')`): full read + status/review writes.
- Storage bucket `audit-media` (private); signed URLs for admin downloads.

## Tech / Routes

TanStack Start file routes:
- `/` — start screen
- `/audit/new` and `/audit/$id/step/$step` — wizard
- `/audit/$id/review`, `/audit/$id/submitted`
- `/my-audits` — electrician history
- `/login` — magic link
- `/admin`, `/admin/audits/$id`, `/admin/electricians`
- Server functions for CSV export, media-package zip URL, submit/review actions.

## Build Order

1. Enable Lovable Cloud, create schema + RLS + storage bucket + roles.
2. Design system tokens (green/charcoal), shared layout components (StepShell, ProgressBar, FieldCard, NotSureOption, StickyFooter).
3. Start screen + magic-link auth.
4. Wizard steps 1–5 (client → roof) with autosave + draft resume.
5. Appliance system (library, modal, cards, summary, calculations).
6. Photo upload with categories, required-photo checklist.
7. Review screen with warnings engine, submit flow, confirmation.
8. Admin dashboard: list, filters, detail, actions.
9. CSV exports (summary + appliances) and media ZIP.
10. Electrician quality stats view.

## Out of MVP

Zoho API sync, true image-pixel watermarking, offline-mode service worker (we'll do localStorage autosave + queued retry only), roof sketching, AI photo recognition, EPC company accounts, password auth, automatic proposals.

---

This is a large build. After approval I'll enable Lovable Cloud, scaffold the schema, then build in the order above. Expect to ship in iterations — first pass will get the full electrician flow + admin list/detail + CSV export working end-to-end; polish (quality stats, ZIP packaging, watermark metadata UI) follows.