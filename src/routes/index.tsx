import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { magicLinkSupabase } from "@/lib/auth-client";
import { lovable } from "@/integrations/lovable";
import { createAuditForCurrentUser } from "@/lib/audit.functions";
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
  const createAudit = useServerFn(createAuditForCurrentUser);
  const [session, setSession] = useState<any>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [busy, setBusy] = useState(false);

  async function createAuditForSession(currentSession: any, profile: PendingProfile) {
    const result = await createAudit({ data: { profile } });
    return result.auditId;
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      let currentSession = data.session;
      if (window.location.hash.includes("access_token=")) {
        const refreshed = await magicLinkSupabase.auth.getSession();
        currentSession = refreshed.data.session ?? currentSession;
        window.history.replaceState({}, "", window.location.pathname);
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
        const { error } = await magicLinkSupabase.auth.signInWithOtp({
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

        {!session && (
          <>
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">or</span>
              <div className="h-px flex-1 bg-border" />
            </div>
            <Button
              variant="outline"
              size="lg"
              className="w-full h-12 rounded-2xl"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const result = await lovable.auth.signInWithOAuth("google", {
                    redirect_uri: window.location.origin + "/",
                  });
                  if (result.error) throw result.error;
                } catch (e: any) {
                  toast.error(e.message ?? "Could not sign in with Google");
                  setBusy(false);
                }
              }}
            >
              <svg className="mr-2 size-5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.75h3.57c2.08-1.92 3.28-4.74 3.28-8.07z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.75c-.99.66-2.25 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.12A6.6 6.6 0 0 1 5.5 12c0-.74.13-1.46.34-2.12V7.04H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.96l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.04l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
              </svg>
              Continue with Google
            </Button>
          </>
        )}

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
