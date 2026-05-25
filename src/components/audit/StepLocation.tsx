import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WizardChrome } from "./WizardChrome";
import { NIGERIAN_STATES, GPS_MISSING_REASONS } from "@/lib/audit-constants";
import { Loader2, MapPin, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export function StepLocation({ auditId }: { auditId: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [f, setF] = useState({
    site_address: "", area_city: "", state: "", landmark: "",
    gps_latitude: null as number | null, gps_longitude: null as number | null,
    gps_captured: false, gps_missing_reason: "",
  });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("audits").select("site_address,area_city,state,landmark,gps_latitude,gps_longitude,gps_captured,gps_missing_reason").eq("id", auditId).maybeSingle();
      if (data) setF((p) => ({ ...p, ...data, gps_missing_reason: data.gps_missing_reason ?? "", site_address: data.site_address ?? "", area_city: data.area_city ?? "", state: data.state ?? "", landmark: data.landmark ?? "" }));
      setLoading(false);
    })();
  }, [auditId]);

  function captureGPS() {
    if (!navigator.geolocation) {
      toast.error("GPS not available on this device");
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setF((p) => ({
          ...p,
          gps_latitude: pos.coords.latitude,
          gps_longitude: pos.coords.longitude,
          gps_captured: true,
          gps_missing_reason: "",
        }));
        setGpsBusy(false);
        toast.success("GPS captured");
      },
      (err) => {
        setGpsBusy(false);
        toast.error(err.message || "Could not capture GPS");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  async function save() {
    if (!f.site_address || !f.state) {
      toast.error("Address and state are required");
      return;
    }
    if (!f.gps_captured && !f.gps_missing_reason) {
      toast.error("Capture GPS or pick a reason it's missing");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("audits").update({
      ...f,
      gps_captured_at: f.gps_captured ? new Date().toISOString() : null,
    }).eq("id", auditId);
    setSaving(false);
    if (error) return toast.error(error.message);
    navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: "3" } });
  }

  if (loading) return <WizardChrome auditId={auditId} stepNum={2}><p className="text-sm text-muted-foreground">Loading…</p></WizardChrome>;

  return (
    <WizardChrome auditId={auditId} stepNum={2} saving={saving} onNext={save}>
      <section className="eb-card space-y-4">
        <div>
          <label className="eb-field-label eb-required">Site address</label>
          <Textarea rows={2} value={f.site_address} onChange={(e) => setF({ ...f, site_address: e.target.value })} />
        </div>
        <div>
          <label className="eb-field-label">Area / city</label>
          <Input value={f.area_city} onChange={(e) => setF({ ...f, area_city: e.target.value })} />
        </div>
        <div>
          <label className="eb-field-label eb-required">State</label>
          <Select value={f.state} onValueChange={(v) => setF({ ...f, state: v })}>
            <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
            <SelectContent className="max-h-80">
              {NIGERIAN_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="eb-field-label">Landmark</label>
          <Input value={f.landmark} onChange={(e) => setF({ ...f, landmark: e.target.value })} placeholder="e.g. opposite Shoprite" />
        </div>
      </section>

      <section className="eb-card space-y-3">
        <p className="text-sm font-medium">GPS location</p>
        {f.gps_captured ? (
          <div className="flex items-start gap-2 text-sm text-success">
            <CheckCircle2 className="size-4 mt-0.5" />
            <div>
              <p className="font-medium">Location captured</p>
              <p className="text-xs text-muted-foreground font-mono">
                {f.gps_latitude?.toFixed(5)}, {f.gps_longitude?.toFixed(5)}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Tap to capture phone GPS while you're on site.</p>
        )}
        <Button variant="outline" className="w-full h-11 rounded-xl" onClick={captureGPS} disabled={gpsBusy}>
          {gpsBusy ? <Loader2 className="size-4 animate-spin" /> : <><MapPin className="size-4 mr-2" />{f.gps_captured ? "Recapture GPS" : "Capture GPS now"}</>}
        </Button>
        {!f.gps_captured && (
          <div>
            <label className="eb-field-label">Or — reason GPS is missing</label>
            <Select value={f.gps_missing_reason} onValueChange={(v) => setF({ ...f, gps_missing_reason: v })}>
              <SelectTrigger><SelectValue placeholder="Select reason" /></SelectTrigger>
              <SelectContent>
                {GPS_MISSING_REASONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
      </section>
    </WizardChrome>
  );
}
