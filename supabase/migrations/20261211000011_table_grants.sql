-- Migration 000011: Explicit schema, table, and sequence GRANTs for anon and authenticated roles
-- Ensures Postgres role privileges match RLS policies across all 15 public tables.

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Public read-only tables for anon
GRANT SELECT ON TABLE
  public.districts,
  public.categories,
  public.media,
  public.articles,
  public.article_translations,
  public.videos,
  public.live_streams,
  public.breaking_news,
  public.advertisements,
  public.site_settings
TO anon;

-- Public feedback submission for anon
GRANT INSERT ON TABLE public.feedback TO anon;

-- Authenticated role table grants (strictly enforced by RLS policies)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.districts,
  public.categories,
  public.profiles,
  public.media,
  public.articles,
  public.article_translations,
  public.article_reviews,
  public.videos,
  public.live_streams,
  public.breaking_news,
  public.advertisements,
  public.notifications,
  public.feedback,
  public.audit_logs,
  public.site_settings
TO authenticated;

-- Sequence grants for serial/identity columns
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
