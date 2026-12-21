// All amounts are integers in FCFA (XOF), as stored by the API.

export function formatFcfa(amount: number | null | undefined, locale: string = "fr"): string {
  if (amount === null || amount === undefined) return "—";
  const n = new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 0 }).format(amount);
  return `${n} FCFA`;
}

export function formatEventDate(iso: string, locale: string = "fr", withTime = true): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Niamey",
  }).format(new Date(iso));
}

function intlLocale(locale: string) {
  return locale === "en" ? "en-GB" : "fr-FR";
}

/** Parts for a date badge: { day: "24", month: "janv." }, in Niamey time. */
export function eventDateBadge(iso: string, locale: string = "fr"): { day: string; month: string } {
  const d = new Date(iso);
  const opts = { timeZone: "Africa/Niamey" } as const;
  return {
    day: new Intl.DateTimeFormat(intlLocale(locale), { ...opts, day: "2-digit" }).format(d),
    month: new Intl.DateTimeFormat(intlLocale(locale), { ...opts, month: "short" }).format(d).replace(".", ""),
  };
}

export function formatEventTime(iso: string, locale: string = "fr"): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Niamey",
  }).format(new Date(iso));
}
