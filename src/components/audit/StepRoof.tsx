import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { WizardChrome } from "./WizardChrome";
import { InlinePhotoCapture } from "./InlinePhotoCapture";
import {
  INSTALLATION_AREAS, ROOF_MATERIALS, ROOF_CONDITIONS,
  ROOF_ACCESS, ROOF_DIRECTIONS, SHADING_OPTIONS,
} from "@/lib/audit-constants";
import { toast } from "sonner";

type AreaDetails = {
  usable_area_sqm: number | null;
  position_relative_to_building: string;
  distance_to_inverter_m: number | null;
  typical_cars_parked?: number | null;
  shading_affected?: string;
  notes: string;
};

const emptyAreaDetails: AreaDetails = {
  usable_area_sqm: null,
  position_relative_to_building: "",
  distance_to_inverter_m: null,
  typical_cars_parked: null,
  shading_affected: "",
  notes: "",
};

type F = {
  proposed_installation_area: string;
  proposed_installation_areas: string[];
  proposed_inverter_battery_location: string;
  car_park_details: AreaDetails;
  ground_mount_details: AreaDetails;
  installation_area_distances: Record<string, number | null>;
  roof_material: string;
  roof_condition: string;
  roof_direction: string;
  roof_access_possible: string;
  roof_access_notes: string;
  usable_roof_area_sqm: number | null;
  roof_slope_degrees: number | null;
  number_of_building_floors: number | null;
  distance_panels_to_inverter_m: number | null;
  distance_inverter_to_db_m: number | null;
  shading_concerns: string[];
  unsafe_roof_flag: boolean;
  roof_follow_up_required: boolean;
};

const empty: F = {
  proposed_installation_area: "", proposed_installation_areas: [], proposed_inverter_battery_location: "",
  car_park_details: emptyAreaDetails, ground_mount_details: emptyAreaDetails, installation_area_distances: {},
  roof_material: "", roof_condition: "", roof_direction: "", roof_access_possible: "",
  roof_access_notes: "", usable_roof_area_sqm: null,
  roof_slope_degrees: null, number_of_building_floors: null,
  distance_panels_to_inverter_m: null, distance_inverter_to_db_m: null,
  shading_concerns: [], unsafe_roof_flag: false, roof_follow_up_required: false,
};


const distanceKey = (a: string, b: string) => [a, b].sort().join("|");
const legacyDistanceKey = (a: string, b: string) => `${a} → ${b}`;
const AREA_SHORT: Record<string, string> = {
  "Roof": "Roof",
  "Ground mount": "Ground Mount",
  "Car park / canopy": "Car Park",
};

export function StepRoof({ auditId }: { auditId: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState<F>(empty);
  const num = (s: string) => (s.trim() === "" ? null : Number(s));

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("roof_site_info").select("*").eq("audit_id", auditId).maybeSingle();
      if (data) setF({
        proposed_installation_area: data.proposed_installation_area ?? "",
        proposed_installation_areas: (data as any).proposed_installation_areas ?? (data.proposed_installation_area ? [data.proposed_installation_area] : []),
        proposed_inverter_battery_location: data.proposed_inverter_battery_location ?? "",
        car_park_details: ((data as any).car_park_details && Object.keys((data as any).car_park_details).length ? (data as any).car_park_details : emptyAreaDetails) as AreaDetails,
        ground_mount_details: ((data as any).ground_mount_details && Object.keys((data as any).ground_mount_details).length ? (data as any).ground_mount_details : emptyAreaDetails) as AreaDetails,
        installation_area_distances: ((data as any).installation_area_distances as Record<string, number | null>) ?? {},
        roof_material: data.roof_material ?? "",
        roof_condition: data.roof_condition ?? "",
        roof_direction: data.roof_direction ?? "",
        roof_access_possible: data.roof_access_possible ?? "",
        roof_access_notes: data.roof_access_notes ?? "",
        usable_roof_area_sqm: data.usable_roof_area_sqm,
        roof_slope_degrees: (data as any).roof_slope_degrees ?? null,
        number_of_building_floors: (data as any).number_of_building_floors ?? null,
        distance_panels_to_inverter_m: data.distance_panels_to_inverter_m,
        distance_inverter_to_db_m: data.distance_inverter_to_db_m,

        shading_concerns: data.shading_concerns ?? [],
        unsafe_roof_flag: !!data.unsafe_roof_flag,
        roof_follow_up_required: !!data.roof_follow_up_required,
      });
      setLoading(false);
    })();
  }, [auditId]);

  const set = <K extends keyof F>(k: K, v: F[K]) => setF((p) => ({ ...p, [k]: v }));

  const toggleArea = (area: string) => {
    setF((p) => {
      const has = p.proposed_installation_areas.includes(area);
      const next = has ? p.proposed_installation_areas.filter((x) => x !== area) : [...p.proposed_installation_areas, area];
      return { ...p, proposed_installation_areas: next, proposed_installation_area: next[0] ?? "" };
    });
  };

  const toggleShading = (val: string) => {
    setF((p) => ({
      ...p,
      shading_concerns: p.shading_concerns.includes(val) ? p.shading_concerns.filter((x) => x !== val) : [...p.shading_concerns, val],
    }));
  };

  const setAreaDetail = <K extends keyof AreaDetails>(area: "car_park_details" | "ground_mount_details", key: K, v: AreaDetails[K]) => {
    setF((p) => ({ ...p, [area]: { ...p[area], [key]: v } }));
  };

  const getCrossDistance = (a: string, b: string): number | null => {
    const d = f.installation_area_distances;
    return (d[distanceKey(a, b)] ?? d[legacyDistanceKey(a, b)] ?? d[legacyDistanceKey(b, a)] ?? null) as number | null;
  };

  const setCrossDistance = (a: string, b: string, v: number | null) => {
    setF((p) => {
      const next = { ...p.installation_area_distances };
      delete next[legacyDistanceKey(a, b)];
      delete next[legacyDistanceKey(b, a)];
      next[distanceKey(a, b)] = v;
      return { ...p, installation_area_distances: next };
    });
  };

  const selected = f.proposed_installation_areas;
  const showRoof = selected.includes("Roof");
  const showCarPark = selected.includes("Car park / canopy");
  const showGround = selected.includes("Ground mount");

  const CrossDistanceFields = ({ currentArea }: { currentArea: string }) => {
    const others = selected.filter((a) => a !== currentArea);
    if (others.length === 0) return null;
    return (
      <div className={others.length > 1 ? "grid grid-cols-2 gap-3" : ""}>
        {others.map((other) => (
          <div key={other}>
            <label className="eb-field-label">Distance to {AREA_SHORT[other] ?? other} (m)</label>
            <Input
              type="number" inputMode="decimal"
              value={getCrossDistance(currentArea, other) ?? ""}
              onChange={(e) => setCrossDistance(currentArea, other, num(e.target.value))}
            />
          </div>
        ))}
      </div>
    );
  };

  async function save() {
    setSaving(true);
    const unsafe = f.roof_access_possible === "Not safe" || f.roof_condition === "Unsafe / do not climb";
    const { error } = await supabase.from("roof_site_info").upsert({
      audit_id: auditId, ...f, unsafe_roof_flag: unsafe,
    }, { onConflict: "audit_id" });
    setSaving(false);
    if (error) return toast.error(error.message);
    navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: "6" } });
  }

  if (loading) return <WizardChrome auditId={auditId} stepNum={5}><p className="text-sm text-muted-foreground">Loading…</p></WizardChrome>;

  return (
    <WizardChrome auditId={auditId} stepNum={5} saving={saving} onNext={save}>
      <section className="eb-card space-y-4">
        <div>
          <label className="eb-field-label">Proposed installation area(s)</label>
          <p className="text-xs text-muted-foreground mb-2">Select all that apply.</p>
          <div className="grid grid-cols-2 gap-2">
            {INSTALLATION_AREAS.map((a) => (
              <label key={a} className="flex items-center gap-2 text-sm rounded-lg border border-border px-3 py-2">
                <Checkbox checked={selected.includes(a)} onCheckedChange={() => toggleArea(a)} />
                {a}
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="eb-field-label">Proposed Inverter / Battery Location</label>
          <Input value={f.proposed_inverter_battery_location} onChange={(e) => set("proposed_inverter_battery_location", e.target.value)} placeholder="e.g. inside store room" />
        </div>
        <InlinePhotoCapture auditId={auditId} category="inverter_location" label={"Proposed Inverter / Battery location photo\n*"} required />
      </section>

      {showRoof && (
        <section className="eb-card space-y-4">
          <p className="text-sm font-medium">Roof details</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eb-field-label">Material</label>
              <Select value={f.roof_material} onValueChange={(v) => set("roof_material", v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>{ROOF_MATERIALS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <label className="eb-field-label">Condition</label>
              <Select value={f.roof_condition} onValueChange={(v) => set("roof_condition", v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>{ROOF_CONDITIONS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <label className="eb-field-label">Direction (faces)</label>
              <Select value={f.roof_direction} onValueChange={(v) => set("roof_direction", v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>{ROOF_DIRECTIONS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <label className="eb-field-label">Can you safely access?</label>
              <Select value={f.roof_access_possible} onValueChange={(v) => set("roof_access_possible", v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>{ROOF_ACCESS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eb-field-label">Roof Slope (degrees)</label>
              <Input type="number" inputMode="decimal" value={f.roof_slope_degrees ?? ""} onChange={(e) => set("roof_slope_degrees", num(e.target.value))} />
            </div>
            <div>
              <label className="eb-field-label">No. of Building Floors</label>
              <Input type="number" inputMode="numeric" value={f.number_of_building_floors ?? ""} onChange={(e) => set("number_of_building_floors", num(e.target.value))} />
            </div>
          </div>
          <div>
            <label className="eb-field-label">Usable roof area (m²)</label>
            <Input type="number" inputMode="decimal" value={f.usable_roof_area_sqm ?? ""} onChange={(e) => set("usable_roof_area_sqm", num(e.target.value))} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eb-field-label">Distance from Panels to Inverter (m)</label>
              <Input type="number" inputMode="decimal" value={f.distance_panels_to_inverter_m ?? ""} onChange={(e) => set("distance_panels_to_inverter_m", num(e.target.value))} />
            </div>
            <div>
              <label className="eb-field-label">Distance from Inverter to DB (m)</label>
              <Input type="number" inputMode="decimal" value={f.distance_inverter_to_db_m ?? ""} onChange={(e) => set("distance_inverter_to_db_m", num(e.target.value))} />
            </div>
          </div>
          <CrossDistanceFields currentArea="Roof" />
          <div>
            <label className="eb-field-label">Notes</label>
            <Textarea rows={2} value={f.roof_access_notes} onChange={(e) => set("roof_access_notes", e.target.value)} placeholder="Access via stairs or requires scaffolding to reach roof or roof requires sealing before installation" />
          </div>
          <InlinePhotoCapture auditId={auditId} category="roof" label="Roof photo" required />
        </section>
      )}

      {showCarPark && (
        <section className="eb-card space-y-4">
          <p className="text-sm font-medium">Car park / canopy details</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eb-field-label">Usable area (m²)</label>
              <Input type="number" inputMode="decimal" value={f.car_park_details.usable_area_sqm ?? ""} onChange={(e) => setAreaDetail("car_park_details", "usable_area_sqm", num(e.target.value))} />
            </div>
            <div>
              <label className="eb-field-label">Capacity (no. of cars)</label>
              <Input type="number" inputMode="numeric" value={f.car_park_details.typical_cars_parked ?? ""} onChange={(e) => setAreaDetail("car_park_details", "typical_cars_parked", num(e.target.value))} />
            </div>
          </div>
          <div>
            <label className="eb-field-label">Position relative to building</label>
            <Input value={f.car_park_details.position_relative_to_building} onChange={(e) => setAreaDetail("car_park_details", "position_relative_to_building", e.target.value)} placeholder="e.g. east side of main building" />
          </div>
          <div>
            <label className="eb-field-label">Distance to inverter (m)</label>
            <Input type="number" inputMode="decimal" value={f.car_park_details.distance_to_inverter_m ?? ""} onChange={(e) => setAreaDetail("car_park_details", "distance_to_inverter_m", num(e.target.value))} />
          </div>
          <CrossDistanceFields currentArea="Car park / canopy" />
          <div>
            <label className="eb-field-label">Shading affected</label>
            <Textarea rows={2} value={f.car_park_details.shading_affected ?? ""} onChange={(e) => setAreaDetail("car_park_details", "shading_affected", e.target.value)} placeholder="Where and what causes shade" />
          </div>
          <div>
            <label className="eb-field-label">Notes</label>
            <Textarea rows={2} value={f.car_park_details.notes} onChange={(e) => setAreaDetail("car_park_details", "notes", e.target.value)} />
          </div>
          <InlinePhotoCapture auditId={auditId} category="car_park" label="Car park / canopy photo" required />
        </section>
      )}

      {showGround && (
        <section className="eb-card space-y-4">
          <p className="text-sm font-medium">Ground mount details</p>
          <div>
            <label className="eb-field-label">Usable area (m²)</label>
            <Input type="number" inputMode="decimal" value={f.ground_mount_details.usable_area_sqm ?? ""} onChange={(e) => setAreaDetail("ground_mount_details", "usable_area_sqm", num(e.target.value))} />
          </div>
          <div>
            <label className="eb-field-label">Position relative to building</label>
            <Input value={f.ground_mount_details.position_relative_to_building} onChange={(e) => setAreaDetail("ground_mount_details", "position_relative_to_building", e.target.value)} placeholder="e.g. behind generator house" />
          </div>
          <div>
            <label className="eb-field-label">Distance to inverter (m)</label>
            <Input type="number" inputMode="decimal" value={f.ground_mount_details.distance_to_inverter_m ?? ""} onChange={(e) => setAreaDetail("ground_mount_details", "distance_to_inverter_m", num(e.target.value))} />
          </div>
          <CrossDistanceFields currentArea="Ground mount" />
          <div>
            <label className="eb-field-label">Notes</label>
            <Textarea rows={2} value={f.ground_mount_details.notes} onChange={(e) => setAreaDetail("ground_mount_details", "notes", e.target.value)} />
          </div>
          <InlinePhotoCapture auditId={auditId} category="ground_mount" label="Ground mount area photo" required />
        </section>
      )}


      <section className="eb-card space-y-3">
        <p className="text-sm font-medium">Shading concerns</p>
        <div className="grid grid-cols-2 gap-2">
          {SHADING_OPTIONS.map((s) => (
            <label key={s} className="flex items-center gap-2 text-sm">
              <Checkbox checked={f.shading_concerns.includes(s)} onCheckedChange={() => toggleShading(s)} />
              {s}
            </label>
          ))}
        </div>
        <InlinePhotoCapture auditId={auditId} category="shading" label="Shading area photo" />
        <label className="flex items-center gap-2 text-sm pt-2 border-t border-border">
          <Checkbox checked={f.roof_follow_up_required} onCheckedChange={(v) => set("roof_follow_up_required", !!v)} />
          Needs follow-up roof visit
        </label>
      </section>
    </WizardChrome>
  );
}
