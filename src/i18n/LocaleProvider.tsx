import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { dictionaries, type Dictionary } from "@/i18n/dictionaries";
import { detectLocale, persistLocale, type Locale } from "@/i18n/locale";

interface LocaleContextValue {
  locale: Locale;
  /** Diccionario del idioma activo. */
  t: Dictionary;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => detectLocale());

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    persistLocale(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((current) => {
      const next: Locale = current === "es" ? "en" : "es";
      persistLocale(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const dictionary = dictionaries[locale];
    document.documentElement.lang = locale;
    document.title = dictionary.meta.title;

    const description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute("content", dictionary.meta.description);
  }, [locale]);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, t: dictionaries[locale], setLocale, toggleLocale }),
    [locale, setLocale, toggleLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

function useLocaleContext(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("LocaleProvider is missing: wrap the app root, not individual components.");
  }
  return context;
}

/** Idioma activo. */
export function useLocale(): Locale {
  return useLocaleContext().locale;
}

/** Diccionario del idioma activo. */
export function useT(): Dictionary {
  return useLocaleContext().t;
}

/** Acciones para cambiar de idioma (switcher, atajos, etc.). */
export function useLocaleControls(): {
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
} {
  const { setLocale, toggleLocale } = useLocaleContext();
  return { setLocale, toggleLocale };
}
