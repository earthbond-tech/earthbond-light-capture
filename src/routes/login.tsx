import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { magicLinkSupabase } from "@/lib/auth-client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Sun } from "lucide-react";


export const Route = createFileRoute("/login")({
  validateSearch: z.object({ email: z.string().optional() }),
  head: () => ({ meta: [{ title: "Sign in — Earthbond Audit" }] }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { email: initial } = Route.useSearch();
  const [email, setEmail] = useState(initial ?? "");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        navigate({ to: "/" });
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) navigate({ to: "/" });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  async function send() {
    if (!email) return;
    setBusy(true);
    try {
      const { error } = await magicLinkSupabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: window.location.origin + "/" },
      });
      if (error) throw error;
      setSent(true);
      toast.success("Magic link sent");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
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
  }


  return (
    <div className="eb-shell px-5 py-10">
      <Link to="/" className="flex items-center gap-2 text-primary">
        <Sun className="size-6" /><span className="font-semibold">Earthbond</span>
      </Link>
      <h1 className="mt-8 text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Enter your email to receive a one-tap sign-in link.
      </p>

      <div className="mt-6 space-y-3 eb-card">
        <label className="eb-field-label">Email</label>
        <Input value={email} inputMode="email" onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        <Button className="w-full h-12 rounded-2xl" onClick={send} disabled={busy || !email}>
          {sent ? "Resend link" : "Send sign-in link"}
        </Button>
        <div className="flex items-center gap-3 py-1">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">or</span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <Button variant="outline" className="w-full h-12 rounded-2xl" onClick={signInWithGoogle} disabled={busy}>
          <svg className="mr-2 size-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.75h3.57c2.08-1.92 3.28-4.74 3.28-8.07z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.75c-.99.66-2.25 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.12A6.6 6.6 0 0 1 5.5 12c0-.74.13-1.46.34-2.12V7.04H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.96l3.66-2.84z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.04l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
          </svg>
          Continue with Google
        </Button>
        {sent && (
          <p className="text-sm text-muted-foreground">
            We sent a sign-in link to <span className="text-foreground font-medium">{email}</span>. Open it on this device to continue.
          </p>

        )}
      </div>
    </div>
  );
}
