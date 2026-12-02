import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function assertAdmin(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin role required");
}

export const getMyRoles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { roles: (data ?? []).map((r) => r.role) };
  });

export const listAllAudits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        status: z.string().optional(),
        search: z.string().optional(),
        missingGps: z.boolean().optional(),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);

    let q = supabaseAdmin
      .from("audits")
      .select(
        "id, audit_reference, client_name, audit_status, area_city, state, gps_captured, created_at, submitted_at, user_id",
      )
      .order("created_at", { ascending: false })
      .limit(500);

    if (data.status && data.status !== "all") q = q.eq("audit_status", data.status as any);
    if (data.missingGps) q = q.eq("gps_captured", false);
    if (data.search) {
      const s = data.search.replace(/[%_]/g, "");
      q = q.or(`client_name.ilike.%${s}%,audit_reference.ilike.%${s}%`);
    }

    const { data: audits, error } = await q;
    if (error) throw new Error(error.message);

    const userIds = Array.from(new Set((audits ?? []).map((a) => a.user_id).filter(Boolean) as string[]));
    const { data: elecs } = await supabaseAdmin
      .from("electricians")
      .select("user_id, full_name, email")
      .in("user_id", userIds.length ? userIds : ["00000000-0000-0000-0000-000000000000"]);
    const elecMap = new Map((elecs ?? []).map((e) => [e.user_id, e]));

    const auditIds = (audits ?? []).map((a) => a.id);
    const { data: loads } = await supabaseAdmin
      .from("load_items")
      .select("audit_id")
      .in("audit_id", auditIds.length ? auditIds : ["00000000-0000-0000-0000-000000000000"]);
    const loadCounts = new Map<string, number>();
    for (const l of loads ?? []) loadCounts.set(l.audit_id, (loadCounts.get(l.audit_id) ?? 0) + 1);

    return (audits ?? []).map((a) => ({
      ...a,
      electrician_name: elecMap.get(a.user_id ?? "")?.full_name ?? null,
      electrician_email: elecMap.get(a.user_id ?? "")?.email ?? null,
      appliance_count: loadCounts.get(a.id) ?? 0,
    }));
  });

export const getAuditForAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ auditId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { auditId } = data;
    const [aRes, gRes, grRes, rRes, lRes, mRes, revRes] = await Promise.all([
      supabaseAdmin.from("audits").select("*").eq("id", auditId).maybeSingle(),
      supabaseAdmin.from("generator_info").select("*").eq("audit_id", auditId).maybeSingle(),
      supabaseAdmin.from("grid_info").select("*").eq("audit_id", auditId).maybeSingle(),
      supabaseAdmin.from("roof_site_info").select("*").eq("audit_id", auditId).maybeSingle(),
      supabaseAdmin.from("load_items").select("*").eq("audit_id", auditId).order("created_at"),
      supabaseAdmin.from("audit_media").select("*").eq("audit_id", auditId),
      supabaseAdmin.from("solar_ops_reviews").select("*").eq("audit_id", auditId).order("reviewed_at", { ascending: false }),
    ]);
    if (aRes.error) throw new Error(aRes.error.message);
    if (!aRes.data) throw new Error("Audit not found");

    let electrician = null as any;
    if (aRes.data.user_id) {
      const { data: e } = await supabaseAdmin
        .from("electricians")
        .select("full_name, email, phone, company")
        .eq("user_id", aRes.data.user_id)
        .maybeSingle();
      electrician = e;
    }

    return {
      audit: aRes.data,
      generator: gRes.data,
      grid: grRes.data,
      roof: rRes.data,
      loads: lRes.data ?? [],
      media: await Promise.all(
        (mRes.data ?? []).map(async (m: any) => {
          const name = String(m.file_path).split("/").pop() || "file";
          const [v, d] = await Promise.all([
            supabaseAdmin.storage.from("audit-media").createSignedUrl(m.file_path, 3600),
            supabaseAdmin.storage.from("audit-media").createSignedUrl(m.file_path, 3600, { download: `${m.media_category}-${name}` }),
          ]);
          return { ...m, view_url: v.data?.signedUrl ?? null, download_url: d.data?.signedUrl ?? null };
        }),
      ),
      reviews: revRes.data ?? [],
      electrician,
    };
  });

const StatusSchema = z.enum([
  "draft",
  "submitted",
  "needs_clarification",
  "approved",
  "rejected",
  "uploaded",
]);

export const setAuditStatusAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        auditId: z.string().uuid(),
        status: StatusSchema,
        notes: z.string().trim().max(2000).optional().nullable(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);

    const updates: any = {
      audit_status: data.status,
      reviewed_at: new Date().toISOString(),
      reviewed_by: context.userId,
    };
    const { error: upErr } = await supabaseAdmin
      .from("audits")
      .update(updates)
      .eq("id", data.auditId);
    if (upErr) throw new Error(upErr.message);

    const reviewStatus =
      data.status === "needs_clarification" ? "clarification_requested" : data.status;

    const { error: revErr } = await supabaseAdmin.from("solar_ops_reviews").insert({
      audit_id: data.auditId,
      reviewer_id: context.userId,
      review_status: reviewStatus,
      review_notes: data.notes ?? null,
      clarification_requested: data.status === "needs_clarification",
      clarification_message: data.status === "needs_clarification" ? data.notes ?? null : null,
    });
    if (revErr) throw new Error(revErr.message);

    return { ok: true };
  });

export const getAuditCsvAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ auditId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const sb = supabaseAdmin;
    const [aRes, gRes, grRes, rRes, lRes, mRes] = await Promise.all([
      sb.from("audits").select("*").eq("id", data.auditId).maybeSingle(),
      sb.from("generator_info").select("*").eq("audit_id", data.auditId).maybeSingle(),
      sb.from("grid_info").select("*").eq("audit_id", data.auditId).maybeSingle(),
      sb.from("roof_site_info").select("*").eq("audit_id", data.auditId).maybeSingle(),
      sb.from("load_items").select("*").eq("audit_id", data.auditId).order("created_at"),
      sb.from("audit_media").select("media_category,media_type,file_path").eq("audit_id", data.auditId),
    ]);
    if (aRes.error) throw new Error(aRes.error.message);
    if (!aRes.data) throw new Error("Audit not found");

    const esc = (v: any) => {
      if (v === null || v === undefined) return "";
      const s = String(v);
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const toCsv = (rows: any[][]) => rows.map((r) => r.map(esc).join(",")).join("\r\n");

    const a: any = aRes.data;
    const g: any = gRes.data ?? {};
    const gr: any = grRes.data ?? {};
    const r: any = rRes.data ?? {};
    const loads: any[] = lRes.data ?? [];
    const media: any[] = mRes.data ?? [];

    const totalKw = loads.reduce((s, i) => s + (Number(i.calculated_total_connected_kw) || 0), 0);
    const totalKwh = loads.reduce((s, i) => s + (Number(i.calculated_daily_kwh) || 0), 0);
    const solarKwh = loads
      .filter((i) => String(i.proposed_for_solar ?? "").toLowerCase() === "yes")
      .reduce((s, i) => s + (Number(i.calculated_daily_kwh) || 0), 0);
    const largestLoadKw = loads.reduce(
      (m, i) => Math.max(m, Number(i.calculated_unit_kw ?? i.calculated_total_connected_kw ?? 0) || 0),
      0
    );
    const backupKw = loads
      .filter((i) => String(i.outage_priority ?? "").toLowerCase() === "critical")
      .reduce((s, i) => s + (Number(i.calculated_total_connected_kw) || 0), 0);
    const backupKwh = loads
      .filter((i) => String(i.outage_priority ?? "").toLowerCase() === "critical")
      .reduce((s, i) => s + (Number(i.calculated_daily_kwh) || 0), 0);

    const summary: [string, any][] = [
      ["Audit reference", a.audit_reference],
      ["Status", a.audit_status],
      ["Submitted at", a.submitted_at],
      ["Created at", a.created_at],
      ["Client / business", a.client_name],
      ["Business type", a.business_type],
      ["Client rep name", a.site_contact_name],
      ["Client rep phone", a.site_contact_phone],
      ["Client rep role", a.site_contact_role],
      ["Client notes", a.client_notes],
      ["Address", a.site_address],
      ["Area / city", a.area_city],
      ["State", a.state],
      ["Landmark", a.landmark],
      ["GPS captured", a.gps_captured],
      ["GPS latitude", a.gps_latitude],
      ["GPS longitude", a.gps_longitude],
      ["GPS missing reason", a.gps_missing_reason],
      ["Has generator", g.has_generator],
      ["Generator type", g.generator_type],
      ["Generator size", g.generator_size],
      ["Generator size unit", g.generator_size_unit],
      ["Generator condition", g.generator_condition],
      ["Generator location", g.generator_location],
      ["Generator runtime hrs/day", g.generator_runtime_hours_per_day],
      ["Fuel usage qty (L)", g.fuel_usage_quantity],
      ["Fuel usage period", g.fuel_usage_period],
      ["Fuel price (₦/L)", g.current_fuel_price],
      ["Fuel price unknown", g.fuel_price_unknown],
      ["Monthly generator spend (₦)", g.monthly_generator_spend_ngn],
      ["Generator spend unknown", g.generator_spend_unknown],
      ["Has Grid/ PHCN / NEPA", gr.has_grid],
      ["Grid reliability", gr.grid_reliability],
      ["Grid hours/day", gr.grid_hours_per_day],
      ["Grid hours unknown", gr.grid_hours_unknown],
      ["Meter type", gr.meter_type],
      ["Monthly grid spend (₦)", gr.monthly_grid_spend_ngn],
      ["Grid spend unknown", gr.grid_spend_unknown],
      ["Monthly grid consumption (kWh)", gr.monthly_grid_kwh],
      ["Grid kWh unknown", gr.monthly_grid_kwh_unknown],
      ["Additional power equipment", Array.isArray(gr.additional_power_equipment) ? gr.additional_power_equipment.join("; ") : ""],
      ["Additional equipment note", gr.additional_power_equipment_other_note],
      ["Installation area(s)", Array.isArray(r.proposed_installation_areas) ? r.proposed_installation_areas.join("; ") : r.proposed_installation_area],
      ["Inverter / battery location", r.proposed_inverter_battery_location],
      ["Roof material", r.roof_material],
      ["Roof condition", r.roof_condition],
      ["Roof direction", r.roof_direction],
      ["Safe access", r.roof_access_possible],
      ["Usable area (m²)", r.usable_roof_area_sqm],
      ["Roof slope (degrees)", r.roof_slope_degrees],
      ["Number of building floors", r.number_of_building_floors],
      ["Panels → inverter (m)", r.distance_panels_to_inverter_m],
      ["Inverter → DB (m)", r.distance_inverter_to_db_m],
      ["Shading", Array.isArray(r.shading_concerns) ? r.shading_concerns.join("; ") : ""],
      ["Access notes", r.roof_access_notes],
      ["Roof follow-up required", r.roof_follow_up_required],
      ["Appliance count", loads.length],
      ["Total connected (kW)", totalKw.toFixed(3)],
      ["Total daily (kWh)", totalKwh.toFixed(2)],
      ["Solar kWh (proposed)", solarKwh.toFixed(2)],
      ["Single largest load (kW)", largestLoadKw.toFixed(3)],
      ["Backup load (kW)", backupKw.toFixed(3)],
      ["Backup energy (kWh)", backupKwh.toFixed(2)],
      ["Media count", media.length],
    ];
    const summaryCsv = toCsv([["Field", "Value"], ...summary]);

    const applianceHeader = [
      "Appliance", "Type", "Quantity", "Unit load", "Unit",
      "Hours/day", "Days/week", "Connected kW", "Daily kWh",
      "Proposed for solar", "Outage priority", "Notes",
    ];
    const applianceRows = loads.map((l) => [
      l.appliance_name, l.appliance_type, l.quantity, l.unit_load, l.load_unit,
      l.hours_used_per_day, l.days_used_per_week,
      l.calculated_total_connected_kw, l.calculated_daily_kwh,
      l.proposed_for_solar, l.outage_priority, l.notes,
    ]);
    const csv =
      "Audit summary\r\n" + summaryCsv +
      "\r\n\r\nAppliances\r\n" + toCsv([applianceHeader, ...applianceRows]) + "\r\n";

    const baseName = a.audit_reference || `audit-${data.auditId.slice(0, 8)}`;
    const filename = `${baseName}.csv`;
    const summaryFilename = `${baseName}-summary.csv`;
    const summaryOnlyCsv = "Audit summary\r\n" + summaryCsv + "\r\n";
    return { filename, csv, summaryFilename, summaryCsv: summaryOnlyCsv };
  });

