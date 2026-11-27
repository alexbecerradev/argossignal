import { Info } from "lucide-react";
import { NavLink } from "react-router-dom";
import { LogoMark } from "@/components/layout/Logo";
import { useLocale, useT } from "@/i18n/LocaleProvider";
import { timezoneInfo } from "@/lib/format";

export function SiteFooter() {
  const locale = useLocale();
  const t = useT();
  const tz = timezoneInfo(locale);
  const year = new Date().getFullYear();

  const links = [
    { to: "/", label: t.nav.home },
    { to: "/calendar", label: t.nav.calendar },
    { to: "/feed", label: t.nav.feed },
    { to: "/pulse", label: t.nav.pulse },
    { to: "/accuracy", label: t.nav.accuracy },
  ];

  return (
    <footer className="mt-20 border-t border-border/70 bg-ink-950/50">
      <div className="container py-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-lg border border-brand/20 bg-brand/[0.06] text-brand">
                <LogoMark className="size-5" />
              </span>
              <span className="font-display text-sm font-semibold tracking-tight">
                Argos Signal
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">{t.footer.slogan}</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground/60">
              {t.footer.demo(tz.label, tz.offset)}
            </p>
          </div>

          <nav aria-label={t.nav.footerAria} className="grid grid-cols-2 gap-x-10 gap-y-2 sm:grid-cols-5 md:gap-x-8">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-brand"
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-8 flex items-start gap-2.5 rounded-lg border border-border/70 bg-white/[0.018] px-4 py-3">
          <Info className="mt-0.5 size-3.5 shrink-0 text-brand/80" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-muted-foreground">{t.footer.disclaimer}</p>
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-border/60 pt-5 text-[10px] text-muted-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono uppercase tracking-[0.14em]">{t.footer.copyright(year)}</p>
          <p className="font-mono uppercase tracking-[0.14em]">{t.footer.hours(tz.zone)}</p>
        </div>
      </div>
    </footer>
  );
}
