import Link from "next/link";
import { ArticleEditorForm } from "@/components/reporter/ArticleEditorForm";
import { getActiveCategories, getActiveDistricts } from "@/data/taxonomy";
import { requireActiveReporter } from "@/lib/auth/guards";

export default async function NewReporterArticlePage() {
  const { profile } = await requireActiveReporter();
  const [districts, categories] = await Promise.all([
    getActiveDistricts(),
    getActiveCategories(),
  ]);

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <Link
          href="/reporter/articles"
          className="text-xs font-bold text-[#C8102E] hover:underline"
        >
          ← Back to My Articles
        </Link>
        <div className="mt-2 border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-tight text-[#121212] sm:text-2xl">
            Compose New Bilingual Dispatch
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Write your story in Telugu and English, attach verified field
            photos, and submit to the Owner for editorial review.
          </p>
        </div>
      </div>

      <ArticleEditorForm
        mode="create"
        districts={districts}
        categories={categories}
        defaultDistrictId={profile.assigned_district_id}
      />
    </div>
  );
}
