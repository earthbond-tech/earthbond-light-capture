import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { submitAuditForCurrentUser, getAuditCsv } from "@/lib/audit.functions";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { WizardChrome } from "./WizardChrome";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import { toast } from "sonner";
import { CheckCircle2, AlertTriangle, Pencil } from "lucide-react";

function saveCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadAuditCsv(
  fetchCsv: (args: { data: { auditId: string } }) => Promise<{ filename: string; csv: string; summaryFilename: string; summaryCsv: string }>,
  auditId: string,
) {
  const { filename, csv, summaryFilename, summaryCsv } = await fetchCsv({ data: { auditId } });
  saveCsv(filename, csv);
  saveCsv(summaryFilename, summaryCsv);
}


type Audit = {
  client_name: string | null; business_type: string | null;
  site_contact_name: string | null; site_contact_phone: string | null; site_contact_role: string | null;
  client_notes: string | null;
  site_address: string | null; area_city: string | null; state: string | null; landmark: string | null;
  gps_latitude: number | null; gps_longitude: number | null;
  gps_captured: boolean | null; gps_missing_reason: string | null;
};
type Gen = any; type Grid = any; type Roof = any;
type Load = {
  id: string; appliance_name: string; appliance_type: string | null;
  quantity: number | null; unit_load: number | null; load_unit: string | null;
  hours_used_per_day: number | null; days_used_per_week: number | null;
  calculated_total_connected_kw: number | null; calculated_daily_kwh: number | null;
  proposed_for_solar: string | null; outage_priority: string | null;
};
type Media = { id: string; media_category: string; media_type: string };

export function StepReview({ auditId }: { auditId: string }) {
  const navigate = useNavigate();
  const submitAudit = useServerFn(submitAuditForCurrentUser);
  const fetchCsv = useServerFn(getAuditCsv);
  const [downloading, setDownloading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [audit, setAudit] = useState<Audit | null>(null);
  const [gen, setGen] = useState<Gen | null>(null);
  const [grid, setGrid] = useState<Grid | null>(null);
  const [roof, setRoof] = useState<Roof | null>(null);
  const [loads, setLoads] = useState<Load[]>([]);
  const [media, setMedia] = useState<Media[]>([]);

  useEffect(() => {
    (async () => {
      const [a, g, gr, r, l, m] = await Promise.all([
        supabase.from("audits").select("*").eq("id", auditId).maybeSingle(),
        supabase.from("generator_info").select("*").eq("audit_id", auditId).maybeSingle(),
        supabase.from("grid_info").select("*").eq("audit_id", auditId).maybeSingle(),
        supabase.from("roof_site_info").select("*").eq("audit_id", auditId).maybeSingle(),
        supabase.from("load_items").select("*").eq("audit_id", auditId).order("created_at"),
        supabase.from("audit_media").select("id,media_category,media_type").eq("audit_id", auditId),
      ]);
      setAudit(a.data as Audit);
      setGen(g.data); setGrid(gr.data); setRoof(r.data);
      setLoads((l.data as Load[]) ?? []);
      setMedia((m.data as Media[]) ?? []);
      setLoading(false);
    })();
  }, [auditId]);

  async function submit() {
    if (!audit?.client_name || !audit?.state) {
      toast.error("Client name and state are required");
      return;
    }
    setSubmitting(true);
    try {
      await submitAudit({ data: { auditId } });
      try { await downloadAuditCsv(fetchCsv, auditId); } catch { /* non-blocking */ }
      toast.success("Audit submitted — CSV downloaded");
      navigate({ to: "/my-audits" });
    } catch (e: any) {
      toast.error(e.message ?? "Could not submit audit");
    } finally {
      setSubmitting(false);
    }
  }

  async function downloadNow() {
    setDownloading(true);
    try {
      await downloadAuditCsv(fetchCsv, auditId);
    } catch (e: any) {
      toast.error(e.message ?? "Could not download CSV");
    } finally {
      setDownloading(false);
    }
  }

  if (loading) return <WizardChrome auditId={auditId} stepNum={8}><p className="text-sm text-muted-foreground">Loading…</p></WizardChrome>;

  const totalKw = loads.reduce((s, i) => s + (Number(i.calculated_total_connected_kw) || 0), 0);
  const totalKwh = loads.reduce((s, i) => s + (Number(i.calculated_daily_kwh) || 0), 0);

  const sections = [
    {
      key: "client", step: 1, title: "Client & Site Contact",
      ok: !!audit?.client_name,
      summary: audit?.client_name || "—",
      rows: [
        ["Client / business", audit?.client_name],
        ["Business type", audit?.business_type],
        ["Contact name", audit?.site_contact_name],
        ["Contact phone", audit?.site_contact_phone],
        ["Contact role", audit?.site_contact_role],
        ["Notes", audit?.client_notes],
      ] as [string, any][],
    },
    {
      key: "location", step: 2, title: "Location, Address & GPS",
      ok: !!audit?.state && !!audit?.site_address,
      summary: [audit?.area_city, audit?.state].filter(Boolean).join(", ") || "—",
      rows: [
        ["Address", audit?.site_address],
        ["Area / city", audit?.area_city],
        ["State", audit?.state],
        ["Landmark", audit?.landmark],
        ["GPS", audit?.gps_captured
          ? `${audit.gps_latitude?.toFixed(5)}, ${audit.gps_longitude?.toFixed(5)}`
          : (audit?.gps_missing_reason ? `Not captured — ${audit.gps_missing_reason}` : "Not captured")],
      ] as [string, any][],
    },
    {
      key: "generator", step: 3, title: "Generator",
      ok: !!gen?.has_generator,
      summary: gen?.has_generator === "yes"
        ? `Yes${gen.generator_size ? ` — ${gen.generator_size} ${gen.generator_size_unit ?? ""}` : ""}`
        : (gen?.has_generator || "—"),
      rows: gen?.has_generator === "yes" ? [
        ["Type", gen.generator_type],
        ["Size", gen.generator_size ? `${gen.generator_size} ${gen.generator_size_unit ?? ""}` : null],
        ["Condition", gen.generator_condition],
        ["Location", gen.generator_location],
        ["Hours/day", gen.generator_runtime_hours_per_day],
        ["Fuel", gen.fuel_usage_quantity ? `${gen.fuel_usage_quantity} L ${gen.fuel_usage_period ?? ""}` : null],
        ["Fuel price", gen.fuel_price_unknown ? "Client doesn't know" : (gen.current_fuel_price ? `₦${gen.current_fuel_price}/L` : null)],
        ["Monthly spend", gen.generator_spend_unknown ? "Client doesn't know" : (gen.monthly_generator_spend_ngn ? `₦${Number(gen.monthly_generator_spend_ngn).toLocaleString()}` : null)],
      ] as [string, any][] : [["Has generator", gen?.has_generator || "—"]] as [string, any][],
    },
    {
      key: "grid", step: 4, title: "Grid/ PHCN / NEPA",
      ok: !!grid?.has_grid,
      summary: grid?.has_grid === "yes" ? `Yes — ${grid.grid_reliability || "?"}` : (grid?.has_grid || "—"),
      rows: grid?.has_grid === "yes" ? [
        ["Reliability", grid.grid_reliability],
        ["Hours/day", grid.grid_hours_unknown ? "Client doesn't know" : grid.grid_hours_per_day],
        ["Meter type", grid.meter_type],
        ["Monthly spend", grid.grid_spend_unknown ? "Client doesn't know" : (grid.monthly_grid_spend_ngn ? `₦${Number(grid.monthly_grid_spend_ngn).toLocaleString()}` : null)],
      ] as [string, any][] : [["Has grid", grid?.has_grid || "—"]] as [string, any][],
    },
    {
      key: "roof", step: 5, title: "Roof & Installation Area",
      ok: !!roof?.roof_material,
      summary: [roof?.roof_material, roof?.roof_condition].filter(Boolean).join(" · ") || "—",
      rows: [
        ["Installation area(s)", (roof?.proposed_installation_areas ?? []).join(", ") || roof?.proposed_installation_area],
        ["Proposed Inverter / Battery Location", roof?.proposed_inverter_battery_location],
        ["Roof material", roof?.roof_material],
        ["Roof condition", roof?.roof_condition],
        ["Direction", roof?.roof_direction],
        ["Safe access", roof?.roof_access_possible],
        ["Usable area (m²)", roof?.usable_roof_area_sqm],
        ["Panels → inverter (m)", roof?.distance_panels_to_inverter_m],
        ["Inverter → DB (m)", roof?.distance_inverter_to_db_m],
        ["Shading", (roof?.shading_concerns ?? []).join(", ")],
        ["Access notes", roof?.roof_access_notes],
        ["Follow-up required", roof?.roof_follow_up_required ? "Yes" : null],
      ] as [string, any][],
    },
  ];

  return (
    <WizardChrome auditId={auditId} stepNum={8} saving={submitting} onNext={submit} nextLabel="Submit audit">
      <div className="eb-card space-y-3">
        <div className="space-y-1">
          <p className="text-sm font-medium">Review before submitting</p>
          <p className="text-xs text-muted-foreground">Tap any section to see what was captured. Use the pencil icon to jump back and edit. A CSV will download automatically when you submit.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={downloadNow} disabled={downloading} className="gap-2">
          <Download className="size-4" />
          {downloading ? "Preparing CSV…" : "Download CSV now"}
        </Button>
      </div>

      <Accordion type="multiple" className="space-y-2">
        {sections.map((s) => (
          <AccordionItem key={s.key} value={s.key} className="eb-card !p-0 border">
            <div className="flex items-center pr-2">
              <AccordionTrigger className="flex-1 px-4 py-3 hover:no-underline">
                <div className="flex items-center gap-3 min-w-0 text-left">
                  {s.ok
                    ? <CheckCircle2 className="size-4 text-success shrink-0" />
                    : <AlertTriangle className="size-4 text-warning shrink-0" />}
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{s.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{s.summary}</p>
                  </div>
                </div>
              </AccordionTrigger>
              <Link
                to="/audit/$id/step/$step"
                params={{ id: auditId, step: String(s.step) }}
                className="p-2 text-muted-foreground hover:text-foreground"
                aria-label={`Edit ${s.title}`}
              >
                <Pencil className="size-4" />
              </Link>
            </div>
            <AccordionContent className="px-4 pb-3">
              <dl className="divide-y divide-border border-t border-border">
                {s.rows.map(([label, value]) => (
                  <div key={label} className="py-2 flex items-start justify-between gap-3">
                    <dt className="text-xs text-muted-foreground shrink-0">{label}</dt>
                    <dd className="text-sm font-medium text-right break-words max-w-[60%]">
                      {value === null || value === undefined || value === "" ? <span className="text-muted-foreground">—</span> : String(value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </AccordionContent>
          </AccordionItem>
        ))}

        {/* Appliances */}
        <AccordionItem value="appliances" className="eb-card !p-0 border">
          <div className="flex items-center pr-2">
            <AccordionTrigger className="flex-1 px-4 py-3 hover:no-underline">
              <div className="flex items-center gap-3 min-w-0 text-left">
                {loads.length > 0
                  ? <CheckCircle2 className="size-4 text-success shrink-0" />
                  : <AlertTriangle className="size-4 text-warning shrink-0" />}
                <div className="min-w-0">
                  <p className="text-sm font-medium">Appliances</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {loads.length} items · {totalKw.toFixed(2)} kW · {totalKwh.toFixed(1)} kWh/day
                  </p>
                </div>
              </div>
            </AccordionTrigger>
            <Link
              to="/audit/$id/step/$step"
              params={{ id: auditId, step: "6" }}
              className="p-2 text-muted-foreground hover:text-foreground"
              aria-label="Edit Appliances"
            >
              <Pencil className="size-4" />
            </Link>
          </div>
          <AccordionContent className="px-4 pb-3">
            {loads.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">No appliances captured.</p>
            ) : (
              <div className="border-t border-border divide-y divide-border">
                {loads.map((l) => (
                  <div key={l.id} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{l.appliance_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {l.appliance_type || "—"} · Qty {l.quantity ?? 1}
                          {l.unit_load ? ` · ${l.unit_load}${l.load_unit ?? ""}` : ""}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-medium">{(Number(l.calculated_total_connected_kw) || 0).toFixed(2)} kW</p>
                        <p className="text-xs text-muted-foreground">{(Number(l.calculated_daily_kwh) || 0).toFixed(1)} kWh/day</p>
                      </div>
                    </div>
                    {(l.hours_used_per_day || l.days_used_per_week || l.proposed_for_solar || l.outage_priority) && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {l.hours_used_per_day ? `${l.hours_used_per_day}h/day` : ""}
                        {l.days_used_per_week ? ` · ${l.days_used_per_week} days/week` : ""}
                        {l.proposed_for_solar ? ` · solar: ${l.proposed_for_solar}` : ""}
                        {l.outage_priority ? ` · priority: ${l.outage_priority}` : ""}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Photos */}
        <AccordionItem value="photos" className="eb-card !p-0 border">
          <div className="flex items-center pr-2">
            <AccordionTrigger className="flex-1 px-4 py-3 hover:no-underline">
              <div className="flex items-center gap-3 min-w-0 text-left">
                {media.length > 0
                  ? <CheckCircle2 className="size-4 text-success shrink-0" />
                  : <AlertTriangle className="size-4 text-warning shrink-0" />}
                <div className="min-w-0">
                  <p className="text-sm font-medium">Photos & Videos</p>
                  <p className="text-xs text-muted-foreground">{media.length} uploaded</p>
                </div>
              </div>
            </AccordionTrigger>
            <Link
              to="/audit/$id/step/$step"
              params={{ id: auditId, step: "7" }}
              className="p-2 text-muted-foreground hover:text-foreground"
              aria-label="Edit Photos"
            >
              <Pencil className="size-4" />
            </Link>
          </div>
          <AccordionContent className="px-4 pb-3">
            {media.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">No photos uploaded.</p>
            ) : (
              <ul className="border-t border-border divide-y divide-border">
                {Object.entries(
                  media.reduce<Record<string, number>>((acc, m) => {
                    acc[m.media_category] = (acc[m.media_category] || 0) + 1;
                    return acc;
                  }, {}),
                ).map(([cat, count]) => (
                  <li key={cat} className="py-2 flex justify-between text-sm">
                    <span className="capitalize">{cat.replace(/_/g, " ")}</span>
                    <span className="text-muted-foreground">{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </WizardChrome>
  );
}
