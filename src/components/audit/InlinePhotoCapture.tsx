import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Camera, Loader2, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface MediaRow {
  id: string;
  audit_id: string;
  media_category: string;
  media_type: string;
  file_path: string;
}

interface Props {
  auditId: string;
  category: string;
  label: string;
  required?: boolean;
  loadItemId?: string;
  compact?: boolean;
}

export function InlinePhotoCapture({ auditId, category, label, required, loadItemId, compact }: Props) {
  const [items, setItems] = useState<MediaRow[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function reload() {
    let q = supabase.from("audit_media").select("*").eq("audit_id", auditId).eq("media_category", category);
    if (loadItemId) q = q.eq("load_item_id", loadItemId);
    const { data } = await q.order("uploaded_at");
    const rows = (data as MediaRow[]) ?? [];
    setItems(rows);
    const urls: Record<string, string> = {};
    await Promise.all(
      rows.filter((r) => r.media_type === "image").map(async (r) => {
        const { data } = await supabase.storage.from("audit-media").createSignedUrl(r.file_path, 600);
        if (data?.signedUrl) urls[r.id] = data.signedUrl;
      }),
    );
    setSignedUrls(urls);
    setLoading(false);
  }

  useEffect(() => { reload(); /* eslint-disable-next-line */ }, [auditId, category, loadItemId]);

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${user.id}/${auditId}/${category}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("audit-media").upload(path, file, {
        contentType: file.type, upsert: false,
      });
      if (upErr) throw upErr;
      const mediaType = file.type.startsWith("video") ? "video" : "image";
      const { error: insErr } = await supabase.from("audit_media").insert({
        audit_id: auditId, media_category: category, media_type: mediaType,
        file_path: path, uploaded_by: user.id,
        ...(loadItemId ? { load_item_id: loadItemId } : {}),
      });
      if (insErr) throw insErr;
      await reload();
    } catch (e: any) {
      toast.error(e.message ?? "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function remove(row: MediaRow) {
    if (!confirm("Remove this photo?")) return;
    await supabase.storage.from("audit-media").remove([row.file_path]);
    await supabase.from("audit_media").delete().eq("id", row.id);
    await reload();
  }

  const done = items.length > 0;

  return (
    <div className={compact ? "space-y-2" : "space-y-3 rounded-xl border border-border bg-muted/30 p-3"}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium flex items-center gap-2 whitespace-pre-line">
          <Camera className="size-4 text-muted-foreground shrink-0" />
          {label}
          {!label.includes("*") && required && <span className="text-destructive">*</span>}
          {done && <CheckCircle2 className="size-4 text-success shrink-0" />}
        </p>
        <p className="text-xs text-muted-foreground">{items.length}</p>
      </div>

      {!loading && items.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {items.map((m) => (
            <div key={m.id} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
              {m.media_type === "image" && signedUrls[m.id] ? (
                <img src={signedUrls[m.id]} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                  {m.media_type}
                </div>
              )}
              <button
                onClick={() => remove(m)}
                className="absolute top-1 right-1 bg-background/90 rounded-full p-1 text-destructive"
                aria-label="Remove"
              >
                <Trash2 className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
      <Button
        variant="outline"
        size="sm"
        className="w-full h-10 rounded-lg"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? <Loader2 className="size-4 animate-spin" /> : <><Camera className="size-4 mr-2" /> Add photo / video</>}
      </Button>
    </div>
  );
}
