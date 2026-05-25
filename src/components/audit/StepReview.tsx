import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { submitAuditForCurrentUser } from "@/lib/audit.functions";
import { WizardChrome } from "./WizardChrome";
import { toast } from "sonner";
import { CheckCircle2, AlertTriangle } from "lucide-react";

interface Summary {
  client_name?: string | null;
  business_type?: string | null;
  state?: string | null;
  site_address?: string | null;
  gps_captured?: boolean;
  generator?: { has_generator?: string | null; generator_size?: number | null; generator_size_unit?: string | null };
  grid?: { has_grid?: string | null; grid_reliability?: string | null };
  roof?: { roof_material?: string | null; proposed_installation_area?: string | null };
  loads?: { count: number; totalKw: number; totalKwh: number };
  mediaCount?: number;
}

export function StepReview({ auditId }: { auditId: string }) {
  const navigate = useNavigate();
  const submitAudit = useServerFn(submitAuditForCurrentUser);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [s, setS] = useState<Summary>({});

  useEffect(() => {
    (async () => {
      const [a, g, grid, roof, loads, media] = await Promise.all([
        supabase.from("audits").select("client_name,business_type,state,site_address,gps_captured").eq("id", auditId).maybeSingle(),
        supabase.from("generator_info").select("has_generator,generator_size,generator_size_unit").eq("audit_id", auditId).maybeSingle(),
        supabase.from("grid_info").select("has_grid,grid_reliability").eq("audit_id", auditId).maybeSingle(),
        supabase.from("roof_site_info").select("roof_material,proposed_installation_area").eq("audit_id", auditId).maybeSingle(),
        supabase.from("load_items").select("calculated_total_connected_kw,calculated_daily_kwh").eq("audit_id", auditId),
        supabase.from("audit_media").select("id", { count: "exact", head: true }).eq("audit_id", auditId),
      ]);
      const items = loads.data ?? [];
      setS({
        ...a.data,
        generator: g.data ?? undefined,
        grid: grid.data ?? undefined,
        roof: roof.data ?? undefined,
        loads: {
          count: items.length,
          totalKw: items.reduce((x, i) => x + (i.calculated_total_connected_kw ?? 0), 0),
          totalKwh: items.reduce((x, i) => x + (i.calculated_daily_kwh ?? 0), 0),
        },
        mediaCount: media.count ?? 0,
      });
      setLoading(false);
    })();
  }, [auditId]);

  async function submit() {
    if (!s.client_name || !s.state) {
      toast.error("Client name and state are required");
      return;
    }
    setSubmitting(true);
    try {
      await submitAudit({ data: { auditId } });
      toast.success("Audit submitted");
      navigate({ to: "/my-audits" });
    } catch (e: any) {
      toast.error(e.message ?? "Could not submit audit");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <WizardChrome auditId={auditId} stepNum={8}><p className="text-sm text-muted-foreground">Loading…</p></WizardChrome>;

  const rows: { label: string; value: string; ok: boolean }[] = [
    { label: "Client", value: s.client_name || "—", ok: !!s.client_name },
    { label: "Business type", value: s.business_type || "—", ok: !!s.business_type },
    { label: "State", value: s.state || "—", ok: !!s.state },
    { label: "Address", value: s.site_address || "—", ok: !!s.site_address },
    { label: "GPS", value: s.gps_captured ? "Captured" : "Not captured", ok: !!s.gps_captured },
    {
      label: "Generator",
      value: s.generator?.has_generator === "yes"
        ? `Yes${s.generator.generator_size ? ` — ${s.generator.generator_size} ${s.generator.generator_size_unit ?? ""}` : ""}`
        : s.generator?.has_generator || "—",
      ok: !!s.generator?.has_generator,
    },
    { label: "Grid", value: s.grid?.has_grid === "yes" ? `Yes — ${s.grid.grid_reliability || "?"}` : (s.grid?.has_grid || "—"), ok: !!s.grid?.has_grid },
    { label: "Roof", value: s.roof?.roof_material || "—", ok: !!s.roof?.roof_material },
    { label: "Appliances", value: `${s.loads?.count ?? 0} items · ${(s.loads?.totalKw ?? 0).toFixed(2)} kW · ${(s.loads?.totalKwh ?? 0).toFixed(1)} kWh/day`, ok: (s.loads?.count ?? 0) > 0 },
    { label: "Photos / videos", value: `${s.mediaCount} uploaded`, ok: (s.mediaCount ?? 0) > 0 },
  ];

  return (
    <WizardChrome auditId={auditId} stepNum={8} saving={submitting} onNext={submit} nextLabel="Submit audit">
      <div className="eb-card space-y-2">
        <p className="text-sm font-medium">Review before submitting</p>
        <p className="text-xs text-muted-foreground">Solar Ops will review this audit and may request clarifications.</p>
      </div>

      <div className="eb-card divide-y divide-border !p-0">
        {rows.map((r) => (
          <div key={r.label} className="px-4 py-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{r.label}</p>
              <p className="text-sm font-medium truncate">{r.value}</p>
            </div>
            {r.ok ? (
              <CheckCircle2 className="size-4 text-success shrink-0 mt-1" />
            ) : (
              <AlertTriangle className="size-4 text-warning shrink-0 mt-1" />
            )}
          </div>
        ))}
      </div>
    </WizardChrome>
  );
}
