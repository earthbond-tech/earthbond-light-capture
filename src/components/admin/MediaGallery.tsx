import { Camera, Download, ExternalLink, PlayCircle } from "lucide-react";

export interface AdminMedia {
  id: string;
  media_category: string;
  media_type: string;
  file_path: string;
  load_item_id?: string | null;
  view_url: string | null;
  download_url: string | null;
}

export function MediaGallery({
  label, items, required,
}: { label: string; items: AdminMedia[]; required?: boolean }) {
  if (items.length === 0 && !required) return null;
  return (
    <div className="py-2">
      <p className="text-xs text-muted-foreground flex items-center gap-1.5 mb-2">
        <Camera className="size-3.5 shrink-0" /> {label}
        <span className="ml-auto tabular-nums">{items.length}</span>
      </p>
      {items.length === 0 ? (
        <p className="text-xs text-destructive">No photo</p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {items.map((m) => (
            <div key={m.id} className="rounded-lg border border-border overflow-hidden bg-muted">
              <a href={m.view_url ?? undefined} target="_blank" rel="noreferrer" className="block aspect-square">
                {m.media_type === "image" && m.view_url ? (
                  <img src={m.view_url} alt={label} loading="lazy" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full grid place-items-center text-muted-foreground">
                    <PlayCircle className="size-8" />
                  </div>
                )}
              </a>
              <div className="grid grid-cols-2 text-xs border-t border-border bg-card">
                <a href={m.view_url ?? undefined} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1 py-1.5 hover:bg-muted">
                  <ExternalLink className="size-3" /> Open
                </a>
                <a href={m.download_url ?? undefined} className="flex items-center justify-center gap-1 py-1.5 border-l border-border hover:bg-muted">
                  <Download className="size-3" /> Download
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
