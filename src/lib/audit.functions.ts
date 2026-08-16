import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const ProfileSchema = z.object({
  name: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().email().max(255).optional().nullable(),
  company: z.string().trim().max(160).optional().nullable(),
});

export const createAuditForCurrentUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ profile: ProfileSchema.optional() }).parse(input))
  .handler(async ({ data, context }) => {
    const profile = data.profile ?? {};
    const sessionEmail = typeof context.claims.email === "string" ? context.claims.email : null;
    const email = sessionEmail ?? profile.email ?? `${context.userId}@earthbond.local`;
    const fullName = profile.name || email || profile.phone || "Site auditor";

    const { data: existingElectrician, error: electricianReadError } = await supabaseAdmin
      .from("electricians")
      .select("id")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (electricianReadError) throw new Error(electricianReadError.message);

    const electricianPayload = {
      user_id: context.userId,
      full_name: fullName,
      phone: profile.phone || null,
      email,
      company: profile.company || null,
      last_login_at: new Date().toISOString(),
    };

    const electricianResult = existingElectrician
      ? await supabaseAdmin.from("electricians").update(electricianPayload).eq("id", existingElectrician.id)
      : await supabaseAdmin.from("electricians").insert(electricianPayload);
    if (electricianResult.error) throw new Error(electricianResult.error.message);

    const { data: audit, error: auditError } = await supabaseAdmin
      .from("audits")
      .insert({ user_id: context.userId })
      .select("id")
      .single();
    if (auditError) throw new Error(auditError.message);

    return { auditId: audit.id };
  });

export const submitAuditForCurrentUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ auditId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: audit, error: readError } = await context.supabase
      .from("audits")
      .select("id,audit_status,user_id")
      .eq("id", data.auditId)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    if (!audit || audit.user_id !== context.userId) throw new Error("Audit not found");
    if (audit.audit_status === "submitted") return { ok: true };
    if (!["draft", "needs_clarification"].includes(audit.audit_status)) {
      throw new Error("This audit can no longer be submitted");
    }

    const { error: updateError } = await supabaseAdmin
      .from("audits")
      .update({ audit_status: "submitted", submitted_at: new Date().toISOString() })
      .eq("id", data.auditId)
      .eq("user_id", context.userId);
    if (updateError) throw new Error(updateError.message);

    return { ok: true };
  });
function csvEscape(v: any): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows: (string | number | boolean | null | undefined)[][]): string {
  return rows.map((r) => r.map(csvEscape).join(",")).join("\r\n");
}

export const getAuditCsv = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ auditId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { auditId } = data;
    const sb = context.supabase;

    const [aRes, gRes, grRes, rRes, lRes, mRes] = await Promise.all([
      sb.from("audits").select("*").eq("id", auditId).maybeSingle(),
      sb.from("generator_info").select("*").eq("audit_id", auditId).maybeSingle(),
      sb.from("grid_info").select("*").eq("audit_id", auditId).maybeSingle(),
      sb.from("roof_site_info").select("*").eq("audit_id", auditId).maybeSingle(),
      sb.from("load_items").select("*").eq("audit_id", auditId).order("created_at"),
      sb.from("audit_media").select("media_category,media_type,file_path").eq("audit_id", auditId),
    ]);
    if (aRes.error) throw new Error(aRes.error.message);
    if (!aRes.data) throw new Error("Audit not found");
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
    const appliancesCsv = toCsv([applianceHeader, ...applianceRows]);

    const csv =
      "Audit summary\r\n" + summaryCsv +
      "\r\n\r\nAppliances\r\n" + appliancesCsv + "\r\n";

    const baseName = a.audit_reference || `audit-${auditId.slice(0, 8)}`;
    const filename = `${baseName}.csv`;
    const summaryFilename = `${baseName}-summary.csv`;
    const summaryOnlyCsv = "Audit summary\r\n" + summaryCsv + "\r\n";
    return { filename, csv, summaryFilename, summaryCsv: summaryOnlyCsv };
  });

