import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { APPLIANCE_LIBRARY, APPLIANCE_TYPES, type ApplianceType } from "@/lib/audit-calculations";
import { Plus, Search } from "lucide-react";

interface Props {
  onPick: (a: { name: string; type: ApplianceType; defaultLoadW?: number }) => void;
}

export function AppliancePicker({ onPick }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [custom, setCustom] = useState("");
  const [type, setType] = useState<ApplianceType>("Other");

  const matches = useMemo(() => {
    const lc = q.toLowerCase().trim();
    return APPLIANCE_LIBRARY.filter((a) => !lc || a.name.toLowerCase().includes(lc) || a.type.toLowerCase().includes(lc));
  }, [q]);

  function pick(a: { name: string; type: ApplianceType; defaultLoadW?: number }) {
    onPick(a);
    setOpen(false);
    setQ("");
    setCustom("");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full h-12 rounded-2xl">
          <Plus className="size-4 mr-2" /> Add appliance
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md w-[95vw] max-h-[85vh] flex flex-col p-0 gap-0">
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
          {matches.length === 0 ? (
            <div className="p-4 text-sm text-muted-foreground">No match. Add as custom below.</div>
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
            </ul>
          )}
        </div>

        <div className="border-t border-border p-4 space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Custom appliance</p>
          <Input placeholder="Appliance name" value={custom} onChange={(e) => setCustom(e.target.value)} />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ApplianceType)}
            className="w-full h-10 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            {APPLIANCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <Button
            variant="outline"
            className="w-full"
            disabled={!custom.trim()}
            onClick={() => pick({ name: custom.trim(), type })}
          >
            Add "{custom || "custom"}"
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
