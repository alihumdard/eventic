import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // The Organizers page (screen 06) is not built yet: send its links to Pricing until it is. Temporary (307), so nothing caches it.
  async redirects() {
    return [{ source: "/organizers", destination: "/pricing", permanent: false }];
  },
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "8000" },
      { protocol: "http", hostname: "127.0.0.1", port: "8000" },
      { protocol: "http", hostname: "localhost", port: "8010" },
      { protocol: "http", hostname: "127.0.0.1", port: "8010" },
    ],
  },
};

export default withNextIntl(nextConfig);
