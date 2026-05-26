
# Admin Dashboard + Autosave / Offline Draft Buffer

Two independent features. Build admin dashboard first (new surface), then layer autosave into existing step components.

---

## 1. Admin Dashboard

### Access control
- Add an `admin` role assignment path. Roles already exist (`user_roles` table, `has_role()` SECURITY DEFINER, default new users get `electrician`). No schema change needed — promotion happens by inserting a row in `user_roles` with `role = 'admin'` via SQL (one-off per user, documented in plan output).
- New pathless layout route `src/routes/_admin.tsx`:
  - `beforeLoad`: call a new `requireAdmin` server fn that uses `requireSupabaseAuth` + checks `has_role(userId, 'admin')`. If not admin → `throw redirect({ to: '/' })`.
  - Renders `<Outlet />` with an admin top bar (title "Earthbond Admin", link to `/admin`, sign out).

### Routes
- `src/routes/_admin/admin.index.tsx` → `/admin`
  - List of every audit across all users.
  - Columns: reference, client name, electrician (name + email), status badge, submitted_at, city/state, appliance count, action (View).
  - Filters: status (`draft | submitted | needs_clarification | approved | rejected | uploaded`), search (client name / reference / electrician email), missing-GPS toggle.
  - Sortable by submitted_at desc (default).
- `src/routes/_admin/admin.audits.$id.tsx` → `/admin/audits/$id`
  - Full read-only audit view — reuse the `StepReview` accordion layout but in admin mode (no edit/navigate icons; show electrician identity at top).
  - Action bar: **Mark reviewed**, **Request clarification** (textarea → inserts `solar_ops_reviews` row + flips `audits.audit_status` to `needs_clarification`), **Approve**, **Reject**, **Download CSV**.

### Server functions (`src/lib/admin.functions.ts`, thin file — only `createServerFn` exports)
All `.middleware([requireSupabaseAuth])` + admin guard inside handler (`has_role` check; throw 403 otherwise). Use `supabaseAdmin` for reads so admin sees all rows regardless of RLS:
- `listAllAudits({ status?, search?, missingGps? })` → joins `audits` + `electricians` + `load_items` count.
- `getAuditForAdmin({ auditId })` → full bundle: audit, generator, grid, roof, load items, media, electrician, prior reviews.
- `setAuditStatus({ auditId, status, notes? })` → updates `audits.audit_status` + inserts `solar_ops_reviews` row with `reviewer_id = auth.uid()`.

CSV download reuses existing `getAuditCsv` (already implemented).

### Update home (`/`) and `/my-audits`
- If current user has admin role, show an "Admin Dashboard" link on the start screen. Read role via a small `getMyRoles` server fn cached in TanStack Query.

---

## 2. Autosave + Offline Draft Buffer

### Behavior
- Every wizard step component (`StepClient`, `StepLocation`, `StepGenerator`, `StepGrid`, `StepRoof`, `StepAppliances`, `StepPhotos`) gets debounced autosave on form change (1.5 s debounce).
- On every form change → write to `localStorage` immediately (synchronous local draft buffer keyed by `eb-draft:<auditId>:<stepKey>`).
- Debounced timer → call the existing per-step save server fn. On success: clear that local key + show subtle "Saved" indicator in the wizard header. On failure (offline / network / 5xx): keep local key, mark indicator "Saved locally — will sync".
- On step mount: if a local draft exists for that step and is newer than server `updated_at`, hydrate form from local draft and show "Restored unsaved changes" toast.
- "Save & Continue" button still works as today (forces flush + navigate).

### Offline queue
- Single shared module `src/lib/draft-buffer.ts`:
  - `saveLocal(auditId, stepKey, payload)` — writes `{ payload, savedAt }` to localStorage.
  - `clearLocal(auditId, stepKey)`.
  - `readLocal(auditId, stepKey)`.
  - `useAutosave({ auditId, stepKey, value, save })` hook — debounces, calls `save`, manages status (`idle | saving | saved | offline`).
  - `flushPending(auditId)` — on `window.online` event and on app mount, iterate all `eb-draft:<auditId>:*` keys and retry their server save fn via a small registry.
- Status indicator rendered inside `WizardChrome` header (small dot + text: "Saving…", "Saved", "Saved locally").

### Scope notes
- Photos step: only the metadata (caption, category mapping) autosaves locally; actual file uploads still require network and are not queued offline (out of MVP).
- No schema changes for autosave.

---

## Technical Details

**New files**
- `src/routes/_admin.tsx`
- `src/routes/_admin/admin.index.tsx`
- `src/routes/_admin/admin.audits.$id.tsx`
- `src/lib/admin.functions.ts`
- `src/lib/draft-buffer.ts` (hook + localStorage helpers + online listener)
- One migration: none required (roles + reviews tables already exist). A separate manual SQL snippet will be shown so the user can promote their own account to admin.

**Edited files**
- `src/components/audit/WizardChrome.tsx` — accept `saveStatus` prop, render indicator.
- Each `Step*.tsx` — wire `useAutosave` and local-draft hydration.
- `src/routes/index.tsx` and `src/routes/my-audits.tsx` — conditional "Admin Dashboard" link.
- `src/routeTree.gen.ts` — regenerated automatically by the router plugin.

**Admin promotion (run once after deploy, from Cloud SQL):**
```text
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'you@example.com'
on conflict do nothing;
```

---

## Open question

Should the admin dashboard list **all audits including drafts**, or only **submitted+ audits** (submitted / needs_clarification / approved / rejected / uploaded)? Drafts are noisy but useful for spotting electricians who started but never finished. Default in this plan: show everything with a status filter defaulting to "Submitted+".
