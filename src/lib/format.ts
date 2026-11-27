import {
  CALENDAR_CATEGORY_LABELS,
  EVENT_TYPE_LABELS,
  IMPACT_LABELS,
  SENTIMENT_LABELS,
  type EventType,
  type Sentiment,
} from "@/lib/data";
import { dictionaries } from "@/i18n/dictionaries";
import { INTL_LOCALE, type Locale } from "@/i18n/locale";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

type CategoryKey = keyof typeof CALENDAR_CATEGORY_LABELS.es;

/* -------------------------------------------------------------------------- */
/*                          Formatters por idioma                             */
/* -------------------------------------------------------------------------- */

interface IntlBundle {
  day: Intl.DateTimeFormat;
  shortDate: Intl.DateTimeFormat;
  time: Intl.DateTimeFormat;
  weekday: Intl.DateTimeFormat;
  month: Intl.DateTimeFormat;
  offset: Intl.DateTimeFormat;
}

const intlCache = new Map<Locale, IntlBundle>();

/**
 * Construir un `Intl.DateTimeFormat` es caro: se cachea uno por idioma.
 * La hora queda en formato 24 h en ambos idiomas, por la estética de terminal.
 */
function intl(locale: Locale): IntlBundle {
  const cached = intlCache.get(locale);
  if (cached) return cached;

  const tag = INTL_LOCALE[locale];
  const bundle: IntlBundle = {
    day: new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long" }),
    shortDate: new Intl.DateTimeFormat(tag, { day: "numeric", month: "short" }),
    time: new Intl.DateTimeFormat(tag, { hour: "2-digit", minute: "2-digit", hour12: false }),
    weekday: new Intl.DateTimeFormat(tag, { weekday: "long" }),
    month: new Intl.DateTimeFormat(tag, { month: "short" }),
    offset: new Intl.DateTimeFormat(tag, { timeZoneName: "shortOffset" }),
  };
  intlCache.set(locale, bundle);
  return bundle;
}

export function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function trimPunct(value: string): string {
  return value.replace(/\.$/, "");
}

/* -------------------------------------------------------------------------- */
/*                       Labels tolerantes a datos de la DB                   */
/* -------------------------------------------------------------------------- */

export function eventTypeLabel(value: string | null | undefined, locale: Locale): string {
  if (typeof value !== "string") return dictionaries[locale].common.other;
  return EVENT_TYPE_LABELS[locale][value as EventType] ?? dictionaries[locale].common.other;
}

export function impactLabel(value: number | null | undefined, locale: Locale): string {
  if (value === 1 || value === 2 || value === 3) return IMPACT_LABELS[locale][value];
  return dictionaries[locale].common.unclassified;
}

export function sentimentLabel(value: string | null | undefined, locale: Locale): string {
  if (typeof value !== "string") return dictionaries[locale].common.unclassified;
  return SENTIMENT_LABELS[locale][value as Sentiment] ?? dictionaries[locale].common.unclassified;
}

export function categoryLabel(value: string | null | undefined, locale: Locale): string {
  if (typeof value !== "string" || value === "") return dictionaries[locale].common.noCategory;
  return CALENDAR_CATEGORY_LABELS[locale][value as CategoryKey] ?? value;
}

/* -------------------------------------------------------------------------- */
/*                             Tiempo relativo                                */
/* -------------------------------------------------------------------------- */

/** "hace 12 min" / "12 min ago" */
export function relativeTime(
  value: string | number | Date | null | undefined,
  locale: Locale,
  now: number = Date.now(),
): string {
  const t = dictionaries[locale].time;
  const date = toDate(value);
  if (!date) return t.noDate;
  const diff = now - date.getTime();

  if (diff < 0) return countdown(date.toISOString(), locale, now)?.label ?? t.scheduled;
  if (diff < MINUTE) return t.now;
  if (diff < HOUR) return t.agoMinute(Math.max(1, Math.floor(diff / MINUTE)));
  if (diff < DAY) return t.agoHour(Math.floor(diff / HOUR));
  if (diff < 7 * DAY) return t.agoDay(Math.floor(diff / DAY));
  return t.onDate(formatDateShort(date, locale));
}

export interface CountdownValue {
  label: string;
  /** Verdadero cuando el evento está por ocurrir (o ya ocurrió). */
  imminent: boolean;
}

/** "en 2 h 15 min" / "in 2 h 15 min" */
export function countdown(
  value: string | number | Date | null | undefined,
  locale: Locale,
  now: number = Date.now(),
): CountdownValue | null {
  const t = dictionaries[locale].time;
  const date = toDate(value);
  if (!date) return null;
  const diff = date.getTime() - now;

  if (diff <= 0) return { label: t.inNow, imminent: true };
  const minutes = Math.floor(diff / MINUTE);
  if (minutes < 1) return { label: t.inUnderMinute, imminent: true };
  if (minutes < 60) return { label: t.inMinute(minutes), imminent: true };

  const hours = Math.floor(diff / HOUR);
  const restMinutes = Math.floor((diff % HOUR) / MINUTE);
  if (hours < 24) {
    const label =
      hours < 6 && restMinutes > 0 ? t.inHourMinute(hours, restMinutes) : t.inHour(hours);
    return { label, imminent: false };
  }

  const days = Math.floor(diff / DAY);
  const restHours = Math.floor((diff % DAY) / HOUR);
  if (days < 7 && restHours > 0) return { label: t.inDayHour(days, restHours), imminent: false };
  return { label: t.inDay(days), imminent: false };
}

/* -------------------------------------------------------------------------- */
/*                                   Fechas                                   */
/* -------------------------------------------------------------------------- */

export function formatClock(
  value: string | number | Date | null | undefined,
  locale: Locale,
): string {
  const date = toDate(value);
  if (!date) return "--:--";
  return intl(locale).time.format(date);
}

export function formatDateShort(
  value: string | number | Date | null | undefined,
  locale: Locale,
): string {
  const date = toDate(value);
  if (!date) return "—";
  return trimPunct(intl(locale).shortDate.format(date));
}

export function formatDateTime(
  value: string | number | Date | null | undefined,
  locale: Locale,
): string {
  const date = toDate(value);
  if (!date) return "—";
  return `${intl(locale).shortDate.format(date)} · ${intl(locale).time.format(date)}`;
}

export function formatLongDate(
  value: string | number | Date | null | undefined,
  locale: Locale,
): string {
  const date = toDate(value);
  if (!date) return "—";
  return capitalize(trimPunct(intl(locale).day.format(date)));
}

export function weekdayName(
  value: string | number | Date | null | undefined,
  locale: Locale,
): string {
  const date = toDate(value);
  if (!date) return "";
  return capitalize(trimPunct(intl(locale).weekday.format(date)));
}

export function monthShort(
  value: string | number | Date | null | undefined,
  locale: Locale,
): string {
  const date = toDate(value);
  if (!date) return "";
  return trimPunct(intl(locale).month.format(date));
}

/** Local calendar-day key, used to group events in the user's timezone. */
export function localDayKey(value: string | number | Date): string {
  const date = toDate(value);
  if (!date) return "invalid";
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function startOfLocalDay(value: Date): Date {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function addLocalDays(value: Date, days: number): Date {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return localDayKey(a) === localDayKey(b);
}

/** Day heading used by the calendar: "Hoy", "Mañana" or "Viernes 28". */
export function dayHeading(
  value: string | number | Date,
  locale: Locale,
  now: number = Date.now(),
): string {
  const date = toDate(value);
  if (!date) return "—";
  const today = new Date(now);
  const tomorrow = addLocalDays(today, 1);

  if (isSameLocalDay(date, today)) return dictionaries[locale].calendar.today;
  if (isSameLocalDay(date, tomorrow)) return dictionaries[locale].calendar.tomorrow;
  return `${weekdayName(date, locale)} ${date.getDate()}`;
}

/* -------------------------------------------------------------------------- */
/*                                  Números                                   */
/* -------------------------------------------------------------------------- */

/** Dot-decimal formatting, consistent with the trading data shown in the UI. */
export function decimal(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toFixed(digits);
}

export function formatPct(
  value: number | null | undefined,
  options: { digits?: number; signed?: boolean } = {},
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const abs = Math.abs(value);
  const digits = options.digits ?? (abs < 1 ? 2 : 1);
  const formatted = Number(value.toFixed(digits)).toString();
  const sign = options.signed && value > 0 ? "+" : "";
  return `${sign}${formatted}%`;
}

export function formatSignedPct(value: number | null | undefined, digits?: number): string {
  return formatPct(value, { digits, signed: true });
}

export function formatPoints(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const rounded = Math.round(value);
  return `${rounded > 0 ? "+" : ""}${rounded}`;
}

/** "$38.4 B" */
export function formatUsdCompact(value: number | null | undefined, locale: Locale): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return dictionaries[locale].common.unavailable;
  }
  const abs = Math.abs(value);
  if (abs >= 1e12) return `$${(value / 1e12).toFixed(1)} T`;
  if (abs >= 1e9) return `$${(value / 1e9).toFixed(1)} B`;
  if (abs >= 1e6) return `$${(value / 1e6).toFixed(1)} M`;
  if (abs >= 1e3) return `$${(value / 1e3).toFixed(1)} K`;
  return `$${value.toFixed(0)}`;
}

export function formatFunding(value: number | null | undefined, locale: Locale): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return dictionaries[locale].common.unavailable;
  }
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(3)}%`;
}

export function formatConfidence(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${Math.round(value * 100)}%`;
}

export function timezoneInfo(
  locale: Locale,
  now: number = Date.now(),
): { zone: string; label: string; offset: string } {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const label = zone.split("/").pop()?.replace(/_/g, " ") ?? zone;
  let offset = "";
  try {
    const parts = intl(locale).offset.formatToParts(new Date(now));
    offset = parts.find((part) => part.type === "timeZoneName")?.value ?? "";
  } catch {
    offset = "";
  }
  return { zone, label, offset };
}

export function px(value: string): number {
  return Number.parseFloat(value);
}
