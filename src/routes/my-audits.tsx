import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, ShieldCheck } from "lucide-react";
import { getAuditCsv } from "@/lib/audit.functions";
import { getMyRoles } from "@/lib/admin.functions";
import { toast } from "sonner";


export const Route = createFileRoute("/my-audits")({
  head: () => ({ meta: [{ title: "My Audits — Earthbond" }] }),
  component: MyAudits,
});

function MyAudits() {
  const navigate = useNavigate();
  const fetchCsv = useServerFn(getAuditCsv);
  const fetchRoles = useServerFn(getMyRoles);
  const [loading, setLoading] = useState(true);
  const [audits, setAudits] = useState<any[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);


  async function handleDownload(e: React.MouseEvent, auditId: string) {
    e.preventDefault();
    e.stopPropagation();
    setDownloadingId(auditId);
    try {
      const { filename, csv, summaryFilename, summaryCsv } = await fetchCsv({ data: { auditId } });
      for (const [name, body] of [[filename, csv], [summaryFilename, summaryCsv]] as const) {
        const blob = new Blob(["\uFEFF" + body], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url; link.download = name;
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (err: any) {
      toast.error(err.message ?? "Could not download CSV");
    } finally {
      setDownloadingId(null);
    }
  }


  useEffect(() => {
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) {
        navigate({ to: "/login", search: {} });
        return;
      }
      try {
        const { roles } = await fetchRoles();
        setIsAdmin(roles.includes("admin"));
      } catch { /* ignore */ }
      const { data } = await supabase
        .from("audits")
        .select("id, audit_reference, client_name, audit_status, created_at, submitted_at")
        .order("created_at", { ascending: false });
      setAudits(data ?? []);
      setLoading(false);
    })();
  }, [navigate, fetchRoles]);


  return (
    <div className="eb-shell px-5 py-6">
      <Link to="/" className="inline-flex items-center text-sm text-muted-foreground">
        <ArrowLeft className="size-4 mr-1" /> Back
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">My Audits</h1>

      {isAdmin && (
        <Link to="/admin" className="mt-4 block">
          <Button variant="outline" className="w-full gap-2">
            <ShieldCheck className="size-4" /> Open Admin Dashboard
          </Button>
        </Link>
      )}

      <div className="mt-4 space-y-2">

        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!loading && audits.length === 0 && (
          <div className="eb-card text-sm text-muted-foreground">No audits yet.</div>
        )}
        {audits.map((a) => (
          <Link
            key={a.id}
            to="/audit/$id/step/$step"
            params={{ id: a.id, step: "1" }}
            className="block eb-card hover:border-primary/40 transition-colors"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">{a.client_name || "Untitled audit"}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {a.audit_reference || "Draft"} · {new Date(a.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground capitalize">
                  {a.audit_status.replace(/_/g, " ")}
                </span>
                <button
                  type="button"
                  onClick={(e) => handleDownload(e, a.id)}
                  disabled={downloadingId === a.id}
                  aria-label="Download CSV"
                  className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-50"
                >
                  <Download className="size-4" />
                </button>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <Button variant="outline" className="mt-6 w-full" onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/" }); }}>
        Sign out
      </Button>
    </div>
  );
}
