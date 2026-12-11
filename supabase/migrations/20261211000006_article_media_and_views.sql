-- Phase 2 Migration 000006: Article YouTube ID, gallery media association, and view counter RPC

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS youtube_video_id text;

ALTER TABLE public.media
  ADD COLUMN IF NOT EXISTS article_id uuid REFERENCES public.articles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_media_article_id
  ON public.media (article_id);

CREATE OR REPLACE FUNCTION public.increment_article_views(p_article_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.articles
  SET view_count = view_count + 1
  WHERE id = p_article_id
    AND status = 'published';
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_article_views(uuid) TO anon, authenticated;
