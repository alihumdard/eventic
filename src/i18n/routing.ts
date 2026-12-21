import { defineRouting } from "next-intl/routing";

// URLs carry no locale (/events, not /fr/events). The language comes from the NEXT_LOCALE cookie,
// which the header language switcher sets. A first visit (no cookie) is in French: see src/middleware.ts.
export const routing = defineRouting({
  locales: ["fr", "en"],
  defaultLocale: "fr",
  localePrefix: "never",
});

export type Locale = (typeof routing.locales)[number];
