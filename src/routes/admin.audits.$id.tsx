import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  getAuditForAdmin,
  setAuditStatusAdmin,
  getAuditCsvAdmin,
  getMyRoles,
} from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import { ArrowLeft, Download, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { MediaGallery, type AdminMedia } from "@/components/admin/MediaGallery";
import { ADDITIONAL_POWER_EQUIPMENT } from "@/lib/audit-constants";

export const Route = createFileRoute("/admin/audits/$id")({
  head: () => ({ meta: [{ title: "Audit — Admin" }] }),
  component: AdminAudit,
});

function Row({ label, value }: { label: string; value: any }) {
  return (
    <div className="py-1.5 flex items-start justify-between gap-3">
      <dt className="text-xs text-muted-foreground shrink-0">{label}</dt>
      <dd className="text-sm font-medium text-right break-words max-w-[60%]">
        {value === null || value === undefined || value === "" ? <span className="text-muted-foreground">—</span> : String(value)}
      </dd>
    </div>
  );
}

function AdminAudit() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const fetchBundle = useServerFn(getAuditForAdmin);
  const setStatus = useServerFn(setAuditStatusAdmin);
  const fetchCsv = useServerFn(getAuditCsvAdmin);
  const fetchRoles = useServerFn(getMyRoles);

  const [allowed, setAllowed] = useState(false);
  const [bundle, setBundle] = useState<Awaited<ReturnType<typeof getAuditForAdmin>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [working, setWorking] = useState<string | null>(null);

  async function reload() {
    const data = await fetchBundle({ data: { auditId: id } });
    setBundle(data);
  }

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) { navigate({ to: "/login", search: {} }); return; }
      try {
        const { roles } = await fetchRoles();
        if (!roles.includes("admin")) { navigate({ to: "/" }); return; }
        setAllowed(true);
        await reload();
      } catch {
        navigate({ to: "/" });
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function applyStatus(s: "approved" | "rejected" | "needs_clarification" | "uploaded") {
    if (s === "needs_clarification" && !notes.trim()) {
      toast.error("Please add a message describing what's needed");
      return;
    }
    setWorking(s);
    try {
      await setStatus({ data: { auditId: id, status: s, notes: notes.trim() || null } });
      toast.success(`Audit marked ${s.replace(/_/g, " ")}`);
      setNotes("");
      await reload();
    } catch (e: any) {
      toast.error(e.message ?? "Could not update");
    } finally {
      setWorking(null);
    }
  }

  async function downloadCsv() {
    setWorking("csv");
    try {
      const { filename, csv, summaryFilename, summaryCsv } = await fetchCsv({ data: { auditId: id } });
      for (const [name, body] of [[filename, csv], [summaryFilename, summaryCsv]] as const) {
        const blob = new Blob(["\uFEFF" + body], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url; link.download = name;
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (e: any) {
      toast.error(e.message ?? "Download failed");
    } finally {
      setWorking(null);
    }
  }


  if (loading) {
    return <div className="min-h-screen grid place-items-center text-muted-foreground"><Loader2 className="size-5 animate-spin" /></div>;
  }
  if (!allowed || !bundle) return null;

  const { audit, generator, grid, roof, loads, media, reviews, electrician } = bundle;
  const totalKw = loads.reduce((s, i: any) => s + (Number(i.calculated_total_connected_kw) || 0), 0);
  const allMedia = media as unknown as AdminMedia[];
  const cat = (c: string) => allMedia.filter((m) => m.media_category === c && (!m.load_item_id || !c.startsWith("appliance")));
  const forLoad = (id: string, c: string) => allMedia.filter((m) => m.load_item_id === id && m.media_category === c);
  const equipment: string[] = (grid as any)?.additional_power_equipment ?? [];
  const areas: string[] = (roof as any)?.proposed_installation_areas ?? [];
  const hasGen = generator?.has_generator?.toLowerCase() === "yes";
  const gridCats = ["db_board", "meter_area", ...ADDITIONAL_POWER_EQUIPMENT.map((e) => e.photoCategory)];
  const roofCats = ["roof", "car_park", "ground_mount", "shading", "inverter_location", "cable_route"];
  const otherMedia = cat("other");
  const unlinkedAppliance = allMedia.filter((m) => m.media_category.startsWith("appliance") && !loads.some((l: any) => l.id === m.load_item_id));
  const totalKwh = loads.reduce((s, i: any) => s + (Number(i.calculated_daily_kwh) || 0), 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            <Link to="/admin" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
              <ArrowLeft className="size-4" /> Admin
            </Link>
          </div>
          <Button variant="outline" size="sm" onClick={downloadCsv} disabled={working === "csv"} className="gap-2">
            <Download className="size-4" /> {working === "csv" ? "Preparing…" : "Download CSV"}
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6 space-y-4">
        <div className="eb-card">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <p className="text-xs text-muted-foreground font-mono">{audit.audit_reference || "Draft"}</p>
              <h1 className="text-xl font-semibold tracking-tight">{audit.client_name || "Untitled audit"}</h1>
              <p className="text-sm text-muted-foreground">
                {[audit.area_city, audit.state].filter(Boolean).join(", ") || "Location not set"}
              </p>
            </div>
            <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground capitalize">
              {audit.audit_status.replace(/_/g, " ")}
            </span>
          </div>
          {electrician && (
            <div className="mt-3 pt-3 border-t border-border text-sm">
              <p><span className="text-muted-foreground">Electrician: </span>{electrician.full_name}</p>
              <p className="text-xs text-muted-foreground">{electrician.email}{electrician.phone ? ` · ${electrician.phone}` : ""}{electrician.company ? ` · ${electrician.company}` : ""}</p>
            </div>
          )}
        </div>

        <div className="eb-card space-y-3">
          <p className="text-sm font-medium">Review actions</p>
          <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (required for 'Needs clarification')" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => applyStatus("approved")} disabled={!!working}>Approve</Button>
            <Button variant="secondary" onClick={() => applyStatus("needs_clarification")} disabled={!!working}>Request clarification</Button>
            <Button variant="outline" onClick={() => applyStatus("uploaded")} disabled={!!working}>Mark uploaded</Button>
            <Button variant="destructive" onClick={() => applyStatus("rejected")} disabled={!!working}>Reject</Button>
          </div>
        </div>

        <Accordion type="multiple" defaultValue={["client", "loc", "gen", "grid", "roof", "appliances", "media", "reviews"]} className="space-y-2">
          <AccordionItem value="client" className="eb-card !p-0 border">
            <AccordionTrigger className="px-4 py-3 hover:no-underline">Client & Site Contact</AccordionTrigger>
            <AccordionContent className="px-4 pb-3">
              <dl className="border-t border-border divide-y divide-border">
                <Row label="Client" value={audit.client_name} />
                <Row label="Business type" value={audit.business_type} />
                <Row label="Contact name" value={audit.site_contact_name} />
                <Row label="Contact phone" value={audit.site_contact_phone} />
                <Row label="Contact role" value={audit.site_contact_role} />
                <Row label="Notes" value={audit.client_notes} />
              </dl>
              <MediaGallery label="Front of business" items={cat("front_of_business")} required />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="loc" className="eb-card !p-0 border">
            <AccordionTrigger className="px-4 py-3 hover:no-underline">Location & GPS</AccordionTrigger>
            <AccordionContent className="px-4 pb-3">
              <dl className="border-t border-border divide-y divide-border">
                <Row label="Address" value={audit.site_address} />
                <Row label="City" value={audit.area_city} />
                <Row label="State" value={audit.state} />
                <Row label="Landmark" value={audit.landmark} />
                <Row label="GPS" value={audit.gps_captured ? `${audit.gps_latitude}, ${audit.gps_longitude}` : (audit.gps_missing_reason || "Not captured")} />
              </dl>
            </AccordionContent>
          </AccordionItem>

          {(generator || cat("generator").length > 0 || cat("generator_nameplate").length > 0) && (
            <AccordionItem value="gen" className="eb-card !p-0 border">
              <AccordionTrigger className="px-4 py-3 hover:no-underline">Generator</AccordionTrigger>
              <AccordionContent className="px-4 pb-3">
                <dl className="border-t border-border divide-y divide-border">
                  <Row label="Has generator" value={generator?.has_generator} />
                  <Row label="Type" value={generator?.generator_type} />
                  <Row label="Size" value={generator?.generator_size ? `${generator.generator_size} ${generator.generator_size_unit ?? ""}` : null} />
                  <Row label="Condition" value={generator?.generator_condition} />
                  <Row label="Location" value={generator?.generator_location} />
                  <Row label="Runtime hrs/day" value={generator?.generator_runtime_hours_per_day} />
                  <Row label="Fuel price (₦/L)" value={generator?.current_fuel_price} />
                  <Row label="Monthly spend (₦)" value={generator?.monthly_generator_spend_ngn} />
                </dl>
                <MediaGallery label="Generator (front & back)" items={cat("generator")} required={hasGen} />
                <MediaGallery label="Generator nameplate" items={cat("generator_nameplate")} required={hasGen} />
              </AccordionContent>
            </AccordionItem>
          )}

          {(grid || gridCats.some((c) => cat(c).length > 0)) && (
            <AccordionItem value="grid" className="eb-card !p-0 border">
              <AccordionTrigger className="px-4 py-3 hover:no-underline">Grid / NEPA</AccordionTrigger>
              <AccordionContent className="px-4 pb-3">
                <dl className="border-t border-border divide-y divide-border">
                  <Row label="Has grid" value={grid?.has_grid} />
                  <Row label="Reliability" value={grid?.grid_reliability} />
                  <Row label="Hours/day" value={grid?.grid_hours_per_day} />
                  <Row label="Meter type" value={grid?.meter_type} />
                  <Row label="Monthly spend (₦)" value={grid?.monthly_grid_spend_ngn} />
                  <Row label="Monthly kWh" value={(grid as any)?.monthly_grid_kwh} />
                  <Row label="Other power equipment" value={equipment.join(", ")} />
                </dl>
                <MediaGallery label="Distribution Box / Electrical Panel(s)" items={cat("db_board")} required />
                <MediaGallery label="Meter area" items={cat("meter_area")} />
                {ADDITIONAL_POWER_EQUIPMENT.map((e) => (
                  <MediaGallery key={e.key} label={e.label} items={cat(e.photoCategory)} required={(equipment as string[]).includes(e.key)} />
                ))}
              </AccordionContent>
            </AccordionItem>
          )}

          {(roof || roofCats.some((c) => cat(c).length > 0)) && (
            <AccordionItem value="roof" className="eb-card !p-0 border">
              <AccordionTrigger className="px-4 py-3 hover:no-underline">Roof & Installation</AccordionTrigger>
              <AccordionContent className="px-4 pb-3">
                <dl className="border-t border-border divide-y divide-border">
                  <Row label="Installation area(s)" value={(roof?.proposed_installation_areas ?? []).join(", ") || roof?.proposed_installation_area} />
                  <Row label="Inverter / battery location" value={roof?.proposed_inverter_battery_location} />
                  <Row label="Material" value={roof?.roof_material} />
                  <Row label="Condition" value={roof?.roof_condition} />
                  <Row label="Direction" value={roof?.roof_direction} />
                  <Row label="Safe access" value={roof?.roof_access_possible} />
                  <Row label="Usable area (m²)" value={roof?.usable_roof_area_sqm} />
                  <Row label="Panels → inverter (m)" value={roof?.distance_panels_to_inverter_m} />
                  <Row label="Inverter → DB (m)" value={roof?.distance_inverter_to_db_m} />
                  <Row label="Shading" value={(roof?.shading_concerns ?? []).join(", ")} />
                  <Row label="Access notes" value={roof?.roof_access_notes} />
                  <Row label="Unsafe" value={roof?.unsafe_roof_flag ? "Yes" : null} />
                  <Row label="Follow-up required" value={roof?.roof_follow_up_required ? "Yes" : null} />
                </dl>
                <MediaGallery label="Roof" items={cat("roof")} required={areas.includes("Roof")} />
                <MediaGallery label="Car park / canopy area" items={cat("car_park")} required={areas.some((a) => a.toLowerCase().startsWith("car park"))} />
                <MediaGallery label="Ground mount area" items={cat("ground_mount")} required={areas.includes("Ground mount")} />
                <MediaGallery label="Shading area" items={cat("shading")} />
                <MediaGallery label="Proposed Inverter / Battery Location" items={cat("inverter_location")} required />
                <MediaGallery label="Proposed Cable Route/ Path" items={cat("cable_route")} />
              </AccordionContent>
            </AccordionItem>
          )}

          <AccordionItem value="appliances" className="eb-card !p-0 border">
            <AccordionTrigger className="px-4 py-3 hover:no-underline">
              Appliances — {loads.length} items · {totalKw.toFixed(2)} kW · {totalKwh.toFixed(1)} kWh/day
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-3">
              {loads.length === 0 ? (
                <p className="text-sm text-muted-foreground">None captured.</p>
              ) : (
                <ul className="border-t border-border divide-y divide-border">
                  {loads.map((l: any) => (
                    <li key={l.id} className="py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium">{l.appliance_name}</p>
                          <p className="text-xs text-muted-foreground">{l.appliance_type || "—"}</p>
                        </div>
                        <p className="text-sm tabular-nums text-right shrink-0">
                          {(Number(l.calculated_total_connected_kw) || 0).toFixed(2)} kW · {(Number(l.calculated_daily_kwh) || 0).toFixed(1)} kWh/day
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Qty {l.quantity} · {l.unit_load ?? "—"} {l.load_unit ?? ""} each · {l.hours_used_per_day ?? "—"} h/day
                        {l.outage_priority ? ` · ${l.outage_priority}` : ""}{l.proposed_for_solar ? ` · Solar: ${l.proposed_for_solar}` : ""}
                      </p>
                      <div className="grid sm:grid-cols-2 gap-x-4">
                        <MediaGallery label="Photo of appliance" items={forLoad(l.id, "appliance")} required />
                        <MediaGallery label="Photo of nameplate" items={forLoad(l.id, "appliance_nameplate")} required />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </AccordionContent>
          </AccordionItem>

          {(otherMedia.length > 0 || unlinkedAppliance.length > 0) && (
            <AccordionItem value="media" className="eb-card !p-0 border">
              <AccordionTrigger className="px-4 py-3 hover:no-underline">Other site evidence</AccordionTrigger>
              <AccordionContent className="px-4 pb-3">
                <MediaGallery label="Other site evidence" items={otherMedia} />
                <MediaGallery label="Appliance photos not linked to an item" items={unlinkedAppliance} />
              </AccordionContent>
            </AccordionItem>
          )}

          {reviews.length > 0 && (
            <AccordionItem value="reviews" className="eb-card !p-0 border">
              <AccordionTrigger className="px-4 py-3 hover:no-underline">Review history</AccordionTrigger>
              <AccordionContent className="px-4 pb-3">
                <ul className="border-t border-border divide-y divide-border text-sm">
                  {reviews.map((r: any) => (
                    <li key={r.id} className="py-2">
                      <p className="font-medium capitalize">{r.review_status.replace(/_/g, " ")}</p>
                      <p className="text-xs text-muted-foreground">{new Date(r.reviewed_at).toLocaleString()}</p>
                      {r.review_notes && <p className="text-sm mt-1">{r.review_notes}</p>}
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      </main>
    </div>
  );
}
