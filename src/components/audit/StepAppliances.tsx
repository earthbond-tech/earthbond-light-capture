import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { WizardChrome } from "./WizardChrome";
import { ApplianceCard, type LoadItem } from "./ApplianceCard";
import { AppliancePicker } from "./AppliancePicker";
import { toast } from "sonner";
import { Zap } from "lucide-react";

type Row = LoadItem & {
  calculated_unit_kw?: number | null;
  calculated_total_connected_kw?: number | null;
  calculated_daily_kwh?: number | null;
  needs_review?: boolean;
  review_reason?: string | null;
  _dirty?: boolean;
  _new?: boolean;
};

export function StepAppliances({ auditId }: { auditId: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<Row[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [removedIds, setRemovedIds] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("load_items").select("*").eq("audit_id", auditId).order("created_at");
      setItems((data as Row[]) ?? []);
      setLoading(false);
    })();
  }, [auditId]);

  const totalKw = items.reduce((s, i) => s + (i.calculated_total_connected_kw ?? 0), 0);
  const totalKwh = items.reduce((s, i) => s + (i.calculated_daily_kwh ?? 0), 0);
  const largestLoadKw = items.reduce(
    (m, i) => Math.max(m, Number(i.calculated_unit_kw ?? i.calculated_total_connected_kw ?? 0) || 0),
    0
  );
  const backupKw = items
    .filter((i) => (i.outage_priority ?? "").toLowerCase() === "critical")
    .reduce((s, i) => s + (i.calculated_total_connected_kw ?? 0), 0);
  const backupKwh = items
    .filter((i) => (i.outage_priority ?? "").toLowerCase() === "critical")
    .reduce((s, i) => s + (i.calculated_daily_kwh ?? 0), 0);


  async function addFromLibrary(a: { name: string; type: string; defaultLoadW?: number }) {
    const draft = {
      audit_id: auditId,
      appliance_name: a.name,
      appliance_type: a.type,
      quantity: 1,
      unit_load: a.defaultLoadW ?? null,
      load_unit: a.defaultLoadW ? "W" : null,
    };
    const { data, error } = await supabase.from("load_items").insert(draft).select("*").single();
    if (error) {
      toast.error(error.message ?? "Could not add appliance");
      return;
    }
    const newItem: Row = { ...(data as any) };
    setItems((arr) => [...arr, newItem]);
    setOpenId(newItem.id!);
  }

  function updateItem(idx: number, next: Row) {
    setItems((arr) => arr.map((it, i) => (i === idx ? { ...next, _dirty: true } : it)));
  }

  function removeItem(idx: number) {
    const it = items[idx];
    if (it.id && !it._new) setRemovedIds((r) => [...r, it.id!]);
    setItems((arr) => arr.filter((_, i) => i !== idx));
  }

  async function saveAndContinue() {
    setSaving(true);
    try {
      if (removedIds.length) {
        const { error } = await supabase.from("load_items").delete().in("id", removedIds);
        if (error) throw error;
      }
      const dirty = items.filter((i) => i._dirty);
      const inserts = dirty.filter((i) => i._new).map((i) => stripForDb(i, auditId, true));
      const updates = dirty.filter((i) => !i._new);

      if (inserts.length) {
        const { error } = await supabase.from("load_items").insert(inserts);
        if (error) throw error;
      }
      for (const u of updates) {
        const { error } = await supabase.from("load_items").update(stripForDb(u, auditId, false)).eq("id", u.id!);
        if (error) throw error;
      }
      navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: "7" } });
    } catch (e: any) {
      toast.error(e.message ?? "Could not save appliances");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <WizardChrome auditId={auditId} stepNum={6}><p className="text-sm text-muted-foreground">Loading…</p></WizardChrome>;

  return (
    <WizardChrome auditId={auditId} stepNum={6} saving={saving} onNext={saveAndContinue}>
      <div className="eb-card bg-accent border-accent space-y-3">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
            <Zap className="size-5" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-muted-foreground">Total connected load</p>
            <p className="text-lg font-semibold">{totalKw.toFixed(2)} kW</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Daily energy</p>
            <p className="text-lg font-semibold">{totalKwh.toFixed(1)} kWh</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/50">
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Largest load</p>
            <p className="text-sm font-semibold">{largestLoadKw.toFixed(2)} kW</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Backup load</p>
            <p className="text-sm font-semibold">{backupKw.toFixed(2)} kW</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Backup energy</p>
            <p className="text-sm font-semibold">{backupKwh.toFixed(1)} kWh</p>
          </div>
        </div>
      </div>


      {items.length === 0 && (
        <div className="eb-card text-sm text-muted-foreground text-center py-8">
          No appliances added yet.<br />Tap below to add the first one.
        </div>
      )}

      <div className="space-y-2">
        {items.map((it, idx) => (
          <ApplianceCard
            key={it.id ?? idx}
            item={it}
            auditId={auditId}
            defaultOpen={openId === it.id}
            onChange={(next) => updateItem(idx, next as Row)}
            onRemove={() => removeItem(idx)}
          />
        ))}
      </div>

      <AppliancePicker onPick={addFromLibrary} />
    </WizardChrome>
  );
}

function stripForDb(i: Row, auditId: string, isInsert: boolean) {
  const base: any = {
    audit_id: auditId,
    appliance_name: i.appliance_name,
    appliance_type: i.appliance_type,
    quantity: i.quantity || 1,
    unit_load: i.unit_load,
    load_unit: i.load_unit,
    phase: i.phase,
    voltage: i.voltage,
    hours_used_per_day: i.hours_used_per_day,
    days_used_per_week: i.days_used_per_week,
    daytime_nighttime_usage: i.daytime_nighttime_usage,
    proposed_for_solar: i.proposed_for_solar,
    outage_priority: i.outage_priority,
    notes: i.notes,
    calculated_unit_kw: i.calculated_unit_kw ?? null,
    calculated_total_connected_kw: i.calculated_total_connected_kw ?? null,
    calculated_daily_kwh: i.calculated_daily_kwh ?? null,
    needs_review: i.needs_review ?? false,
    review_reason: i.review_reason ?? null,
  };
  if (!isInsert && i.id && !i._new) base.id = i.id;
  return base;
}
