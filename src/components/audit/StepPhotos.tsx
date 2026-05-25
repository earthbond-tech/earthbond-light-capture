import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { WizardChrome } from "./WizardChrome";
import { REQUIRED_MEDIA_CATEGORIES } from "@/lib/audit-constants";
import { Camera, Loader2, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface MediaRow {
  id: string;
  audit_id: string;
  media_category: string;
  media_type: string;
  file_path: string;
  caption: string | null;
}

export function StepPhotos({ auditId }: { auditId: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<MediaRow[]>([]);
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [hasGenerator, setHasGenerator] = useState(false);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  async function reload() {
    const { data } = await supabase.from("audit_media").select("*").eq("audit_id", auditId).order("uploaded_at");
    const rows = (data as MediaRow[]) ?? [];
    setItems(rows);
    // Sign urls for image previews
    const urls: Record<string, string> = {};
    await Promise.all(
      rows.filter((r) => r.media_type === "image").map(async (r) => {
        const { data } = await supabase.storage.from("audit-media").createSignedUrl(r.file_path, 600);
        if (data?.signedUrl) urls[r.id] = data.signedUrl;
      }),
    );
    setSignedUrls(urls);
  }

  useEffect(() => {
    (async () => {
      await reload();
      const { data: gen } = await supabase.from("generator_info").select("has_generator").eq("audit_id", auditId).maybeSingle();
      setHasGenerator(gen?.has_generator === "yes");
      setLoading(false);
    })();
  }, [auditId]);

  async function handleFile(category: string, file: File) {
    setUploadingFor(category);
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
      });
      if (insErr) throw insErr;
      await reload();
    } catch (e: any) {
      toast.error(e.message ?? "Upload failed");
    } finally {
      setUploadingFor(null);
    }
  }

  async function remove(row: MediaRow) {
    if (!confirm("Remove this photo?")) return;
    await supabase.storage.from("audit-media").remove([row.file_path]);
    await supabase.from("audit_media").delete().eq("id", row.id);
    await reload();
  }

  const categories = REQUIRED_MEDIA_CATEGORIES.map((c) => ({
    ...c,
    isRequired: c.required || (c.requiredIfGenerator && hasGenerator),
  }));
  const missingRequired = categories.filter((c) => c.isRequired && !items.some((i) => i.media_category === c.key));

  function next() {
    if (missingRequired.length) {
      toast.error(`Missing: ${missingRequired.map((c) => c.label).join(", ")}`);
      return;
    }
    navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: "8" } });
  }

  if (loading) return <WizardChrome auditId={auditId} stepNum={7}><p className="text-sm text-muted-foreground">Loading…</p></WizardChrome>;

  return (
    <WizardChrome auditId={auditId} stepNum={7} onNext={next} nextDisabled={missingRequired.length > 0}>
      <div className="eb-card text-xs text-muted-foreground">
        Take photos directly from your phone. Required items are marked.
      </div>

      {categories.map((cat) => {
        const cat_items = items.filter((i) => i.media_category === cat.key);
        const done = cat_items.length > 0;
        return (
          <section key={cat.key} className="eb-card space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium flex items-center gap-2">
                  {cat.label}
                  {cat.isRequired && <span className="text-destructive">*</span>}
                  {done && <CheckCircle2 className="size-4 text-success" />}
                </p>
                <p className="text-xs text-muted-foreground">{cat_items.length} uploaded</p>
              </div>
            </div>

            {cat_items.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {cat_items.map((m) => (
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
              ref={(el) => { inputs.current[cat.key] = el; }}
              type="file"
              accept="image/*,video/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(cat.key, file);
                e.target.value = "";
              }}
            />
            <Button
              variant="outline"
              className="w-full h-11 rounded-xl"
              disabled={uploadingFor === cat.key}
              onClick={() => inputs.current[cat.key]?.click()}
            >
              {uploadingFor === cat.key ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <><Camera className="size-4 mr-2" /> Add photo / video</>
              )}
            </Button>
          </section>
        );
      })}
    </WizardChrome>
  );
}
