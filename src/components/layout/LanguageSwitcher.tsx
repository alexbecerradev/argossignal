import { useLocale, useLocaleControls, useT } from "@/i18n/LocaleProvider";
import { LOCALES } from "@/i18n/locale";
import { cn } from "@/lib/utils";

/**
 * Selector ES / EN. Es un grupo de botones con `aria-pressed`: no necesita
 * librería, no navega y no pierde el estado de la página.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const locale = useLocale();
  const { setLocale } = useLocaleControls();
  const t = useT();

  return (
    <div
      role="group"
      aria-label={t.language.switchAria}
      className={cn(
        "inline-flex shrink-0 items-center rounded-md border border-border/80 bg-ink-950/60 p-0.5",
        className,
      )}
    >
      {LOCALES.map((value) => {
        const active = value === locale;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setLocale(value)}
            aria-pressed={active}
            title={t.language[value]}
            className={cn(
              "h-6 rounded-[4px] px-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors",
              active
                ? "bg-white/[0.07] text-brand"
                : "text-muted-foreground hover:bg-white/[0.03] hover:text-foreground",
            )}
          >
            {value}
          </button>
        );
      })}
    </div>
  );
}
