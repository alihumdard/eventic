import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EventWizard } from "@/components/dashboard/events/EventWizard";
import { WIZARD_STEPS, type WizardStep } from "@/lib/organizer-events";

type Props = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ step?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard.wizard" });
  return { title: t("metaEdit") };
}

/** Create-event wizard on an existing draft or event: /organizer/events/{id}/edit?step=1..5 */
export default async function EditEventPage({ params, searchParams }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId < 1) notFound();
  const n = Number((await searchParams).step ?? 1);
  const step = (WIZARD_STEPS as readonly number[]).includes(n) ? (n as WizardStep) : 1;
  return <EventWizard key={`${eventId}-${step}`} eventId={eventId} step={step} />;
}
