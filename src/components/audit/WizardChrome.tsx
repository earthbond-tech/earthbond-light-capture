import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, Cloud, CloudOff, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STEPS, TOTAL_STEPS } from "@/lib/audit-constants";
import type { SaveStatus } from "@/lib/draft-buffer";

interface Props {
  auditId: string;
  stepNum: number;
  saving?: boolean;
  onNext?: () => void | Promise<unknown>;
  nextLabel?: string;
  nextDisabled?: boolean;
  saveStatus?: SaveStatus;
  children: React.ReactNode;
}

function StatusBadge({ status }: { status: SaveStatus }) {
  if (status === "idle") return null;
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
        <Loader2 className="size-3 animate-spin" /> Saving…
      </span>
    );
  }
  if (status === "saved") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-success">
        <Check className="size-3" /> Saved
      </span>
    );
  }
  if (status === "offline") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-warning">
        <CloudOff className="size-3" /> Saved locally — will sync
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-warning">
      <Cloud className="size-3" /> Couldn't save — kept locally
    </span>
  );
}

export function WizardChrome({
  auditId, stepNum, saving, onNext, nextLabel = "Save & Continue", nextDisabled, saveStatus = "idle", children,
}: Props) {
  const navigate = useNavigate();
  const stepDef = STEPS[stepNum - 1];

  const goPrev = () => {
    if (stepNum > 1) navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: String(stepNum - 1) } });
  };

  return (
    <div className="eb-shell">
      <header className="px-5 pt-6 pb-4 border-b border-border">
        <div className="flex items-center justify-between">
          <Link to="/my-audits" className="inline-flex items-center text-xs text-muted-foreground">
            <ArrowLeft className="size-3.5 mr-1" /> Save & exit
          </Link>
          <StatusBadge status={saveStatus} />
        </div>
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

      <main className="px-5 py-5 pb-36 space-y-4 flex-1">{children}</main>

      <footer className="fixed bottom-0 inset-x-0 mx-auto max-w-md p-4 bg-background/95 backdrop-blur border-t border-border flex gap-2">
        <Button variant="outline" size="lg" onClick={goPrev} disabled={stepNum <= 1} className="rounded-2xl">
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          size="lg"
          className="flex-1 h-12 rounded-2xl"
          onClick={onNext}
          disabled={saving || nextDisabled}
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : (
            <>
              {nextLabel}
              <ChevronRight className="ml-auto size-4" />
            </>
          )}
        </Button>
      </footer>
    </div>
  );
}
