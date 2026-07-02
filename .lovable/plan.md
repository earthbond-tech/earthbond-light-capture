# Plan: Earthbond Site Audit App — Product Requirements Document (DOCX)

Deliver a single DOCX to `/mnt/documents/earthbond-audit-app-PRD.docx` that engineering can use to rebuild the current Lovable app on the base Earthbond platform.

## Approach

1. Walk the current codebase (routes, step components, server functions, admin views, DB schema via `security--get_table_schema`) to ground every requirement in what actually exists today.
2. Generate the DOCX with `docx-js` (Arial, US Letter, proper H1/H2/H3, real bullet/number lists, tables for user story acceptance criteria).
3. Convert to PDF images and QA every page before delivering.

## PRD Structure

**1. Overview**
- Purpose: mobile-first field tool for solar installers to capture a standardized site audit (client, location, generator, grid, roof, appliances, photos) and submit it for admin review; admins triage, request clarifications, and export CSV data for downstream sizing/CRM.
- Goals, non-goals, success metrics.

**2. Users & Personas**
- Installer / Field Electrician (primary)
- Admin Reviewer (Earthbond ops)
- (Future) CRM / Sizing Engineer consumer

**3. Key Screens & User Flows**
- Installer: sign in (magic link) → My Audits → Create audit → 8-step wizard → Review & Submit → confirmation.
- Admin: sign in → Admin dashboard (audit list w/ filters) → Audit detail → request clarification / change status → download Summary CSV + Appliance CSV.
- Diagram-style ASCII flow for each.

**4. Cross-cutting Requirements**
- Auth (Supabase magic link), roles via `user_roles` + `has_role`, RLS.
- Autosave / draft buffer per step, offline-tolerant local restore.
- Photo capture (inline camera + upload), storage bucket layout, media categories & conditional requirements.
- GPS capture with missing-reason fallback.
- Appliance load calculations (connected kW, daily kWh, solar/backup rollups).
- Audit reference generation, status lifecycle (`draft → submitted → needs_clarification → …`).
- Mobile-first UI, accessibility, error/empty states.

**5. Open Discussion: Django vs CRM integration** (dedicated section)
- Option A: Push to Django only (source of truth for sizing).
- Option B: Push to Django + mirror summary to CRM on submit.
- Option C: CRM-first with Django pulling on demand.
- Tradeoffs table (latency, duplication, ownership, auth), decision-needed callout with questions for eng/product.

**6. Epics & User Stories** (hybrid granularity — story per step + sub-stories for complex fields, each with Gherkin AC)

- **Epic 1: Installer Authentication & Profile**
  - Sign in with magic link, session persistence, first-time profile capture, sign out.
- **Epic 2: Audit Lifecycle & Dashboard (Installer)**
  - View My Audits list, resume draft, create new audit, see status badges.
- **Epic 3: Audit Wizard — Shell**
  - Step chrome, progress, autosave indicator, draft restore, navigation guards.
- **Epic 4: Step 1 — Client & Site Contact**
  - Story: capture client/business (required). Sub-stories: business type, client rep contact, notes, front-of-business photo.
- **Epic 5: Step 2 — Location & GPS**
  - Story: address + state. Sub-stories: GPS capture, GPS missing-reason fallback, landmark.
- **Epic 6: Step 3 — Generator Information**
  - Story: has-generator gate. Sub-stories: type/size/condition/location, runtime, fuel usage + unknown flags, monthly spend, generator + nameplate photos.
- **Epic 7: Step 4 — Grid / PHCN / NEPA**
  - Story: has-grid gate. Sub-stories: reliability, hours/day, meter type, monthly spend/kWh + unknown flags, additional power equipment (UPS/ATS/etc.) with conditional photo capture.
- **Epic 8: Step 5 — Roof & Installation Area**
  - Story: installation area selection. Sub-stories: roof material/condition/direction, safe access, usable area/slope/floors, distances, shading, follow-up flag, conditional photos (roof / ground mount / car park).
- **Epic 9: Step 6 — Appliance / Load Capture**
  - Story: add appliance. Sub-stories: appliance picker/library, quantity + unit load calc, hours/days usage, solar proposal flag, outage priority, notes, aggregate totals.
- **Epic 10: Step 7 — Photos & Videos**
  - Story: required media matrix (conditional on prior answers). Sub-stories: capture vs upload, per-category thumbnails, delete, DB board & inverter location required.
- **Epic 11: Step 8 — Review & Submit**
  - Story: completeness check, submit action, immutable-after-submit rules, confirmation.
- **Epic 12: Admin Authentication & Access Control**
  - Story: admin sign in, role check via `has_role('admin')`, redirect gating.
- **Epic 13: Admin Dashboard & Review**
  - Story: list submitted audits with filters/search. Sub-stories: audit detail view, media gallery, appliance table.
- **Epic 14: Admin — Request Clarification & Status Changes**
  - Story: move audit to `needs_clarification` with note; installer sees flag and can edit/resubmit.
- **Epic 15: Data Export (CSV)**
  - Story: download full audit CSV (summary + appliances). Sub-stories: summary-only CSV, filename convention, field mapping documented as an appendix table.
- **Epic 16: Integrations — Django / CRM** (spec deferred pending decision above)
  - Placeholder stories for submit-webhook, retry, payload schema.

Each user story uses this shape:

> **Story:** As an <actor>, I want <capability> so that <value>.
> **Acceptance Criteria (Gherkin):**
> - Given …, When …, Then …
> - Given …, When …, Then …

**7. Data Model Appendix**
- Tables in use: `audits`, `generator_info`, `grid_info`, `roof_site_info`, `load_items`, `audit_media`, `electricians`, `user_roles`. Column-level list mapped from `audit-constants.ts` + schema.
- CSV field mapping (summary + appliance) taken verbatim from `getAuditCsv`.

**8. Open Questions for Product/Eng**
- Django vs CRM (Section 5)
- SLA on clarification cycle
- Offline mode depth
- Photo retention / storage limits
- Multi-tenant / company-scoped admin?

## Deliverable

`<presentation-artifact path="earthbond-audit-app-PRD.docx" mime_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document"></presentation-artifact>`

Ready to build on approval.
