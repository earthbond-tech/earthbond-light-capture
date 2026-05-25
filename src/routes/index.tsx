import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sun, ArrowRight, ClipboardList, History } from "lucide-react";
import { toast } from "sonner";

type PendingProfile = {
  name?: string;
  phone?: string;
  email?: string;
  company?: string;
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Earthbond Site Audit" },
      { name: "description", content: "Capture site, power, roof and load information for solar review." },
    ],
  }),
  component: StartScreen,
});

function StartScreen() {
  const navigate = useNavigate();
  const [session, setSession] = useState<any>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [busy, setBusy] = useState(false);

  async function createAuditForSession(currentSession: any, profile: PendingProfile) {
    await supabase.from("electricians").upsert(
      {
        user_id: currentSession.user.id,
        full_name:
          profile.name || currentSession.user.user_metadata?.full_name || currentSession.user.email!,
        phone: profile.phone || currentSession.user.user_metadata?.phone || null,
        email: currentSession.user.email!,
        company: profile.company || currentSession.user.user_metadata?.company || null,
      },
      { onConflict: "user_id" },
    );

    const { data, error } = await supabase
      .from("audits")
      .insert({ user_id: currentSession.user.id })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as string;
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      let currentSession = data.session;
      const authCode = new URLSearchParams(window.location.search).get("code");
      if (!currentSession && authCode) {
        await supabase.auth.exchangeCodeForSession(authCode);
        window.history.replaceState({}, "", window.location.pathname);
        const refreshed = await supabase.auth.getSession();
        currentSession = refreshed.data.session;
      }

      setSession(currentSession);
      const md = currentSession?.user.user_metadata || {};
      if (md.full_name) setName(md.full_name);
      if (md.phone) setPhone(md.phone);
      if (currentSession?.user.email) setEmail(currentSession.user.email);
      if (md.company) setCompany(md.company);

      if (currentSession && localStorage.getItem("eb_start_after_login") === "1") {
        localStorage.removeItem("eb_start_after_login");
        const pending = localStorage.getItem("eb_pending_profile");
        const profile = pending ? JSON.parse(pending) : {};
        localStorage.removeItem("eb_pending_profile");
        setBusy(true);
        try {
          const auditId = await createAuditForSession(currentSession, profile);
          navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: "1" } });
        } catch (e: any) {
          toast.error(e.message ?? "Could not start audit");
          setBusy(false);
        }
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  async function startNewAudit() {
    if (!email) {
      toast.error("Email is required so we can send your sign-in link");
      return;
    }
    setBusy(true);
    try {
      if (!session) {
        localStorage.setItem(
          "eb_pending_profile",
          JSON.stringify({ name, phone, email, company }),
        );
        localStorage.setItem("eb_start_after_login", "1");
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: window.location.origin + "/",
            data: {
              full_name: name || null,
              phone: phone || null,
              company: company || null,
            },
          },
        });
        if (error) throw error;
        toast.success("Check your email for a sign-in link to start your audit.");
        navigate({ to: "/login", search: { email } });
        return;
      }
      const auditId = await createAuditForSession(session, { name, phone, email, company });
      navigate({ to: "/audit/$id/step/$step", params: { id: auditId, step: "1" } });
    } catch (e: any) {
      toast.error(e.message ?? "Could not start audit");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="eb-shell">
      <header className="px-5 pt-8 pb-6">
        <div className="flex items-center gap-2 text-primary">
          <Sun className="size-7" strokeWidth={2.25} />
          <span className="font-semibold tracking-tight">Earthbond</span>
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Site Audit</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Capture site, power, roof and load information for Solar Ops review.
        </p>
      </header>

      <main className="px-5 pb-32 space-y-4">
        <section className="eb-card space-y-4">
          <p className="text-sm text-muted-foreground">
            Please complete this audit while you are still on-site. You will capture client contact,
            location, generator, NEPA, roof, appliances and required photos.
          </p>
          <div>
            <label className="eb-field-label eb-required">Email</label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" inputMode="email" />
            <p className="eb-field-hint">We'll send you a one-tap sign-in link — no password needed.</p>
          </div>
          <div>
            <label className="eb-field-label">Phone number</label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803..." inputMode="tel" />
          </div>
          <div>
            <label className="eb-field-label">Full name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional" />
          </div>
          <div>
            <label className="eb-field-label">Company / EPC partner</label>
            <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Optional" />
          </div>
        </section>

        <Button size="lg" className="w-full h-14 text-base rounded-2xl" onClick={startNewAudit} disabled={busy}>
          <ClipboardList className="mr-2 size-5" />
          Start New Audit
          <ArrowRight className="ml-auto size-5" />
        </Button>

        <Link to="/my-audits" className="block">
          <Button variant="outline" size="lg" className="w-full h-12 rounded-2xl">
            <History className="mr-2 size-4" /> View My Previous Audits
          </Button>
        </Link>

        {!session && (
          <p className="text-xs text-center text-muted-foreground pt-2">
            You'll get a sign-in link by email — no password needed.
          </p>
        )}
      </main>
    </div>
  );
}
