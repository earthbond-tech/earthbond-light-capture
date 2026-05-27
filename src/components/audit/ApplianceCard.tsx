import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { calculateLoad, type LoadUnit } from "@/lib/audit-calculations";
import { Trash2, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { InlinePhotoCapture } from "./InlinePhotoCapture";

export interface LoadItem {
  id?: string;
  appliance_name: string;
  appliance_type: string | null;
  quantity: number;
  unit_load: number | null;
  load_unit: LoadUnit | null;
  phase: string | null;
  voltage: number | null;
  hours_used_per_day: number | null;
  days_used_per_week: number | null;
  daytime_nighttime_usage: string | null;
  proposed_for_solar: string | null;
  outage_priority: string | null;
  notes: string | null;
}

interface Props {
  item: LoadItem;
  onChange: (next: LoadItem) => void;
  onRemove: () => void;
  defaultOpen?: boolean;
  auditId?: string;
}

export function ApplianceCard({ item, onChange, onRemove, defaultOpen, auditId }: Props) {
  const [open, setOpen] = useState(!!defaultOpen);

  const calc = useMemo(
    () => calculateLoad({
      unit_load: item.unit_load,
      load_unit: item.load_unit,
      phase: item.phase,
      voltage: item.voltage,
      quantity: item.quantity || 1,
      hours_used_per_day: item.hours_used_per_day,
    }),
    [item],
  );

  // Sync computed values back up
  useEffect(() => {
    if (
      calc.total_connected_kw !== (item as any).calculated_total_connected_kw ||
      calc.daily_kwh !== (item as any).calculated_daily_kwh ||
      calc.needs_review !== (item as any).needs_review
    ) {
      onChange({
        ...item,
        // attach computed for persistence
        ...({
          calculated_unit_kw: calc.unit_kw,
          calculated_total_connected_kw: calc.total_connected_kw,
          calculated_daily_kwh: calc.daily_kwh,
          needs_review: calc.needs_review,
          review_reason: calc.review_reason,
        } as any),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calc.total_connected_kw, calc.daily_kwh, calc.needs_review]);

  const set = <K extends keyof LoadItem>(k: K, v: LoadItem[K]) => onChange({ ...item, [k]: v });
  const num = (s: string) => (s.trim() === "" ? null : Number(s));

  return (
    <div className="eb-card !p-0 overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left px-4 py-3 flex items-center gap-3"
      >
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{item.appliance_name || "Untitled appliance"}</p>
          <p className="text-xs text-muted-foreground truncate">
            Qty {item.quantity || 1}
            {calc.total_connected_kw != null && ` · ${calc.total_connected_kw.toFixed(2)} kW`}
            {calc.daily_kwh != null && ` · ${calc.daily_kwh.toFixed(2)} kWh/day`}
          </p>
        </div>
        {calc.needs_review && (
          <span className="text-warning"><AlertTriangle className="size-4" /></span>
        )}
        {open ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-border pt-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eb-field-label eb-required">Quantity</label>
              <Input
                type="number" inputMode="numeric" min={1}
                value={item.quantity ?? ("" as any)}
                onChange={(e) => {
                  const v = e.target.value;
                  set("quantity", (v === "" ? ("" as any) : Number(v)) as any);
                }}
                onBlur={(e) => {
                  const n = Number(e.target.value);
                  if (!e.target.value || !Number.isFinite(n) || n < 1) set("quantity", 1);
                }}
              />
            </div>
            <div>
              <label className="eb-field-label">Phase</label>
              <Select value={item.phase ?? ""} onValueChange={(v) => set("phase", v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="single">Single phase</SelectItem>
                  <SelectItem value="three">Three phase</SelectItem>
                  <SelectItem value="not_sure">Not sure</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-[1fr_110px] gap-3">
            <div>
              <label className="eb-field-label eb-required">Load per unit</label>
              <Input
                type="number" inputMode="decimal"
                value={item.unit_load ?? ""}
                onChange={(e) => set("unit_load", num(e.target.value))}
              />
            </div>
            <div>
              <label className="eb-field-label">Unit</label>
              <Select value={item.load_unit ?? ""} onValueChange={(v) => set("load_unit", v as LoadUnit)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="W">W</SelectItem>
                  <SelectItem value="kW">kW</SelectItem>
                  <SelectItem value="HP">HP</SelectItem>
                  <SelectItem value="Amps">Amps</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {item.load_unit === "Amps" && (
            <div>
              <label className="eb-field-label eb-required">Voltage (V)</label>
              <Input type="number" inputMode="decimal" value={item.voltage ?? ""} onChange={(e) => set("voltage", num(e.target.value))} placeholder="e.g. 230" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eb-field-label">Hours / day</label>
              <Input type="number" inputMode="decimal" value={item.hours_used_per_day ?? ""} onChange={(e) => set("hours_used_per_day", num(e.target.value))} />
            </div>
            <div>
              <label className="eb-field-label">Days / week</label>
              <Input type="number" inputMode="decimal" value={item.days_used_per_week ?? ""} onChange={(e) => set("days_used_per_week", num(e.target.value))} />
            </div>
          </div>

          <div>
            <label className="eb-field-label">Day or night use</label>
            <Select value={item.daytime_nighttime_usage ?? ""} onValueChange={(v) => set("daytime_nighttime_usage", v)}>
              <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="day">Mostly daytime</SelectItem>
                <SelectItem value="night">Mostly nighttime</SelectItem>
                <SelectItem value="both">Both</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eb-field-label">Run on solar?</label>
              <Select value={item.proposed_for_solar ?? ""} onValueChange={(v) => set("proposed_for_solar", v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                  <SelectItem value="maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="eb-field-label">Outage priority</label>
              <Select value={item.outage_priority ?? ""} onValueChange={(v) => set("outage_priority", v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="important">Important</SelectItem>
                  <SelectItem value="nice">Nice to have</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="eb-field-label">Notes</label>
            <Textarea rows={2} value={item.notes ?? ""} onChange={(e) => set("notes", e.target.value)} />
          </div>

          {calc.needs_review && (
            <div className="text-xs text-warning-foreground bg-warning/15 border border-warning/30 rounded-lg px-3 py-2 flex gap-2">
              <AlertTriangle className="size-4 shrink-0" />
              {calc.review_reason}
            </div>
          )}

          {auditId && item.id && (
            <div className="space-y-2 pt-2 border-t border-border">
              <InlinePhotoCapture
                auditId={auditId}
                loadItemId={item.id}
                category="appliance"
                label="Photo of appliance"
                required
                compact
              />
              <InlinePhotoCapture
                auditId={auditId}
                loadItemId={item.id}
                category="appliance_nameplate"
                label="Photo of nameplate"
                required
                compact
              />
            </div>
          )}



          <Button variant="ghost" className="w-full text-destructive hover:text-destructive" onClick={onRemove}>
            <Trash2 className="size-4 mr-2" /> Remove appliance
          </Button>
        </div>
      )}
    </div>
  );
}
