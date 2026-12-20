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
