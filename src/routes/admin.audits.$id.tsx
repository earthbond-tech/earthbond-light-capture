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
import { ArrowLeft, Download, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AuditDetailSections } from "@/components/admin/AuditDetailSections";

export const Route = createFileRoute("/admin/audits/$id")({
  head: () => ({ meta: [{ title: "Audit — Admin" }] }),
  component: AdminAudit,
});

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

  const { audit, electrician } = bundle;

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

        <AuditDetailSections bundle={bundle} />
      </main>
    </div>
  );
}
