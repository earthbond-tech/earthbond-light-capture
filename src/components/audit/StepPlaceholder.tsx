import { useNavigate } from "@tanstack/react-router";
import { WizardChrome } from "./WizardChrome";
import { STEPS, TOTAL_STEPS } from "@/lib/audit-constants";

export function StepPlaceholder({ auditId, stepNum }: { auditId: string; stepNum: number }) {
  const navigate = useNavigate();
  const next = Math.min(stepNum + 1, TOTAL_STEPS);
  return (
    <WizardChrome
      auditId={auditId}
      stepNum={stepNum}
      onNext={() => navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: String(next) } })}
      nextLabel={stepNum === TOTAL_STEPS ? "Done" : "Skip for now"}
    >
      <div className="eb-card space-y-2">
        <p className="text-sm font-medium">{STEPS[stepNum - 1].title}</p>
        <p className="text-sm text-muted-foreground">
          This step is part of the in-progress build. The full form will appear here in the next iteration.
        </p>
      </div>
    </WizardChrome>
  );
}
