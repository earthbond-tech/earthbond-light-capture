import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { WizardChrome } from "./WizardChrome";
import { InlinePhotoCapture } from "./InlinePhotoCapture";
import { GRID_RELIABILITY, METER_TYPES, ADDITIONAL_POWER_EQUIPMENT } from "@/lib/audit-constants";
import { toast } from "sonner";

type F = {
  has_grid: string;
  grid_reliability: string;
  grid_hours_per_day: number | null;
  grid_hours_unknown: boolean;
  meter_type: string;
  monthly_grid_spend_ngn: number | null;
  grid_spend_unknown: boolean;
  monthly_grid_kwh: number | null;
  monthly_grid_kwh_unknown: boolean;
  additional_power_equipment: string[];
  additional_power_equipment_other_note: string;
};
const empty: F = {
  has_grid: "", grid_reliability: "", grid_hours_per_day: null, grid_hours_unknown: false,
  meter_type: "", monthly_grid_spend_ngn: null, grid_spend_unknown: false,
  monthly_grid_kwh: null, monthly_grid_kwh_unknown: false,
  additional_power_equipment: [], additional_power_equipment_other_note: "",
};

export function StepGrid({ auditId }: { auditId: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState<F>(empty);
  const num = (s: string) => (s.trim() === "" ? null : Number(s));

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("grid_info").select("*").eq("audit_id", auditId).maybeSingle();
      if (data) setF({
        has_grid: data.has_grid ?? "",
        grid_reliability: data.grid_reliability ?? "",
        grid_hours_per_day: data.grid_hours_per_day,
        grid_hours_unknown: !!data.grid_hours_unknown,
        meter_type: data.meter_type ?? "",
        monthly_grid_spend_ngn: data.monthly_grid_spend_ngn,
        grid_spend_unknown: !!data.grid_spend_unknown,
        monthly_grid_kwh: (data as any).monthly_grid_kwh ?? null,
        monthly_grid_kwh_unknown: !!(data as any).monthly_grid_kwh_unknown,
        additional_power_equipment: ((data as any).additional_power_equipment as string[]) ?? [],
        additional_power_equipment_other_note: (data as any).additional_power_equipment_other_note ?? "",
      });
      setLoading(false);
    })();
  }, [auditId]);

  const set = <K extends keyof F>(k: K, v: F[K]) => setF((p) => ({ ...p, [k]: v }));

  function toggleEquipment(key: string, checked: boolean) {
    setF((p) => {
      const next = checked
        ? Array.from(new Set([...p.additional_power_equipment, key]))
        : p.additional_power_equipment.filter((k) => k !== key);
      return { ...p, additional_power_equipment: next };
    });
  }

  async function save() {
    if (!f.has_grid) { toast.error("Please answer the grid question"); return; }
    setSaving(true);
    const { error } = await supabase.from("grid_info").upsert({ audit_id: auditId, ...f }, { onConflict: "audit_id" });
    setSaving(false);
    if (error) return toast.error(error.message);
    navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: "5" } });
  }

  if (loading) return <WizardChrome auditId={auditId} stepNum={4}><p className="text-sm text-muted-foreground">Loading…</p></WizardChrome>;
  const hasGrid = f.has_grid === "yes";

  return (
    <WizardChrome auditId={auditId} stepNum={4} saving={saving} onNext={save} nextDisabled={!f.has_grid}>
      <section className="eb-card space-y-4">
        <div>
          <label className="eb-field-label eb-required">Does the site have Grid/ PHCN / NEPA?</label>
          <Select value={f.has_grid} onValueChange={(v) => set("has_grid", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="yes">Yes</SelectItem>
              <SelectItem value="no">No</SelectItem>
              <SelectItem value="not_sure">Not sure</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

      {hasGrid && (
        <section className="eb-card space-y-4">
          <div>
            <label className="eb-field-label">Reliability</label>
            <Select value={f.grid_reliability} onValueChange={(v) => set("grid_reliability", v)}>
              <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>{GRID_RELIABILITY.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <label className="eb-field-label">Average grid hours per day</label>
            <Input type="number" inputMode="decimal" disabled={f.grid_hours_unknown} value={f.grid_hours_per_day ?? ""} onChange={(e) => set("grid_hours_per_day", num(e.target.value))} />
            <label className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
              <Checkbox checked={f.grid_hours_unknown} onCheckedChange={(v) => set("grid_hours_unknown", !!v)} />
              Client doesn't know
            </label>
          </div>
          <div>
            <label className="eb-field-label">Meter type</label>
            <Select value={f.meter_type} onValueChange={(v) => set("meter_type", v)}>
              <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>{METER_TYPES.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <label className="eb-field-label">Monthly grid spend (₦)</label>
            <Input type="number" inputMode="decimal" disabled={f.grid_spend_unknown} value={f.monthly_grid_spend_ngn ?? ""} onChange={(e) => set("monthly_grid_spend_ngn", num(e.target.value))} />
            <label className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
              <Checkbox checked={f.grid_spend_unknown} onCheckedChange={(v) => set("grid_spend_unknown", !!v)} />
              Client doesn't know
            </label>
          </div>
          <div>
            <label className="eb-field-label">Average monthly grid consumption (kWh)</label>
            <Input type="number" inputMode="decimal" disabled={f.monthly_grid_kwh_unknown} value={f.monthly_grid_kwh ?? ""} onChange={(e) => set("monthly_grid_kwh", num(e.target.value))} />
            <label className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
              <Checkbox checked={f.monthly_grid_kwh_unknown} onCheckedChange={(v) => set("monthly_grid_kwh_unknown", !!v)} />
              Client doesn't know
            </label>
          </div>
        </section>
      )}

      <section className="eb-card space-y-3">
        <p className="text-sm font-medium">Electrical photos</p>
        <InlinePhotoCapture auditId={auditId} category="db_board" label="Picture of Distribution Box / Electrical Panel(s)" required />
        <InlinePhotoCapture auditId={auditId} category="meter_area" label="Meter area" />
      </section>

      <section className="eb-card space-y-3">
        <p className="text-sm font-medium">Other power equipment on site</p>
        <p className="text-xs text-muted-foreground">Select any that apply, then add a photo for each.</p>
        <div className="space-y-3">
          {ADDITIONAL_POWER_EQUIPMENT.map((eq) => {
            const checked = f.additional_power_equipment.includes(eq.key);
            return (
              <div key={eq.key} className="rounded-xl border border-border bg-muted/20 p-3 space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <Checkbox checked={checked} onCheckedChange={(v) => toggleEquipment(eq.key, !!v)} />
                  {eq.label}
                </label>
                {checked && eq.key === "Other" && (
                  <Input
                    placeholder="Describe the equipment (e.g. voltage stabilizer)"
                    value={f.additional_power_equipment_other_note}
                    onChange={(e) => set("additional_power_equipment_other_note", e.target.value)}
                  />
                )}
                {checked && (
                  <InlinePhotoCapture
                    auditId={auditId}
                    category={eq.photoCategory}
                    label={`Photo of ${eq.label}`}
                    required
                    compact
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>
    </WizardChrome>
  );
}
