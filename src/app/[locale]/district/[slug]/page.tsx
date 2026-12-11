import { redirect } from "next/navigation";

export default async function LegacyDistrictRedirect({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  redirect(`/${locale}/districts/${slug}`);
}
