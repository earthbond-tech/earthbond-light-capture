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
        {sent && (
          <p className="text-sm text-muted-foreground">
            We sent a sign-in link to <span className="text-foreground font-medium">{email}</span>. Open it on this device to continue.
          </p>
        )}
      </div>
    </div>
  );
}
