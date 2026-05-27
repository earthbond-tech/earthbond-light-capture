import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { WizardChrome } from "./WizardChrome";
import { InlinePhotoCapture } from "./InlinePhotoCapture";
import {
  GENERATOR_TYPES,
  GENERATOR_SIZE_UNITS,
  FUEL_PERIODS,
  GENERATOR_CONDITIONS,
  GENERATOR_LOCATIONS,
} from "@/lib/audit-constants";
import { generatorKwEstimate } from "@/lib/audit-calculations";
import { toast } from "sonner";
import { useAutosave, pickHydration, clearLocal } from "@/lib/draft-buffer";

type F = {
  has_generator: string;
  generator_type: string;
  generator_size: number | null;
  generator_size_unit: string;
  generator_runtime_hours_per_day: number | null;
  fuel_usage_quantity: number | null;
  fuel_usage_period: string;
  current_fuel_price: number | null;
  fuel_price_unknown: boolean;
  monthly_generator_spend_ngn: number | null;
  generator_spend_unknown: boolean;
  generator_condition: string;
  generator_location: string;
};

const empty: F = {
  has_generator: "",
  generator_type: "",
  generator_size: null,
  generator_size_unit: "",
  generator_runtime_hours_per_day: null,
  fuel_usage_quantity: null,
  fuel_usage_period: "",
  current_fuel_price: null,
  fuel_price_unknown: false,
  monthly_generator_spend_ngn: null,
  generator_spend_unknown: false,
  generator_condition: "",
  generator_location: "",
};

export function StepGenerator({ auditId }: { auditId: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState<F>(empty);
  const num = (s: string) => (s.trim() === "" ? null : Number(s));

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("generator_info").select("*").eq("audit_id", auditId).maybeSingle();
      const serverValue: F = data
        ? {
            has_generator: data.has_generator ?? "",
            generator_type: data.generator_type ?? "",
            generator_size: data.generator_size,
            generator_size_unit: data.generator_size_unit ?? "",
            generator_runtime_hours_per_day: data.generator_runtime_hours_per_day,
            fuel_usage_quantity: data.fuel_usage_quantity,
            fuel_usage_period: data.fuel_usage_period ?? "",
            current_fuel_price: data.current_fuel_price,
            fuel_price_unknown: !!data.fuel_price_unknown,
            monthly_generator_spend_ngn: data.monthly_generator_spend_ngn,
            generator_spend_unknown: !!data.generator_spend_unknown,
            generator_condition: data.generator_condition ?? "",
            generator_location: data.generator_location ?? "",
          }
        : empty;
      const { value, restored } = pickHydration<F>(auditId, "generator", serverValue, (data as any)?.updated_at);
      setF(value);
      if (restored) toast.message("Restored unsaved changes from this device");
      setLoading(false);
    })();
  }, [auditId]);

  const set = <K extends keyof F>(k: K, v: F[K]) => setF((p) => ({ ...p, [k]: v }));

  const { status } = useAutosave({
    auditId,
    stepKey: "generator",
    value: f,
    enabled: !loading,
    save: async (v) => {
      if (!v.has_generator) return;
      const payload = {
        audit_id: auditId,
        ...v,
        estimated_generator_kw: generatorKwEstimate(v.generator_size, v.generator_size_unit),
      };
      const { error } = await supabase.from("generator_info").upsert(payload, { onConflict: "audit_id" });
      if (error) throw error;
    },
  });

  async function save() {
    if (!f.has_generator) {
      toast.error("Please answer whether the site has a generator");
      return;
    }
    setSaving(true);
    const payload = {
      audit_id: auditId,
      ...f,
      estimated_generator_kw: generatorKwEstimate(f.generator_size, f.generator_size_unit),
    };
    const { error } = await supabase.from("generator_info").upsert(payload, { onConflict: "audit_id" });
    setSaving(false);
    if (error) return toast.error(error.message);
    clearLocal(auditId, "generator");
    navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: "4" } });
  }

  if (loading)
    return (
      <WizardChrome auditId={auditId} stepNum={3}>
        <p className="text-sm text-muted-foreground">Loading…</p>
      </WizardChrome>
    );
  const hasGen = f.has_generator === "yes";

  return (
    <WizardChrome
      auditId={auditId}
      stepNum={3}
      saving={saving}
      onNext={save}
      nextDisabled={!f.has_generator}
      saveStatus={status}
    >
      <section className="eb-card space-y-4">
        <div>
          <label className="eb-field-label eb-required">Does this site have a generator?</label>
          <Select value={f.has_generator} onValueChange={(v) => set("has_generator", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="yes">Yes</SelectItem>
              <SelectItem value="no">No</SelectItem>
              <SelectItem value="not_sure">Not sure</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

      {hasGen && (
        <>
          <section className="eb-card space-y-4">
            <p className="text-sm font-medium">Generator details</p>
            <div>
              <label className="eb-field-label">Type</label>
              <Select value={f.generator_type} onValueChange={(v) => set("generator_type", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {GENERATOR_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-[1fr_110px] gap-3">
              <div>
                <label className="eb-field-label">Size</label>
                <Input
                  type="number"
                  inputMode="decimal"
                  value={f.generator_size ?? ""}
                  onChange={(e) => set("generator_size", num(e.target.value))}
                />
              </div>
              <div>
                <label className="eb-field-label">Unit</label>
                <Select value={f.generator_size_unit} onValueChange={(v) => set("generator_size_unit", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    {GENERATOR_SIZE_UNITS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="eb-field-label">Condition</label>
                <Select value={f.generator_condition} onValueChange={(v) => set("generator_condition", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    {GENERATOR_CONDITIONS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="eb-field-label">Location</label>
                <Select value={f.generator_location} onValueChange={(v) => set("generator_location", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    {GENERATOR_LOCATIONS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="eb-field-label">Hours Used per day</label>
              <Input
                type="number"
                inputMode="decimal"
                value={f.generator_runtime_hours_per_day ?? ""}
                onChange={(e) => set("generator_runtime_hours_per_day", num(e.target.value))}
              />
            </div>
          </section>

          <section className="eb-card space-y-4">
            <p className="text-sm font-medium">Generator Usage & Spend</p>
            <div className="grid grid-cols-[1fr_130px] gap-3">
              <div>
                <label className="eb-field-label">Liters Purchased</label>
                <Input
                  type="number"
                  inputMode="decimal"
                  placeholder="litres"
                  value={f.fuel_usage_quantity ?? ""}
                  onChange={(e) => set("fuel_usage_quantity", num(e.target.value))}
                />
              </div>
              <div>
                <label className="eb-field-label">Period</label>
                <Select value={f.fuel_usage_period} onValueChange={(v) => set("fuel_usage_period", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    {FUEL_PERIODS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="eb-field-label">Current Price (₦/litre)</label>
              <Input
                type="number"
                inputMode="decimal"
                disabled={f.fuel_price_unknown}
                value={f.current_fuel_price ?? ""}
                onChange={(e) => set("current_fuel_price", num(e.target.value))}
              />
              <label className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
                <Checkbox checked={f.fuel_price_unknown} onCheckedChange={(v) => set("fuel_price_unknown", !!v)} />
                Client doesn't know
              </label>
            </div>
            <div>
              <label className="eb-field-label">Monthly Generator Spend (₦)</label>
              <Input
                type="number"
                inputMode="decimal"
                disabled={f.generator_spend_unknown}
                value={f.monthly_generator_spend_ngn ?? ""}
                onChange={(e) => set("monthly_generator_spend_ngn", num(e.target.value))}
              />
              <label className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
                <Checkbox
                  checked={f.generator_spend_unknown}
                  onCheckedChange={(v) => set("generator_spend_unknown", !!v)}
                />
                Client doesn't know
              </label>
            </div>
          </section>

          <section className="eb-card space-y-3">
            <p className="text-sm font-medium">Generator Photos</p>
            <InlinePhotoCapture auditId={auditId} category="generator" label="Front & Back of Generator" required />
            <InlinePhotoCapture
              auditId={auditId}
              category="generator_nameplate"
              label="Generator Nameplate & Screen"
              required
            />

          </section>
        </>
      )}
    </WizardChrome>
  );
}
