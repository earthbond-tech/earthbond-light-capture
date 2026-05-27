import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { WizardChrome } from "./WizardChrome";
import { InlinePhotoCapture } from "./InlinePhotoCapture";
import { REQUIRED_MEDIA_CATEGORIES } from "@/lib/audit-constants";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

const INLINE_CATEGORIES = new Set([
  "front_of_business", "roof", "db_board", "inverter_location",
  "generator", "generator_nameplate", "meter_area", "shading",
  "car_park", "ground_mount", "appliance",
  "ups", "changeover", "ats", "autostart", "other_equipment",
]);

export function StepPhotos({ auditId }: { auditId: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [hasGenerator, setHasGenerator] = useState(false);
  const [areas, setAreas] = useState<string[]>([]);
  const [equipment, setEquipment] = useState<string[]>([]);

  async function reload() {
    const { data } = await supabase.from("audit_media").select("media_category").eq("audit_id", auditId);
    const c: Record<string, number> = {};
    (data ?? []).forEach((r: any) => { c[r.media_category] = (c[r.media_category] ?? 0) + 1; });
    setCounts(c);
  }

  useEffect(() => {
    (async () => {
      const [{ data: gen }, { data: roof }, { data: grid }] = await Promise.all([
        supabase.from("generator_info").select("has_generator").eq("audit_id", auditId).maybeSingle(),
        supabase.from("roof_site_info").select("proposed_installation_areas").eq("audit_id", auditId).maybeSingle(),
        supabase.from("grid_info").select("additional_power_equipment").eq("audit_id", auditId).maybeSingle(),
      ]);
      setHasGenerator(gen?.has_generator === "yes");
      setAreas(((roof as any)?.proposed_installation_areas as string[]) ?? []);
      setEquipment(((grid as any)?.additional_power_equipment as string[]) ?? []);
      await reload();
      setLoading(false);
    })();
  }, [auditId]);

  const categories = REQUIRED_MEDIA_CATEGORIES.map((c) => ({
    ...c,
    isRequired: !!(
      c.required ||
      (c.requiredIfGenerator && hasGenerator) ||
      (c.requiredIfArea && areas.includes(c.requiredIfArea)) ||
      (c.requiredIfEquipment && equipment.includes(c.requiredIfEquipment))
    ),
  }));
  const missingRequired = categories.filter((c) => c.isRequired && !(counts[c.key] > 0));
  const leftover = categories.filter((c) => !INLINE_CATEGORIES.has(c.key));

  function next() {
    if (missingRequired.length) {
      toast.error(`Missing: ${missingRequired.map((c) => c.label).join(", ")}`);
      return;
    }
    navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: "8" } });
  }

  if (loading) return <WizardChrome auditId={auditId} stepNum={7}><p className="text-sm text-muted-foreground">Loading…</p></WizardChrome>;

  return (
    <WizardChrome auditId={auditId} stepNum={7} onNext={next} nextDisabled={missingRequired.length > 0}>
      <div className="eb-card text-xs text-muted-foreground">
        Most photos are captured on each previous step. Use this page to review what's collected and add any remaining evidence.
      </div>

      <section className="eb-card space-y-2">
        <p className="text-sm font-medium">Evidence checklist</p>
        <ul className="divide-y divide-border -mx-4">
          {categories.map((c) => {
            const have = counts[c.key] ?? 0;
            const ok = have > 0 || !c.isRequired;
            return (
              <li key={c.key} className="px-4 py-2 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  {have > 0 ? (
                    <CheckCircle2 className="size-4 text-success" />
                  ) : c.isRequired ? (
                    <AlertCircle className="size-4 text-destructive" />
                  ) : (
                    <span className="size-4 rounded-full border border-border" />
                  )}
                  {c.label}
                  {c.isRequired && <span className="text-destructive">*</span>}
                </span>
                <span className={`text-xs ${ok ? "text-muted-foreground" : "text-destructive"}`}>
                  {have} uploaded
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {leftover.map((c) => (
        <section key={c.key} className="eb-card">
          <InlinePhotoCapture auditId={auditId} category={c.key} label={c.label} required={c.isRequired} />
        </section>
      ))}
    </WizardChrome>
  );
}
