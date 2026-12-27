import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";

// Signed-in buyer area (screens 16, 17, 19): never indexed.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
