import { useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useT } from "@/i18n/LocaleProvider";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

function getSafeNextPath(): string {
  const raw = new URLSearchParams(window.location.search).get("next");
  if (!raw) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  if (raw === "/login" || raw === "/auth/callback") return "/";
  return raw;
}

export function AuthCallbackPage() {
  const t = useT();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const run = async () => {
      if (!isSupabaseConfigured || !supabase) {
        if (active) setError(t.auth.notConfigured);
        return;
      }

      const url = new URL(window.location.href);
      const urlError =
        url.searchParams.get("error_description") || url.searchParams.get("error");
      if (urlError) {
        if (active) setError(urlError);
        return;
      }

      const code = url.searchParams.get("code");
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (!active) return;
        if (exchangeError) {
          setError(exchangeError.message || t.auth.callbackErrorDesc);
          return;
        }
        navigate(getSafeNextPath(), { replace: true });
        return;
      }

      const { data, error: sessionError } = await supabase.auth.getSession();
      if (!active) return;
      if (sessionError) {
        setError(sessionError.message || t.auth.callbackErrorDesc);
        return;
      }
      if (data.session) {
        navigate(getSafeNextPath(), { replace: true });
        return;
      }

      setError(t.auth.callbackErrorDesc);
    };

    void run();
    return () => {
      active = false;
    };
  }, [navigate, t.auth.callbackErrorDesc, t.auth.notConfigured]);

  return (
    <div className="container flex min-h-[calc(100dvh-8rem)] items-center justify-center py-12">
      <Card className="w-full max-w-md border-border/80 bg-background/70">
        <CardHeader className="gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand">Argos Signal</p>
          <CardTitle className="text-2xl">
            {error ? t.auth.callbackErrorTitle : t.auth.signIn}
          </CardTitle>
          <CardDescription>
            {error ? t.auth.callbackErrorDesc : t.auth.callbackLoading}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? (
            <>
              <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>{error}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild>
                  <Link to="/login">{t.auth.backToLogin}</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/">{t.auth.goHome}</Link>
                </Button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 rounded-lg border border-border/70 bg-ink-950/40 p-4 text-sm text-muted-foreground" role="status" aria-live="polite">
              <Loader2 className="size-4 animate-spin text-brand" aria-hidden="true" />
              <span>{t.auth.callbackLoading}</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}