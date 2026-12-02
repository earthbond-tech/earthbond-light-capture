import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Only audits listed here can be viewed publicly, without sign-in.
const PUBLIC_AUDIT_IDS = new Set(["60af9de8-2a45-4e5f-ac1f-072237b54574"]);

export const getSharedAudit = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ auditId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { auditId } = data;
    if (!PUBLIC_AUDIT_IDS.has(auditId)) return null;
    const [aRes, gRes, grRes, rRes, lRes, mRes] = await Promise.all([
      supabaseAdmin.from("audits").select("*").eq("id", auditId).maybeSingle(),
      supabaseAdmin.from("generator_info").select("*").eq("audit_id", auditId).maybeSingle(),
      supabaseAdmin.from("grid_info").select("*").eq("audit_id", auditId).maybeSingle(),
      supabaseAdmin.from("roof_site_info").select("*").eq("audit_id", auditId).maybeSingle(),
      supabaseAdmin.from("load_items").select("*").eq("audit_id", auditId).order("created_at"),
      supabaseAdmin.from("audit_media").select("id, media_category, media_type, file_path, load_item_id").eq("audit_id", auditId),
    ]);
    if (!aRes.data) return null;
    const a = aRes.data;
    const media = await Promise.all(
      (mRes.data ?? []).map(async (m) => {
        const name = String(m.file_path).split("/").pop() || "file";
        const [v, d] = await Promise.all([
          supabaseAdmin.storage.from("audit-media").createSignedUrl(m.file_path, 3600),
          supabaseAdmin.storage.from("audit-media").createSignedUrl(m.file_path, 3600, { download: `${m.media_category}-${name}` }),
        ]);
        return { ...m, view_url: v.data?.signedUrl ?? null, download_url: d.data?.signedUrl ?? null };
      }),
    );
    return {
      audit: {
        audit_reference: a.audit_reference, client_name: a.client_name, business_type: a.business_type,
        site_contact_name: a.site_contact_name, site_contact_phone: null, site_contact_role: a.site_contact_role,
        client_notes: a.client_notes, site_address: a.site_address, area_city: a.area_city, state: a.state,
        landmark: a.landmark, gps_captured: a.gps_captured, gps_latitude: a.gps_latitude,
        gps_longitude: a.gps_longitude, gps_missing_reason: a.gps_missing_reason,
      },
      generator: gRes.data, grid: grRes.data, roof: rRes.data, loads: lRes.data ?? [], media, reviews: [],
    };
  });
