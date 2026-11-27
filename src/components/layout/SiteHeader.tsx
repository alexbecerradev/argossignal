import { useEffect, useState } from "react";
import { Activity, CalendarDays, Crosshair, Home, LogIn, Rss } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";
import { UserMenu } from "@/components/auth/UserMenu";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Logo } from "@/components/layout/Logo";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import { INTL_LOCALE } from "@/i18n/locale";
import { cn } from "@/lib/utils";

function useNavItems() {
  const t = useT();
  return [
    { to: "/", label: t.nav.home, icon: Home, hint: t.nav.homeHint, end: true },
    { to: "/calendar", label: t.nav.calendar, icon: CalendarDays, hint: t.nav.calendarHint, end: false },
    { to: "/feed", label: t.nav.feed, icon: Rss, hint: t.nav.feedHint, end: false },
    { to: "/pulse", label: t.nav.pulse, icon: Activity, hint: t.nav.pulseHint, end: false },
    { to: "/accuracy", label: t.nav.accuracy, icon: Crosshair, hint: t.nav.accuracyHint, end: false },
  ];
}

function LocalClock() {
  const locale = useLocale();
  const t = useT();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const time = new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(now);

  return (
    <div className="flex items-center gap-2.5 rounded-md border border-border/80 bg-ink-950/60 px-2.5 py-1.5">
      <span className="relative flex size-1.5">
        <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-bull" />
        <span className="relative inline-flex size-1.5 animate-pulse-dot rounded-full bg-bull" />
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        {t.header.live}
      </span>
      <span className="h-3 w-px bg-border" aria-hidden="true" />
      <span className="num font-mono text-[11px] text-foreground/90" aria-label={t.header.localTime(time)}>
        {time}
      </span>
    </div>
  );
}

export function SiteHeader() {
  const t = useT();
  const items = useNavItems();
  const { status } = useAuth();

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/65">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav aria-label={t.nav.mainAria} className="hidden items-center gap-1 md:flex">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={item.hint}
              className={({ isActive }) =>
                cn(
                  "group relative flex h-9 items-center gap-2 rounded-md px-3 font-mono text-[11px] uppercase tracking-[0.13em] transition-colors",
                  isActive
                    ? "bg-white/[0.055] text-foreground"
                    : "text-muted-foreground hover:bg-white/[0.03] hover:text-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon
                    className={cn("size-3.5", isActive ? "text-brand" : "text-muted-foreground/70")}
                    aria-hidden="true"
                  />
                  {item.label}
                  {isActive && (
                    <span
                      className="absolute inset-x-3 -bottom-[13px] h-px bg-gradient-to-r from-transparent via-brand to-transparent"
                      aria-hidden="true"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {status === "authenticated" ? (
            <UserMenu />
          ) : status === "anonymous" ? (
            <Link
              to="/login"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border/80 bg-ink-950/40 px-2.5 text-muted-foreground transition-colors hover:bg-white/[0.04] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-3"
              aria-label={t.auth.signIn}
            >
              <LogIn className="size-3.5" aria-hidden="true" />
              <span className="hidden font-mono text-[11px] uppercase tracking-[0.13em] sm:inline">
                {t.auth.signIn}
              </span>
            </Link>
          ) : (
            <div className="h-9 w-9 rounded-md border border-border/60 bg-white/[0.02]" aria-hidden="true" />
          )}
          <LanguageSwitcher />
          <div className="hidden lg:block">
            <LocalClock />
          </div>
          <div className="hidden items-center gap-1.5 md:flex lg:hidden">
            <span className="size-1.5 animate-pulse-dot rounded-full bg-bull" aria-hidden="true" />
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
              {t.header.liveShort}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const t = useT();
  const items = useNavItems();

  return (
    <nav
      aria-label={t.nav.mobileAria}
      className="safe-bottom fixed inset-x-0 bottom-0 z-50 border-t border-border/80 bg-background/95 backdrop-blur-xl md:hidden"
    >
      <div className="grid grid-cols-5">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                "flex h-16 flex-col items-center justify-center gap-1.5 transition-colors",
                isActive ? "text-brand" : "text-muted-foreground",
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className="size-[18px]" aria-hidden="true" />
                <span className="font-mono text-[9px] uppercase tracking-[0.12em]">{item.label}</span>
                <span
                  className={cn(
                    "h-0.5 w-6 rounded-full transition-colors",
                    isActive ? "bg-brand" : "bg-transparent",
                  )}
                  aria-hidden="true"
                />
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
