import { notFound, redirect } from "next/navigation";
import { isValidLocale } from "@/i18n/config";

export default async function LegacyCategoryRedirect({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }
  redirect(`/${locale}/categories/${slug}`);
}
