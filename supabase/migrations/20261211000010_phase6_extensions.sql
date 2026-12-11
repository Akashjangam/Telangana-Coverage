-- Phase 6 Migration 000010: Extend videos, breaking_news, feedback, and ad_placement enum

ALTER TYPE public.ad_placement ADD VALUE IF NOT EXISTS 'homepage_sidebar';
ALTER TYPE public.ad_placement ADD VALUE IF NOT EXISTS 'homepage_in_feed';
ALTER TYPE public.ad_placement ADD VALUE IF NOT EXISTS 'article_sidebar';
ALTER TYPE public.ad_placement ADD VALUE IF NOT EXISTS 'article_in_content';
ALTER TYPE public.ad_placement ADD VALUE IF NOT EXISTS 'footer';

ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 0;

ALTER TABLE public.breaking_news
  ADD COLUMN IF NOT EXISTS starts_at timestamptz;

ALTER TABLE public.feedback
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new'
  CHECK (status IN ('new', 'reviewed', 'archived'));
