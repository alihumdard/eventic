import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OrganizerProfile } from "@/components/dashboard/profile/OrganizerProfile";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.profile" });
  return { title: t("meta") };
}

/** Screen 32: organizer profile. */
export default async function OrganizerProfilePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OrganizerProfile />;
}
