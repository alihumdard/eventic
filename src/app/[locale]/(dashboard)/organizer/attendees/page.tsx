import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OrganizerAttendees } from "@/components/dashboard/attendees/OrganizerAttendees";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.attendees" });
  return { title: t("meta") };
}

/** Screen 29: attendees. */
export default async function AttendeesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OrganizerAttendees />;
}
