import type { Metadata } from "next";

// Signed-in areas (organizer, then account, box office, gate, admin): their own app layout
// (sidebar + top bar from DashboardShell), without the website header and footer. Never indexed.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
