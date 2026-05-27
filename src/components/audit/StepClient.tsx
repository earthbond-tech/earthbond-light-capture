import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WizardChrome } from "./WizardChrome";
import { InlinePhotoCapture } from "./InlinePhotoCapture";
import { BUSINESS_TYPES, SITE_CONTACT_ROLES } from "@/lib/audit-constants";
import { toast } from "sonner";
import { useAutosave, pickHydration, clearLocal } from "@/lib/draft-buffer";


export function StepClient({ auditId }: { auditId: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState({
    client_name: "", business_type: "",
    site_contact_name: "", site_contact_phone: "", site_contact_role: "",
    client_notes: "",
  });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("audits").select("client_name,business_type,site_contact_name,site_contact_phone,site_contact_role,client_notes,updated_at").eq("id", auditId).maybeSingle();
      const serverValue = {
        client_name: data?.client_name ?? "",
        business_type: data?.business_type ?? "",
        site_contact_name: data?.site_contact_name ?? "",
        site_contact_phone: data?.site_contact_phone ?? "",
        site_contact_role: data?.site_contact_role ?? "",
        client_notes: data?.client_notes ?? "",
      };
      const { value, restored } = pickHydration(auditId, "client", serverValue, (data as any)?.updated_at);
      setF(value);
      if (restored) toast.message("Restored unsaved changes from this device");
      setLoading(false);
    })();
  }, [auditId]);

  const update = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  const { status } = useAutosave({
    auditId, stepKey: "client", value: f, enabled: !loading,
    save: async (v) => {
      if (!v.client_name) return;
      const { error } = await supabase.from("audits").update(v).eq("id", auditId);
      if (error) throw error;
    },
  });

  async function save() {
    if (!f.client_name) {
      toast.error("Client / business name is required");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("audits").update(f).eq("id", auditId);
    setSaving(false);
    if (error) return toast.error(error.message);
    clearLocal(auditId, "client");
    navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: "2" } });
  }


  if (loading) return <WizardChrome auditId={auditId} stepNum={1}><p className="text-sm text-muted-foreground">Loading…</p></WizardChrome>;

  return (
    <WizardChrome auditId={auditId} stepNum={1} saving={saving} onNext={save} nextDisabled={!f.client_name} saveStatus={status}>

      <section className="eb-card space-y-4">
        <div>
          <label className="eb-field-label eb-required">Client / business name</label>
          <Input value={f.client_name} onChange={(e) => update("client_name", e.target.value)} placeholder="e.g. Bright Foods Restaurant" />
        </div>
        <div>
          <label className="eb-field-label">Business type</label>
          <Select value={f.business_type} onValueChange={(v) => update("business_type", v)}>
            <SelectTrigger><SelectValue placeholder="Select business type" /></SelectTrigger>
            <SelectContent>
              {BUSINESS_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </section>

      <section className="eb-card space-y-4">
        <p className="text-sm font-medium">Client Rep (point of contact at the site)</p>
        <div>
          <label className="eb-field-label">Contact name</label>
          <Input value={f.site_contact_name} onChange={(e) => update("site_contact_name", e.target.value)} />
        </div>
        <div>
          <label className="eb-field-label">Contact phone</label>
          <Input value={f.site_contact_phone} onChange={(e) => update("site_contact_phone", e.target.value)} inputMode="tel" />
        </div>
        <div>
          <label className="eb-field-label">Contact role</label>
          <Select value={f.site_contact_role} onValueChange={(v) => update("site_contact_role", v)}>
            <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
            <SelectContent>
              {SITE_CONTACT_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </section>

      <section className="eb-card">
        <label className="eb-field-label">Notes from client</label>
        <Textarea
          value={f.client_notes}
          onChange={(e) => update("client_notes", e.target.value)}
          placeholder="Anything the client mentioned — concerns, hours of operation, expansion plans…"
          rows={4}
        />
      </section>

      <section className="eb-card">
        <InlinePhotoCapture auditId={auditId} category="front_of_business" label="Front of business photo" required />
      </section>
    </WizardChrome>
  );
}
