# Installer User Guide — DOCX

A 4–6 page Word document walking external electricians through running an audit on installer.earthbond.co, illustrated with mobile-viewport screenshots of each key step.

## What I need from you

To capture real screenshots of the authenticated flow (GPS, roof, appliances, photo upload, review/submit), I need to be signed in. Please reply with either:
- The email of an existing test installer account (I'll request a magic link and you paste the link back), **or**
- Confirmation that I should create a fresh test audit with a throwaway email and have you forward the magic link.

Without auth I can only capture the public landing/login pages; the rest will be placeholder boxes.

## Document outline (4–6 pages)

**Page 1 — Cover & "Before you start"**
- Title: Earthbond Installer — Site Audit Quick Guide
- Audience, what an audit captures, what to have ready (phone, client on-site, access to roof/DB/generator)
- The "I don't know" rule: ask client → choose "Client doesn't know" if offered → otherwise skip → if mandatory, get the answer before leaving

**Page 2 — Sign in & start an audit**
- Open installer.earthbond.co on your phone
- Enter email → "Continue with Google" OR magic-link sign-in
- "Start New Audit" (electrician details prefilled from profile)
- Screenshots: landing screen, sign-in, start screen

**Page 3 — Client, Location & Power (Steps 1–4)**
- Step 1 Client/site contact: business name, type, client rep
- Step 2 Location: address + **"Capture GPS"** button (allow location permission)
- Step 3 Generator: presence, kVA, fuel, runtime
- Step 4 Grid/PHCN/NEPA: availability, hours, average bill
- Screenshots: each step on mobile

**Page 4 — Roof & Appliances (Steps 5–6)**
- Step 5 Roof: material, condition, slope (°), floors, usable area, distances, shading, access
- Step 6 Appliances: add from library, edit qty/wattage/hours, see live totals (Connected kW, Daily kWh, Solar kWh, Backup kW/kWh)
- **Bulk-add tip**: add "Light" once, set Quantity = 20 and Unit load = 18 W — totals scale automatically (no need to add 20 rows)
- Critical = backup; Proposed for solar = yes — explain how those feed the summary
- Screenshots: roof form, appliance card expanded, totals card

**Page 5 — Photos, Draft & Submit (Steps 7–8)**
- Step 7 Photos/videos: tap each tile to take or upload
- **Mandatory before leaving site**:
  - Front of building/house
  - Roof (multiple angles)
  - Proposed inverter / battery location
  - Proposed panel locations (if not roof)
  - DB / electrical panel(s)
  - Appliances to be powered
  - Generator and other power equipment (if present)
- Saving a draft: progress auto-saves on every step; you can close the browser and resume from "View My Previous Audits"
- Step 8 Review & Submit: scroll the summary, fix any red "missing" items, tap Submit
- Screenshots: photo step, review screen, submit confirmation

**Page 6 — Troubleshooting & "I don't know" cheatsheet**
- GPS not working → enable location in browser settings, retry
- Photo upload stuck → check signal, the app retries automatically
- "Audit incomplete" → red items list shows what's missing
- Decision tree for unknown answers (ask client → "Client doesn't know" option → skip → if mandatory, return with answer)
- Support contact line (placeholder unless you give me one)

## Technical details

- Built with the `docx` skill (docx-js → Packer.toBuffer → /mnt/documents/earthbond-installer-guide.docx)
- US Letter, 1" margins, Arial body, Heading 1/2 styles, bullet list config, ImageRun for screenshots (embedded PNGs)
- Screenshots captured via `browser--navigate_to_sandbox` at 390×844 (iPhone) then `browser--screenshot`, saved to /tmp and embedded base64-free via `fs.readFileSync`
- QA pass: convert DOCX → PDF via LibreOffice → `pdftoppm` → read each page image, fix any clipping/overflow, re-render

## Out of scope

- No code/UI changes to the app
- No new in-app help route (DOCX only, as chosen)
- Support contact, branding logo, and any company-specific phrasing — let me know if you want a specific support email/phone or logo embedded on the cover