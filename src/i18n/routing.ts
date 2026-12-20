import { defineRouting } from "next-intl/routing";

// French first: it is the main language in Niger. Every URL carries its locale: /fr/events, /en/events.
export const routing = defineRouting({
  locales: ["fr", "en"],
  defaultLocale: "fr",
});

export type Locale = (typeof routing.locales)[number];
