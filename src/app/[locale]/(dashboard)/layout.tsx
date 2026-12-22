import type { Metadata } from "next";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";

// Signed-in areas (organizer, then account, box office, gate, admin): same header and footer
// as the website, the sidebar comes from DashboardShell. Never indexed.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-ink-50/60">{children}</main>
      <Footer />
    </div>
  );
}
