// Design preview data for when no backend is reachable (for example the Vercel preview before the
// Laravel API is online). It is a snapshot of the local seeded API, so the home page shows its full design.
// It is used ONLY when NEXT_PUBLIC_API_URL is not set to a real server: once the live API URL is set,
// a failed call shows the normal empty states and these samples never appear (section 13: no fake content).
import type { HomeData } from "@/lib/types";
import homeFr from "./home.fr.json";
import homeEn from "./home.en.json";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";

export const usesDemoData = !apiUrl || /\/\/(localhost|127\.0\.0\.1)[:/]/.test(apiUrl);

export function demoHome(locale: string): HomeData {
  return (locale === "en" ? homeEn : homeFr) as HomeData;
}
