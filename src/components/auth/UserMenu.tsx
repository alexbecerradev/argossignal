import { useEffect, useId, useRef, useState } from "react";
import { LogOut, UserRound } from "lucide-react";

import { useAuth } from "@/components/auth/useAuth";
import { useT } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  const source = (name || email || "?").trim();
  if (!source) return "?";
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function UserMenu() {
  const t = useT();
  const { profile, user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuId = useId();

  const displayName = profile?.display_name || user?.email || t.auth.signedInAs;
  const email = profile?.email || user?.email || null;
  const avatarUrl = profile?.avatar_url || null;
  const initials = getInitials(profile?.display_name, email);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (target && rootRef.current?.contains(target)) return;
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOut();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t.auth.userMenuLabel}
        className={cn(
          "flex h-9 items-center gap-2 rounded-md border border-border/80 bg-ink-950/40 px-2 text-left transition-colors",
          "hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
        onClick={() => setOpen((value) => !value)}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt=""
            className="size-6 rounded-full border border-border/70 object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="grid size-6 place-items-center rounded-full border border-brand/25 bg-brand/[0.08] font-mono text-[10px] text-brand">
            {initials}
          </span>
        )}
        <span className="hidden max-w-[8rem] truncate text-xs text-foreground/90 sm:block">
          {displayName}
        </span>
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={t.auth.userMenuLabel}
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-border/80 bg-background/95 p-1.5 shadow-card backdrop-blur-xl"
        >
          <div className="flex items-center gap-3 rounded-lg px-2.5 py-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-brand/25 bg-brand/[0.08] text-brand">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  className="size-9 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <UserRound className="size-4" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{displayName}</p>
              {email ? <p className="truncate text-xs text-muted-foreground">{email}</p> : null}
            </div>
          </div>
          <div className="my-1 h-px bg-border/70" aria-hidden="true" />
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-white/[0.04] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            disabled={busy}
            onClick={() => void handleSignOut()}
          >
            <LogOut className="size-4" aria-hidden="true" />
            {busy ? t.auth.loading : t.auth.signOut}
          </button>
        </div>
      ) : null}
    </div>
  );
}