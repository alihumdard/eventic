import type { MetadataRoute } from "next";

// PWA install (section 14, week 5). Served at /manifest.webmanifest, outside the locale routes.
// Shortcuts lead staff straight to their tool; the role guard redirects anyone else.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "EvenTIC: billetterie et sécurité événementielle",
    short_name: "EvenTIC",
    description: "Billets d'événements au Niger: achat en ligne, caisse et contrôle d'accès. Event tickets in Niger.",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["entertainment", "events", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Scanner / Scan tickets", short_name: "Scanner", url: "/scan", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Caisse / Box office", short_name: "Caisse", url: "/pos", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mes billets / My tickets", short_name: "Billets", url: "/account/bookings", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
