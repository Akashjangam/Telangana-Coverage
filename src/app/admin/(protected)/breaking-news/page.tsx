import { BreakingNewsManager } from "@/components/admin/BreakingNewsManager";
import { getAdminBreakingNewsData } from "@/lib/admin/media-ads-queries";
import { requireOwner } from "@/lib/auth/guards";

export default async function AdminBreakingNewsPage() {
  await requireOwner();
  const { items, publishedArticles } = await getAdminBreakingNewsData();

  return (
    <BreakingNewsManager
      items={items}
      publishedArticles={publishedArticles}
    />
  );
}
