import { createFileRoute, notFound } from "@tanstack/react-router";
import { getSharedAudit } from "@/lib/shared-audit.functions";
import { AuditDetailSections } from "@/components/admin/AuditDetailSections";

export const Route = createFileRoute("/shared/audits/$id")({
  loader: async ({ params }) => {
    const bundle = await getSharedAudit({ data: { auditId: params.id } });
    if (!bundle) throw notFound();
    return bundle;
  },
  head: () => ({ meta: [{ title: "Site Audit — Earthbond" }, { name: "robots", content: "noindex" }] }),
  component: SharedAudit,
  notFoundComponent: () => <div className="min-h-screen grid place-items-center text-muted-foreground">This audit isn't shared.</div>,
  errorComponent: () => <div className="min-h-screen grid place-items-center text-muted-foreground">Could not load this audit.</div>,
});

function SharedAudit() {
  const bundle = Route.useLoaderData();
  const { audit } = bundle;
  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-4xl mx-auto px-6 py-6 space-y-4">
        <div className="eb-card">
          <p className="text-xs text-muted-foreground font-mono">{audit.audit_reference}</p>
          <h1 className="text-xl font-semibold tracking-tight">{audit.client_name || "Site audit"}</h1>
          <p className="text-sm text-muted-foreground">{[audit.area_city, audit.state].filter(Boolean).join(", ")}</p>
        </div>
        <AuditDetailSections bundle={bundle} />
      </main>
    </div>
  );
}
