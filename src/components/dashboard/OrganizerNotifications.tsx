"use client";

import { DashboardShell } from "./DashboardShell";
import { Notifications, ORGANIZER_KINDS } from "@/components/account/Notifications";

/** The notifications screen (19) inside the organizer dashboard, with the sales and payout tabs. */
export function OrganizerNotifications() {
  return (
    <DashboardShell role="organizer">
      <Notifications kinds={ORGANIZER_KINDS} organizer />
    </DashboardShell>
  );
}
