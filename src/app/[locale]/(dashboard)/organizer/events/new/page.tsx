import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EventWizard } from "@/components/dashboard/events/EventWizard";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.wizard" });
  return { title: t("metaNew") };
}

/** Create-event wizard, step 1 (the draft is created when this step is saved). */
export default async function NewEventPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <EventWizard step={1} />;
}
