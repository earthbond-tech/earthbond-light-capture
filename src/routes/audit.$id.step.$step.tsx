import { createFileRoute } from "@tanstack/react-router";
import { TOTAL_STEPS } from "@/lib/audit-constants";
import { StepClient } from "@/components/audit/StepClient";
import { StepLocation } from "@/components/audit/StepLocation";
import { StepAppliances } from "@/components/audit/StepAppliances";
import { StepPlaceholder } from "@/components/audit/StepPlaceholder";

export const Route = createFileRoute("/audit/$id/step/$step")({
  head: () => ({ meta: [{ title: "Audit — Earthbond" }] }),
  component: Wizard,
});

function Wizard() {
  const { id, step } = Route.useParams();
  const stepNum = Math.min(Math.max(parseInt(step, 10) || 1, 1), TOTAL_STEPS);

  switch (stepNum) {
    case 1: return <StepClient auditId={id} />;
    case 2: return <StepLocation auditId={id} />;
    case 6: return <StepAppliances auditId={id} />;
    default: return <StepPlaceholder auditId={id} stepNum={stepNum} />;
  }
}
