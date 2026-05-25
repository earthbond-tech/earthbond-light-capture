import { createFileRoute } from "@tanstack/react-router";
import { TOTAL_STEPS } from "@/lib/audit-constants";
import { StepClient } from "@/components/audit/StepClient";
import { StepLocation } from "@/components/audit/StepLocation";
import { StepGenerator } from "@/components/audit/StepGenerator";
import { StepGrid } from "@/components/audit/StepGrid";
import { StepRoof } from "@/components/audit/StepRoof";
import { StepAppliances } from "@/components/audit/StepAppliances";
import { StepPhotos } from "@/components/audit/StepPhotos";
import { StepReview } from "@/components/audit/StepReview";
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
    case 3: return <StepGenerator auditId={id} />;
    case 4: return <StepGrid auditId={id} />;
    case 5: return <StepRoof auditId={id} />;
    case 6: return <StepAppliances auditId={id} />;
    case 7: return <StepPhotos auditId={id} />;
    case 8: return <StepReview auditId={id} />;
    default: return <StepPlaceholder auditId={id} stepNum={stepNum} />;
  }
}
