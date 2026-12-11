# Telangana Coverage (తెలంగాణ కవరేజ్) — Production Deployment Runbook

## 1. Supabase Database Migrations (Exact Execution Order)

Apply the migrations in `supabase/migrations/` in exact chronological order via the Supabase CLI (`supabase db push`) or the Supabase SQL Editor:

1. `supabase/migrations/20261211000001_enums_and_core_tables.sql` — Enums (`user_role`, `article_status`, `review_decision`, `ad_placement`), `districts`, `categories`, `profiles`, and `on_auth_user_created` trigger.
2. `supabase/migrations/20261211000002_editorial_tables.sql` — `media`, `articles`, `article_translations`, and `article_reviews`.
3. `supabase/migrations/20261211000003_media_ads_system_tables.sql` — `videos`, `live_streams`, `breaking_news`, `advertisements`, `notifications`, `feedback`, and `audit_logs`.
4. `supabase/migrations/20261211000004_rls_policies.sql` — `is_owner()`, `is_active_reporter()`, privilege-escalation trigger, and strict RLS policies across all 14 tables.
5. `supabase/migrations/20261211000005_translation_slugs.sql` — Localized `article_translations.slug` column + unique `(locale, slug)` index.
6. `supabase/migrations/20261211000006_article_media_and_views.sql` — `articles.youtube_video_id`, `media.article_id`, and `increment_article_views(p_article_id)` RPC.
7. `supabase/migrations/20261211000007_reporter_media_update_rls.sql` — Allows active reporters to associate uploaded `media` rows with their articles.
8. `supabase/migrations/20261211000008_article_scheduling_and_supporting.sql` — Adds `articles.is_supporting` and `articles.scheduled_for`.
9. `supabase/migrations/20261211000009_site_settings.sql` — Single-row `public.site_settings` table + RLS + default seed row.
10. `supabase/migrations/20261211000010_phase6_extensions.sql` — Adds `ad_placement` enum values (`homepage_sidebar`, `homepage_in_feed`, `article_sidebar`, `article_in_content`, `footer`), `videos.display_order`, `breaking_news.starts_at`, and `feedback.status`.
11. `supabase/migrations/20261211000011_table_grants.sql` — Explicit `GRANT` statements for `anon` and `authenticated` roles across all 15 `public` tables and sequences.

### Seed Taxonomy & Verify RLS

After running all 11 migrations:
1. Run `supabase/seed.sql` to populate all **33 Telangana districts** and **13 news categories**.
2. Run `supabase/verify_rls.sql` (executes inside `BEGIN; ... ROLLBACK;`) to verify anonymous isolation, reporter anti-escalation/anti-publish guardrails, and owner publishing permissions.

---

## 2. Supabase Storage Buckets Setup

In **Supabase Dashboard → Storage**, create two **public** buckets:

1. **`news-media`** (Public bucket)
   - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`
   - Max file size: `5 MB`
2. **`ad-banners`** (Public bucket)
   - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`
   - Max file size: `5 MB`

Add Storage RLS policies on `storage.objects` in SQL Editor:

```sql
-- Public read access for news-media and ad-banners
CREATE POLICY "Public can read newsroom buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('news-media', 'ad-banners'));

-- Active reporters and owners can upload to their own folder in news-media
CREATE POLICY "Active reporters and owners can upload news media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'news-media'
    AND (public.is_owner() OR public.is_active_reporter())
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owners can manage all objects in both buckets
CREATE POLICY "Owners can manage all media storage objects"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id IN ('news-media', 'ad-banners') AND public.is_owner())
  WITH CHECK (bucket_id IN ('news-media', 'ad-banners') AND public.is_owner());
```

---

## 3. Initial Editorial Owner Account Setup

1. Create the initial Owner user in **Supabase Dashboard → Authentication → Users → Add User** (with **Auto Confirm User** enabled), e.g., `owner@telanganacoverage.in`.
2. Promote that user to `owner` and activate their profile in **SQL Editor**:

```sql
UPDATE public.profiles
SET role = 'owner',
    is_active = true,
    full_name = 'Managing Editor'
WHERE email = 'owner@telanganacoverage.in';
```

3. Sign in at `https://your-domain.com/admin/login`. From `/admin/reporters`, you can provision all district reporters.

---

## 4. Vercel Environment Variables

Configure the following environment variables in **Vercel Project → Settings → Environment Variables** (for Production, Preview, and Development):

| Variable | Visibility | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL (`https://<project-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase `anon` / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only Secret** | Supabase `service_role` key (never prefix with `NEXT_PUBLIC_`) |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical production URL (`https://telanganacoverage.in`) |

Also update **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:** `https://telanganacoverage.in`
- **Redirect URLs:** `https://telanganacoverage.in/auth/callback`

---

## 5. Custom Domain DNS Records (Vercel)

Point your apex domain and `www` subdomain to Vercel:

| Type | Host / Name | Value | TTL |
| :--- | :--- | :--- | :--- |
| `A` | `@` | `76.76.21.21` | Auto / 300 |
| `CNAME` | `www` | `cname.vercel-dns.com` | Auto / 300 |

After DNS propagation, verify SSL issuance in **Vercel → Domains** and confirm `/robots.txt` and `/sitemap.xml` respond with HTTP `200`.
