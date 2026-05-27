import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { APPLIANCE_LIBRARY, type ApplianceType } from "@/lib/audit-calculations";
import { Plus, Search } from "lucide-react";

interface Props {
  onPick: (a: { name: string; type: ApplianceType; defaultLoadW?: number }) => void;
}

export function AppliancePicker({ onPick }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const { matches, exactMatch, canAddCustom } = useMemo(() => {
    const lc = q.toLowerCase().trim();
    const matches = lc
      ? APPLIANCE_LIBRARY.filter((a) => a.name.toLowerCase().includes(lc) || a.type.toLowerCase().includes(lc))
      : APPLIANCE_LIBRARY;
    const exact = lc ? APPLIANCE_LIBRARY.some((a) => a.name.toLowerCase() === lc) : true;
    return { matches, exactMatch: exact, canAddCustom: !!lc && !exact };
  }, [q]);

  function pick(a: { name: string; type: ApplianceType; defaultLoadW?: number }) {
    onPick(a);
    setOpen(false);
    setQ("");
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setQ(""); }}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full h-12 rounded-2xl">
          <Plus className="size-4 mr-2" /> Add appliance
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md w-[95vw] max-h-[70vh] flex flex-col p-0 gap-0 top-4 translate-y-0 sm:top-[10%] sm:translate-y-0">
        <DialogHeader className="p-4 border-b border-border">
          <DialogTitle>Add appliance</DialogTitle>
        </DialogHeader>

        <div className="p-4 border-b border-border">
          <div className="relative">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              className="pl-9"
              placeholder="Search e.g. fan, AC, freezer…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {matches.length === 0 && !canAddCustom ? (
            <div className="p-4 text-sm text-muted-foreground">No matches.</div>
          ) : (
            <ul className="divide-y divide-border">
              {matches.map((a) => (
                <li key={a.name}>
                  <button
                    onClick={() => pick(a)}
                    className="w-full text-left px-4 py-3 hover:bg-accent active:bg-accent"
                  >
                    <p className="font-medium text-sm">{a.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.type}{a.defaultLoadW ? ` · ~${a.defaultLoadW} W` : ""}
                    </p>
                  </button>
                </li>
              ))}
              {canAddCustom && (
                <li>
                  <button
                    onClick={() => pick({ name: q.trim(), type: "Other" })}
                    className="w-full text-left px-4 py-3 hover:bg-accent active:bg-accent flex items-center gap-2 text-primary"
                  >
                    <Plus className="size-4" />
                    <span className="font-medium text-sm">Add "{q.trim()}"</span>
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
