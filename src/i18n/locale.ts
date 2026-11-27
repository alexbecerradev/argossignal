export type Locale = "es" | "en";

export const LOCALES: readonly Locale[] = ["es", "en"];

const STORAGE_KEY = "argos-signal:locale";

export const INTL_LOCALE: Record<Locale, string> = {
  es: "es-AR",
  en: "en-US",
};

export function isLocale(value: unknown): value is Locale {
  return value === "es" || value === "en";
}

/**
 * Orden de preferencia: elección guardada → idioma del navegador → español.
 * Si el navegador está en español (cualquier variante) arranca en español;
 * para cualquier otro idioma arranca en inglés, que es el fallback internacional.
 */
export function detectLocale(): Locale {
  if (typeof window === "undefined") return "es";

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    /* localStorage puede estar bloqueado (modo privado, políticas del navegador) */
  }

  const candidates = [
    ...(Array.isArray(window.navigator.languages) ? window.navigator.languages : []),
    window.navigator.language,
  ].filter((value): value is string => typeof value === "string" && value !== "");

  for (const candidate of candidates) {
    const normalized = candidate.toLowerCase();
    if (normalized.startsWith("es")) return "es";
    if (normalized.startsWith("en")) return "en";
  }

  return "en";
}

export function persistLocale(locale: Locale): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* sin persistencia: la elección vive solo en la sesión */
  }
}
