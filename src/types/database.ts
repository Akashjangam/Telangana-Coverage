import type { Locale } from "@/i18n/config";

export type UserRole = "owner" | "reporter";

export type ArticleStatus =
  | "draft"
  | "pending_review"
  | "changes_requested"
  | "approved"
  | "published"
  | "rejected"
  | "archived";

export type ReviewDecision = "approved" | "changes_requested" | "rejected";

export type AdPlacement =
  | "header_banner"
  | "homepage_hero_top"
  | "homepage_sidebar"
  | "homepage_in_feed"
  | "article_sidebar"
  | "article_in_content"
  | "footer"
  | "sidebar_top"
  | "sidebar_bottom"
  | "in_article"
  | "footer_banner";

export type FeedbackStatus = "new" | "reviewed" | "archived";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  full_name_te: string | null;
  designation?: string | null;
  role: UserRole;
  avatar_url: string | null;
  bio: string | null;
  phone: string | null;
  assigned_district_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FeedbackItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  district_id: string | null;
  status: FeedbackStatus;
  is_resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  brand_name_en: string;
  brand_name_te: string;
  tagline: string;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  office_address: string | null;
  youtube_channel_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  instagram_url: string | null;
  default_seo_title_te: string | null;
  default_seo_title_en: string | null;
  default_seo_description_te: string | null;
  default_seo_description_en: string | null;
  footer_about_te: string | null;
  footer_about_en: string | null;
  updated_at: string;
}

export interface District {
  id: string;
  name_en: string;
  name_te: string;
  slug: string;
  region: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  name_en: string;
  name_te: string;
  slug: string;
  description_en: string | null;
  description_te: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface MediaItem {
  id: string;
  article_id: string | null;
  uploader_id: string | null;
  file_name: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  size_bytes: number | null;
  width: number | null;
  height: number | null;
  alt_text_en: string | null;
  alt_text_te: string | null;
  caption_en: string | null;
  caption_te: string | null;
  created_at: string;
}

export interface Article {
  id: string;
  slug: string;
  author_id: string;
  category_id: string;
  district_id: string | null;
  featured_media_id: string | null;
  featured_image_url: string | null;
  youtube_video_id: string | null;
  status: ArticleStatus;
  is_breaking: boolean;
  is_featured: boolean;
  is_lead: boolean;
  is_supporting: boolean;
  view_count: number;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  published_by: string | null;
  published_at: string | null;
  scheduled_for: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedbackItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  district_id: string | null;
  status: FeedbackStatus;
  is_resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  brand_name_en: string;
  brand_name_te: string;
  tagline: string;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  office_address: string | null;
  youtube_channel_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  instagram_url: string | null;
  default_seo_title_te: string | null;
  default_seo_title_en: string | null;
  default_seo_description_te: string | null;
  default_seo_description_en: string | null;
  footer_about_te: string | null;
  footer_about_en: string | null;
  updated_at: string;
}

export interface ArticleTranslation {
  id: string;
  article_id: string;
  locale: Locale;
  slug: string | null;
  title: string;
  subtitle: string | null;
  summary: string | null;
  content: string;
  seo_title: string | null;
  seo_description: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedbackItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  district_id: string | null;
  status: FeedbackStatus;
  is_resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  brand_name_en: string;
  brand_name_te: string;
  tagline: string;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  office_address: string | null;
  youtube_channel_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  instagram_url: string | null;
  default_seo_title_te: string | null;
  default_seo_title_en: string | null;
  default_seo_description_te: string | null;
  default_seo_description_en: string | null;
  footer_about_te: string | null;
  footer_about_en: string | null;
  updated_at: string;
}

export interface Video {
  id: string;
  title_en: string;
  title_te: string;
  description_en: string | null;
  description_te: string | null;
  youtube_url: string;
  youtube_video_id: string;
  thumbnail_url: string | null;
  category_id: string | null;
  district_id: string | null;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  published_at: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedbackItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  district_id: string | null;
  status: FeedbackStatus;
  is_resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  brand_name_en: string;
  brand_name_te: string;
  tagline: string;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  office_address: string | null;
  youtube_channel_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  instagram_url: string | null;
  default_seo_title_te: string | null;
  default_seo_title_en: string | null;
  default_seo_description_te: string | null;
  default_seo_description_en: string | null;
  footer_about_te: string | null;
  footer_about_en: string | null;
  updated_at: string;
}

export interface LiveStream {
  id: string;
  title_en: string;
  title_te: string;
  youtube_url: string;
  youtube_video_id: string;
  is_live: boolean;
  started_at: string | null;
  ended_at: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedbackItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  district_id: string | null;
  status: FeedbackStatus;
  is_resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  brand_name_en: string;
  brand_name_te: string;
  tagline: string;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  office_address: string | null;
  youtube_channel_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  instagram_url: string | null;
  default_seo_title_te: string | null;
  default_seo_title_en: string | null;
  default_seo_description_te: string | null;
  default_seo_description_en: string | null;
  footer_about_te: string | null;
  footer_about_en: string | null;
  updated_at: string;
}

export interface BreakingNewsItem {
  id: string;
  text_en: string;
  text_te: string;
  article_id: string | null;
  link_url: string | null;
  priority: number;
  is_active: boolean;
  starts_at: string | null;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedbackItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  district_id: string | null;
  status: FeedbackStatus;
  is_resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  brand_name_en: string;
  brand_name_te: string;
  tagline: string;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  office_address: string | null;
  youtube_channel_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  instagram_url: string | null;
  default_seo_title_te: string | null;
  default_seo_title_en: string | null;
  default_seo_description_te: string | null;
  default_seo_description_en: string | null;
  footer_about_te: string | null;
  footer_about_en: string | null;
  updated_at: string;
}

export interface Advertisement {
  id: string;
  title: string;
  sponsor_name: string;
  placement: AdPlacement;
  image_url: string;
  target_url: string;
  alt_text: string | null;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  impression_count: number;
  click_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedbackItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  district_id: string | null;
  status: FeedbackStatus;
  is_resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  brand_name_en: string;
  brand_name_te: string;
  tagline: string;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  office_address: string | null;
  youtube_channel_url: string | null;
  facebook_url: string | null;
  twitter_url: string | null;
  instagram_url: string | null;
  default_seo_title_te: string | null;
  default_seo_title_en: string | null;
  default_seo_description_te: string | null;
  default_seo_description_en: string | null;
  footer_about_te: string | null;
  footer_about_en: string | null;
  updated_at: string;
}
