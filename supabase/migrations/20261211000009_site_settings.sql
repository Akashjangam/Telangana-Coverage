-- Phase 6 Migration 000009: Single-row Site Settings configuration table

CREATE TABLE IF NOT EXISTS public.site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name_en text NOT NULL DEFAULT 'TELANGANA COVERAGE',
  brand_name_te text NOT NULL DEFAULT 'తెలంగాణ కవరేజ్',
  tagline text NOT NULL DEFAULT 'Independent Digital News Across 33 Districts',
  logo_url text,
  contact_email text,
  contact_phone text,
  office_address text,
  youtube_channel_url text,
  facebook_url text,
  twitter_url text,
  instagram_url text,
  default_seo_title_te text,
  default_seo_title_en text,
  default_seo_description_te text,
  default_seo_description_en text,
  footer_about_te text,
  footer_about_en text,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER set_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read site settings"
  ON public.site_settings FOR SELECT
  USING (true);

CREATE POLICY "Owners can manage site settings"
  ON public.site_settings FOR ALL
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

INSERT INTO public.site_settings (
  id,
  brand_name_en,
  brand_name_te,
  tagline,
  contact_email,
  office_address,
  default_seo_title_te,
  default_seo_title_en,
  default_seo_description_te,
  default_seo_description_en,
  footer_about_te,
  footer_about_en
)
VALUES (
  1,
  'TELANGANA COVERAGE',
  'తెలంగాణ కవరేజ్',
  'Independent Digital News Across 33 Districts',
  'desk@telanganacoverage.in',
  'Hyderabad, Telangana, India',
  'తెలంగాణ కవరేజ్ | Telangana Coverage — తాజా వార్తలు, లైవ్ టీవీ',
  'Telangana Coverage | Latest Telangana News & Live TV',
  'తెలంగాణ 33 జిల్లాల తాజా వార్తలు, రాజకీయాలు, హైదరాబాద్, వ్యవసాయం, విద్య మరియు లైవ్ టీవీ.',
  'Breaking news, politics, Hyderabad updates, and coverage across all 33 districts of Telangana.',
  'తెలంగాణలోని 33 జిల్లాల తాజా వార్తలు, రాజకీయ విశ్లేషణలు, లైవ్ టీవీ మరియు ప్రత్యేక కథనాలు.',
  'Trusted bilingual news portal covering all 33 districts of Telangana with breaking updates and live television.'
)
ON CONFLICT (id) DO NOTHING;
