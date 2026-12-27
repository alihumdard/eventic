import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Profile } from "@/components/account/Profile";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account.profile" });
  return { title: t("meta") };
}

/** Screen 17: the signed-in user's profile. */
export default async function ProfilePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Profile />;
}
