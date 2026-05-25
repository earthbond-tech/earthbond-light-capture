import { createFileRoute, Link } from "@tanstack/react-router";
import { STEPS, TOTAL_STEPS } from "@/lib/audit-constants";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/audit/$id/step/$step")({
  head: () => ({ meta: [{ title: "Audit — Earthbond" }] }),
  component: Wizard,
});

function Wizard() {
  const { id, step } = Route.useParams();
  const stepNum = Math.min(Math.max(parseInt(step, 10) || 1, 1), TOTAL_STEPS);
  const stepDef = STEPS[stepNum - 1];

  return (
    <div className="eb-shell">
      <header className="px-5 pt-6 pb-4 border-b border-border">
        <Link to="/my-audits" className="inline-flex items-center text-xs text-muted-foreground">
          <ArrowLeft className="size-3.5 mr-1" /> Exit
        </Link>
        <div className="mt-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Step {stepNum} of {TOTAL_STEPS}
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">{stepDef.title}</h1>
        </div>
        <div className="mt-4 h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${(stepNum / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </header>

      <main className="px-5 py-6 pb-32 space-y-4">
        <div className="eb-card">
          <p className="text-sm text-muted-foreground">
            This step ({stepDef.title}) is part of the in-progress build. The full guided form,
            appliance card system, photo uploads and review/submit screens are being implemented next.
          </p>
          <p className="text-xs text-muted-foreground mt-3">Audit ID: {id}</p>
        </div>
      </main>
    </div>
  );
}
