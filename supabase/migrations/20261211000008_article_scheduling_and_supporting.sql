-- Phase 5 Migration 000008: Add supporting story flag and scheduled publication timestamp to articles

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS is_supporting boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS scheduled_for timestamptz;

CREATE INDEX IF NOT EXISTS idx_articles_scheduled_for
  ON public.articles (status, scheduled_for)
  WHERE scheduled_for IS NOT NULL;
