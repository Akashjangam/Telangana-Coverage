-- Phase 1 Migration 000002: Editorial Tables (Media, Articles, Translations, Reviews)

CREATE TABLE public.media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uploader_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  public_url text NOT NULL,
  mime_type text NOT NULL,
  size_bytes bigint,
  width integer,
  height integer,
  alt_text_en text,
  alt_text_te text,
  caption_en text,
  caption_te text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  district_id uuid REFERENCES public.districts(id) ON DELETE SET NULL,
  featured_media_id uuid REFERENCES public.media(id) ON DELETE SET NULL,
  featured_image_url text,
  status public.article_status NOT NULL DEFAULT 'draft',
  is_breaking boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  is_lead boolean NOT NULL DEFAULT false,
  view_count integer NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  submitted_at timestamptz,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  published_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE public.article_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  locale text NOT NULL CHECK (locale IN ('te', 'en')),
  title text NOT NULL,
  subtitle text,
  summary text,
  content text NOT NULL,
  seo_title text,
  seo_description text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (article_id, locale)
);

CREATE TABLE public.article_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  decision public.review_decision NOT NULL,
  comments text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- Indexes for editorial queries
CREATE INDEX idx_articles_status_published_at ON public.articles (status, published_at DESC);
CREATE INDEX idx_articles_category_id ON public.articles (category_id);
CREATE INDEX idx_articles_district_id ON public.articles (district_id);
CREATE INDEX idx_articles_author_id ON public.articles (author_id);
CREATE INDEX idx_article_translations_article_locale ON public.article_translations (article_id, locale);
CREATE INDEX idx_article_reviews_article_id ON public.article_reviews (article_id, created_at DESC);

-- Triggers
CREATE TRIGGER set_articles_updated_at
  BEFORE UPDATE ON public.articles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER set_article_translations_updated_at
  BEFORE UPDATE ON public.article_translations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
