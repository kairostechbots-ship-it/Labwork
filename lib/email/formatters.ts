import type { EmailLocale } from "./types";

// ============================================================
// FORMATO DE FECHA
// ============================================================

export function formatAppointmentDate(
  date: string,
  locale: EmailLocale = "es"
): string {
  const parsedDate = new Date(`${date}T12:00:00Z`);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat(
    locale === "en" ? "en-US" : "es-MX",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(parsedDate);
}

// ============================================================
// FORMATO DE HORARIO
// ============================================================

export function formatAppointmentTime(
  time: string,
  locale: EmailLocale = "es"
): string {
  const [hours, minutes] = time.split(":").map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return time;
  }

  const date = new Date(
    Date.UTC(2000, 0, 1, hours, minutes)
  );

  return new Intl.DateTimeFormat(
    locale === "en" ? "en-US" : "es-MX",
    {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "UTC",
    }
  ).format(date);
}

// ============================================================
// NORMALIZAR IDIOMA
// ============================================================

export function normalizeEmailLocale(
  locale?: string | null
): EmailLocale {
  return locale === "en" ? "en" : "es";
}