import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Category, District, MediaItem, Profile } from "@/types/database";

export interface AdminReporterSummary {
  profile: Profile;
  districtName: string | null;
  totalArticles: number;
  publishedArticles: number;
}

export interface AdminDistrictWithCount extends District {
  articleCount: number;
}

export interface AdminCategoryWithCount extends Category {
  articleCount: number;
}

export interface AdminMediaListItem extends MediaItem {
  uploaderName: string;
  uploaderEmail: string;
}

export interface AdminAuditLogRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actorName: string;
  actorRole: string;
}

function pickSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

export async function getAdminReportersData(): Promise<{
  reporters: AdminReporterSummary[];
  districts: District[];
}> {
  try {
    const supabase = isServiceRoleConfigured()
      ? createAdminClient()
      : await createClient();
    const [profilesRes, districtsRes, articlesRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("role", "reporter")
        .order("created_at", { ascending: false }),
      supabase
        .from("districts")
        .select("*")
        .order("display_order", { ascending: true }),
      supabase.from("articles").select("author_id, status"),
    ]);

    if (profilesRes.error || districtsRes.error || articlesRes.error) {
      console.error("[admin/getAdminReportersData] Query error:", {
        profiles: profilesRes.error?.message,
        districts: districtsRes.error?.message,
        articles: articlesRes.error?.message,
      });
    }

    const districts = (districtsRes.data as District[] | null) ?? [];
    const districtMap = new Map(districts.map((d) => [d.id, d.name_en]));

    const countsByAuthor = new Map<
      string,
      { total: number; published: number }
    >();
    for (const row of (articlesRes.data as Array<{
      author_id: string;
      status: string;
    }> | null) ?? []) {
      const current = countsByAuthor.get(row.author_id) ?? {
        total: 0,
        published: 0,
      };
      current.total += 1;
      if (row.status === "published") {
        current.published += 1;
      }
      countsByAuthor.set(row.author_id, current);
    }

    const reporters: AdminReporterSummary[] = (
      (profilesRes.data as Profile[] | null) ?? []
    ).map((profile) => {
      const counts = countsByAuthor.get(profile.id) ?? {
        total: 0,
        published: 0,
      };
      return {
        profile,
        districtName: profile.assigned_district_id
          ? (districtMap.get(profile.assigned_district_id) ?? null)
          : null,
        totalArticles: counts.total,
        publishedArticles: counts.published,
      };
    });

    return { reporters, districts };
  } catch (err) {
    console.error("[admin/getAdminReportersData] Unexpected error:", err);
    return { reporters: [], districts: [] };
  }
}

export async function getAdminCategoriesData(): Promise<
  AdminCategoryWithCount[]
> {
  try {
    const supabase = isServiceRoleConfigured()
      ? createAdminClient()
      : await createClient();
    const [categoriesRes, articlesRes] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .order("display_order", { ascending: true }),
      supabase.from("articles").select("category_id"),
    ]);

    if (categoriesRes.error) {
      console.error("[admin/getAdminCategoriesData] Query error:", categoriesRes.error);
    }

    const countMap = new Map<string, number>();
    for (const row of (articlesRes.data as Array<{
      category_id: string;
    }> | null) ?? []) {
      countMap.set(row.category_id, (countMap.get(row.category_id) ?? 0) + 1);
    }

    return ((categoriesRes.data as Category[] | null) ?? []).map((cat) => ({
      ...cat,
      articleCount: countMap.get(cat.id) ?? 0,
    }));
  } catch {
    return [];
  }
}

export async function getAdminDistrictsData(): Promise<AdminDistrictWithCount[]> {
  try {
    const supabase = isServiceRoleConfigured()
      ? createAdminClient()
      : await createClient();
    const [districtsRes, articlesRes] = await Promise.all([
      supabase
        .from("districts")
        .select("*")
        .order("display_order", { ascending: true }),
      supabase.from("articles").select("district_id"),
    ]);

    if (districtsRes.error) {
      console.error("[admin/getAdminDistrictsData] Query error:", districtsRes.error);
    }

    const countMap = new Map<string, number>();
    for (const row of (articlesRes.data as Array<{
      district_id: string | null;
    }> | null) ?? []) {
      if (row.district_id) {
        countMap.set(row.district_id, (countMap.get(row.district_id) ?? 0) + 1);
      }
    }

    return ((districtsRes.data as District[] | null) ?? []).map((dist) => ({
      ...dist,
      articleCount: countMap.get(dist.id) ?? 0,
    }));
  } catch {
    return [];
  }
}

export async function getAdminMediaLibrary(
  searchQuery?: string
): Promise<AdminMediaListItem[]> {
  try {
    const supabase = isServiceRoleConfigured()
      ? createAdminClient()
      : await createClient();
    let query = supabase
      .from("media")
      .select(
        `
        *,
        uploader:profiles!media_uploader_id_fkey ( full_name, email )
      `
      )
      .order("created_at", { ascending: false })
      .limit(100);

    const sanitized = searchQuery?.replace(/[%_,()]/g, " ").trim();
    if (sanitized) {
      query = query.ilike("file_name", `%${sanitized}%`);
    }

    const { data, error } = await query;
    if (error || !data) {
      if (error) console.error("[admin/getAdminMediaLibrary] Query error:", error);
      return [];
    }

    return (
      data as unknown as Array<
        MediaItem & {
          uploader:
            | { full_name: string; email: string }
            | Array<{ full_name: string; email: string }>
            | null;
        }
      >
    ).map((row) => {
      const uploader = pickSingle(row.uploader);
      return {
        ...row,
        uploaderName: uploader?.full_name ?? "Editorial Desk",
        uploaderEmail: uploader?.email ?? "",
      };
    });
  } catch {
    return [];
  }
}

export async function getAdminAuditLogs(
  limit = 100
): Promise<AdminAuditLogRow[]> {
  try {
    const supabase = isServiceRoleConfigured()
      ? createAdminClient()
      : await createClient();
    const { data, error } = await supabase
      .from("audit_logs")
      .select(
        `
        id,
        action,
        entity_type,
        entity_id,
        metadata,
        created_at,
        actor:profiles!audit_logs_actor_id_fkey ( full_name, role )
      `
      )
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !data) {
      if (error) console.error("[admin/getAdminAuditLogs] Query error:", error);
      return [];
    }

    return (
      data as unknown as Array<{
        id: string;
        action: string;
        entity_type: string;
        entity_id: string | null;
        metadata: Record<string, unknown> | null;
        created_at: string;
        actor:
          | { full_name: string; role: string }
          | Array<{ full_name: string; role: string }>
          | null;
      }>
    ).map((row) => {
      const actor = pickSingle(row.actor);
      return {
        id: row.id,
        action: row.action,
        entity_type: row.entity_type,
        entity_id: row.entity_id,
        metadata: row.metadata ?? {},
        created_at: row.created_at,
        actorName: actor?.full_name ?? "System",
        actorRole: actor?.role ?? "system",
      };
    });
  } catch {
    return [];
  }
}
