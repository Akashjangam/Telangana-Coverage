-- Phase 2 Migration 000005: Localized per-translation slugs for bilingual article routing

ALTER TABLE public.article_translations
  ADD COLUMN IF NOT EXISTS slug text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_article_translations_locale_slug
  ON public.article_translations (locale, slug)
  WHERE slug IS NOT NULL;
