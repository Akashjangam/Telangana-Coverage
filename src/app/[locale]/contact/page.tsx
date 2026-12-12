import { notFound } from "next/navigation";
import { ContactForm } from "@/components/shared/ContactForm";
import { getActiveDistricts } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";

export const revalidate = 60;

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const isTelugu = locale === "te";
  const districts = await getActiveDistricts();

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="max-w-4xl space-y-6 sm:space-y-8">
        <div className="border-b-2 border-tc-red pb-4">
        <h1 className="text-3xl font-extrabold text-tc-black">
          {isTelugu ? "సంప్రదించండి & ఫీడ్‌బ్యాక్" : "Contact & Reader Feedback"}
        </h1>
        <p className="mt-2 text-sm text-tc-ink-muted">
          {isTelugu
            ? "వార్తా సమాచారం, సలహాలు లేదా ఫిర్యాదుల కోసం క్రింది ఫారమ్ ద్వారా మా ఎడిటోరియల్ బృందాన్ని సంప్రదించండి."
            : "Send news tips, corrections, or feedback directly to the Telangana Coverage editorial desk."}
        </p>
      </div>

      <ContactForm locale={locale} districts={districts} />
      </div>
    </div>
  );
}
