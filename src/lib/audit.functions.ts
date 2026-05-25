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