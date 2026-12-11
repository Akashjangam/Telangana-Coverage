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
      <div className="border-b border-tc-border pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black">
          Compose New Bilingual Dispatch
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Write your story in Telugu and English, attach verified field photos,
          and submit to the Owner for editorial review.
        </p>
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
