import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const s = (max: number) => z.string().trim().min(1).max(max);
const schema = z.object({
  ref: z.string().regex(/^[A-Za-z0-9-]{4,40}$/),
  pdfBase64: z.string().min(10).max(5_000_000),
  details: z.object({
    firstName: s(100), lastName: s(100), company: s(200), address: s(500), tin: s(50),
    whatsapp: s(40), phone: s(40), email: z.string().trim().email().max(200), notes: s(2000),
  }),
  lines: z.array(z.object({ name: s(300), qty: z.number().int().min(1).max(9999), amount: z.number().min(0) })).min(1).max(500),
  total: z.number().min(0),
});

const ngn = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");

export const notifyEquipmentOrder = createServerFn({ method: "POST" })
  .inputValidator((d) => schema.parse(d))
  .handler(async ({ data }) => {
    const webhook = process.env["GOOGLE_CHAT_WEBHOOK_URL"];
    if (!webhook) return { ok: false, error: "Alerts are not configured" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const path = `${new Date().toISOString().slice(0, 10)}/${data.ref}-${crypto.randomUUID().slice(0, 8)}.pdf`;
    const bytes = Uint8Array.from(atob(data.pdfBase64), (c) => c.charCodeAt(0));
    if (String.fromCharCode(...bytes.subarray(0, 4)) !== "%PDF") return { ok: false, error: "Invalid PDF" };
    let link = "(PDF could not be saved)";
    const up = await supabaseAdmin.storage.from("equipment-orders").upload(path, bytes, { contentType: "application/pdf" });
    if (!up.error) {
      const signed = await supabaseAdmin.storage.from("equipment-orders").createSignedUrl(path, 60 * 60 * 24 * 90);
      if (signed.data) link = signed.data.signedUrl;
    } else console.error("order pdf upload failed", up.error);

    const d = data.details;
    const text = [
      `*New equipment order ${data.ref}*`,
      ``,
      `*Name:* ${d.firstName} ${d.lastName}`,
      `*Company:* ${d.company}`,
      `*Delivery address:* ${d.address}`,
      `*TIN:* ${d.tin}`,
      `*WhatsApp:* ${d.whatsapp}`,
      `*Phone:* ${d.phone}`,
      `*Email:* ${d.email}`,
      `*Notes:* ${d.notes}`,
      ``,
      ...data.lines.map((l) => `• ${l.qty} × ${l.name} — ${ngn(l.amount)}`),
      `*Total:* ${ngn(data.total)}`,
      ``,
      `PDF (link valid 90 days): ${link}`,
    ].join("\n");

    const res = await fetch(webhook, { method: "POST", headers: { "Content-Type": "application/json; charset=UTF-8" }, body: JSON.stringify({ text }) });
    if (!res.ok) {
      console.error(`Google Chat webhook failed [${res.status}]: ${await res.text()}`);
      return { ok: false, error: "Alert could not be sent" };
    }
    return { ok: true };
  });
