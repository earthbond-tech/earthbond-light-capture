import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { listAllAudits, getMyRoles } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, ShieldCheck, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Admin — Earthbond" }] }),
  component: AdminIndex,
});

type Row = Awaited<ReturnType<typeof listAllAudits>>[number];

function AdminIndex() {
  const navigate = useNavigate();
  const fetchAudits = useServerFn(listAllAudits);
  const fetchRoles = useServerFn(getMyRoles);

  const [authChecked, setAuthChecked] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [missingGps, setMissingGps] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        navigate({ to: "/login", search: {} });
        return;
      }
      try {
        const { roles } = await fetchRoles();
        if (!roles.includes("admin")) {
          navigate({ to: "/" });
          return;
        }
        setAllowed(true);
      } catch {
        navigate({ to: "/" });
      } finally {
        setAuthChecked(true);
      }
    })();
  }, [navigate, fetchRoles]);

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    setLoading(true);
    fetchAudits({ data: { status, search, missingGps } })
      .then((data) => { if (!cancelled) setRows(data); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [allowed, status, search, missingGps, fetchAudits]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of rows) c[r.audit_status] = (c[r.audit_status] ?? 0) + 1;
    return c;
  }, [rows]);

  if (!authChecked) {
    return (
      <div className="min-h-screen grid place-items-center text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }
  if (!allowed) return null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" />
            <h1 className="text-lg font-semibold tracking-tight">Earthbond Admin</h1>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
              <ArrowLeft className="size-4" /> Back to site
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/" }); }}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-6 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
          {(["draft", "submitted", "needs_clarification", "approved", "rejected", "uploaded"] as const).map((s) => (
            <div key={s} className="eb-card !p-3">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide">{s.replace(/_/g, " ")}</p>
              <p className="text-xl font-semibold">{counts[s] ?? 0}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 items-end">
          <div className="grow min-w-[200px]">
            <label className="eb-field-label">Search</label>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Client or reference" />
          </div>
          <div className="w-48">
            <label className="eb-field-label">Status</label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="needs_clarification">Needs clarification</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="uploaded">Uploaded</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm h-10">
            <Checkbox checked={missingGps} onCheckedChange={(v) => setMissingGps(!!v)} />
            Missing GPS
          </label>
        </div>

        <div className="eb-card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Reference</th>
                  <th className="text-left px-3 py-2 font-medium">Client</th>
                  <th className="text-left px-3 py-2 font-medium">Electrician</th>
                  <th className="text-left px-3 py-2 font-medium">Location</th>
                  <th className="text-left px-3 py-2 font-medium">Status</th>
                  <th className="text-right px-3 py-2 font-medium">Items</th>
                  <th className="text-left px-3 py-2 font-medium">Created</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading && (
                  <tr><td colSpan={8} className="px-3 py-6 text-center text-muted-foreground">Loading…</td></tr>
                )}
                {!loading && rows.length === 0 && (
                  <tr><td colSpan={8} className="px-3 py-6 text-center text-muted-foreground">No audits match.</td></tr>
                )}
                {!loading && rows.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="px-3 py-2 font-mono text-xs">{r.audit_reference || "—"}</td>
                    <td className="px-3 py-2">{r.client_name || <span className="text-muted-foreground">Untitled</span>}</td>
                    <td className="px-3 py-2">
                      <div className="text-sm">{r.electrician_name || "—"}</div>
                      <div className="text-xs text-muted-foreground">{r.electrician_email || ""}</div>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{[r.area_city, r.state].filter(Boolean).join(", ") || "—"}</td>
                    <td className="px-3 py-2">
                      <span className="inline-block text-[11px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground capitalize">
                        {r.audit_status.replace(/_/g, " ")}
                      </span>
                      {!r.gps_captured && <span className="ml-2 text-[11px] text-warning">No GPS</span>}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.appliance_count}</td>
                    <td className="px-3 py-2 text-muted-foreground text-xs">{new Date(r.created_at).toLocaleDateString()}</td>
                    <td className="px-3 py-2 text-right">
                      <Link
                        to="/admin/audits/$id"
                        params={{ id: r.id }}
                        className="text-primary text-sm font-medium hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
