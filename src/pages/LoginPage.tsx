import { useEffect, useState, type FormEvent } from "react";
import { LogIn, Mail, UserPlus } from "lucide-react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "@/components/auth/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/LocaleProvider";
import { isSupabaseConfigured } from "@/lib/supabase";

type AuthMode = "signIn" | "signUp";

interface LocationState {
  from?: {
    pathname?: string;
  };
}

function getSafeNextPath(state: unknown): string {
  if (!state || typeof state !== "object") return "/";
  const from = (state as LocationState).from;
  const pathname = from?.pathname;
  if (typeof pathname !== "string") return "/";
  if (!pathname.startsWith("/") || pathname.startsWith("//")) return "/";
  if (pathname === "/login" || pathname === "/auth/callback") return "/";
  return pathname;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.35 11.1h-9.18v2.96h5.27c-.23 1.5-1.8 4.4-5.27 4.4-3.17 0-5.76-2.63-5.76-5.86s2.59-5.86 5.76-5.86c1.8 0 3 .77 3.69 1.43l2.52-2.43C16.76 4.24 14.7 3.3 12.17 3.3 7.3 3.3 3.35 7.25 3.35 12.1s3.95 8.8 8.82 8.8c5.09 0 8.47-3.58 8.47-8.62 0-.58-.06-1.02-.14-1.18Z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-3.16 19.49c.5.1.68-.22.68-.48v-1.7c-2.78.61-3.37-1.18-3.37-1.18-.46-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.35 1.08 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.7.11 2.5.33 1.9-1.29 2.74-1.02 2.74-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .26.18.58.69.48A10 10 0 0 0 12 2Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    status,
    signInWithPassword,
    signUpWithPassword,
    signInWithMagicLink,
    signInWithOAuth,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState(false);

  const nextPath = getSafeNextPath(location.state);

  useEffect(() => {
    if (status === "authenticated") {
      navigate(nextPath, { replace: true });
    }
  }, [navigate, nextPath, status]);

  if (status === "loading") {
    return (
      <div className="container flex min-h-[60vh] items-center justify-center py-16">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
          {t.auth.loading}
        </p>
      </div>
    );
  }

  if (status === "authenticated") {
    return <Navigate to={nextPath} replace />;
  }

  const getErrorMessage = (err: unknown): string => {
    if (!isSupabaseConfigured) return t.auth.notConfigured;
    if (err instanceof Error && err.message.trim()) return err.message;
    return t.auth.genericError;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setMagicLinkSent(false);
    setConfirmEmail(false);
    setLoading(true);

    try {
      if (mode === "signIn") {
        await signInWithPassword(email, password);
        navigate(nextPath, { replace: true });
        return;
      }

      const result = await signUpWithPassword(email, password);
      if (result.needsEmailConfirmation) {
        setConfirmEmail(true);
        return;
      }
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleMagicLink = async () => {
    setError(null);
    setConfirmEmail(false);
    setLoading(true);
    try {
      await signInWithMagicLink(email);
      setMagicLinkSent(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: "google" | "github") => {
    setError(null);
    setLoading(true);
    try {
      await signInWithOAuth(provider);
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  const isSignIn = mode === "signIn";
  const title = isSignIn ? t.auth.signInTitle : t.auth.signUpTitle;
  const description = isSignIn ? t.auth.signInDesc : t.auth.signUpDesc;
  const submitLabel = isSignIn ? t.auth.submitSignIn : t.auth.submitSignUp;

  return (
    <div className="container flex min-h-[calc(100dvh-8rem)] items-center justify-center py-12">
      <Card className="w-full max-w-md border-border/80 bg-background/70">
        <CardHeader className="gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand">Argos Signal</p>
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {magicLinkSent ? (
            <div className="rounded-lg border border-brand/20 bg-brand/[0.05] p-4" role="status">
              <p className="text-sm font-medium text-foreground">{t.auth.magicLinkSentTitle}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t.auth.magicLinkSentDesc(email)}</p>
            </div>
          ) : null}

          {confirmEmail ? (
            <div className="rounded-lg border border-brand/20 bg-brand/[0.05] p-4" role="status">
              <p className="text-sm font-medium text-foreground">{t.auth.confirmEmailTitle}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t.auth.confirmEmailDesc(email)}</p>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
              {error}
            </div>
          ) : null}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="text-sm font-medium text-foreground">
                {t.auth.emailLabel}
              </label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={t.auth.emailPlaceholder}
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="text-sm font-medium text-foreground">
                {t.auth.passwordLabel}
              </label>
              <Input
                id="auth-password"
                type="password"
                autoComplete={isSignIn ? "current-password" : "new-password"}
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t.auth.passwordPlaceholder}
                disabled={loading}
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading || !isSupabaseConfigured}>
              {isSignIn ? <LogIn className="size-4" aria-hidden="true" /> : <UserPlus className="size-4" aria-hidden="true" />}
              {loading ? t.auth.loading : submitLabel}
            </Button>
          </form>

          <button
            type="button"
            className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            onClick={() => {
              setMode(isSignIn ? "signUp" : "signIn");
              setError(null);
              setMagicLinkSent(false);
              setConfirmEmail(false);
            }}
          >
            {isSignIn ? t.auth.toggleToSignUp : t.auth.toggleToSignIn}
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-border/70" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-background px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                {t.auth.or}
              </span>
            </div>
          </div>

          <div className="grid gap-2">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={loading || !email || !isSupabaseConfigured}
              onClick={handleMagicLink}
            >
              <Mail className="size-4" aria-hidden="true" />
              {t.auth.magicLink}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={loading || !isSupabaseConfigured}
              onClick={() => void handleOAuth("google")}
            >
              <GoogleIcon />
              {t.auth.continueWithGoogle}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={loading || !isSupabaseConfigured}
              onClick={() => void handleOAuth("github")}
            >
              <GitHubIcon />
              {t.auth.continueWithGithub}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}