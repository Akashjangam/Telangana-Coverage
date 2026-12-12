import Link from "next/link";
import { OwnerArticleEditorForm } from "@/components/admin/OwnerArticleEditorForm";
import { getActiveCategories, getActiveDistricts } from "@/data/taxonomy";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminCreateNewsPage() {
  await requireOwner();
  const [districts, categories] = await Promise.all([
    getActiveDistricts(),
    getActiveCategories(),
  ]);

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <Link
          href="/admin/news"
          className="text-xs font-bold text-[#C8102E] hover:underline"
        >
          ← Back to News Management
        </Link>
        <div className="mt-2 border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Create Bilingual Article (Owner)
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Author a story directly in Telugu and English and save as Draft,
            Approved, or Publish Live.
          </p>
        </div>
      </div>

      <OwnerArticleEditorForm
        mode="create"
        districts={districts}
        categories={categories}
      />
    </div>
  );
}
