import { unstable_cache } from "next/cache";
import { cache } from "react";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { DEFAULT_WHATSAPP_CHANNEL_URL } from "@/lib/constants/social";
import { createPublicClient } from "@/lib/supabase/public";
import type { SiteSettings } from "@/types/database";

export interface SiteSocialLinks {
  facebookUrl: string | null;
  instagramUrl: string | null;
  whatsappUrl: string | null;
  twitterUrl: string | null;
  youtubeChannelUrl: string | null;
}

export interface PublicSiteSettings {
  brandNameEn: string;
  brandNameTe: string;
  tagline: string;
  logoUrl: string | null;
  contactEmail: string | null;
  officeAddress: string | null;
  whatsappChannelUrl: string | null;
  footerAboutEn: string | null;
  footerAboutTe: string | null;
  social: SiteSocialLinks;
}

function normalizeHttpUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

function normalizeAssetUrl(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  ) {
    return trimmed;
  }
  return null;
}

function buildWhatsAppUrl(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

const DEFAULT_WHATSAPP_URL =
  normalizeHttpUrl(process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL) ??
  DEFAULT_WHATSAPP_CHANNEL_URL;

const DEFAULT_PUBLIC_SETTINGS: PublicSiteSettings = {
  brandNameEn: "TELANGANA COVERAGE",
  brandNameTe: "తెలంగాణ కవరేజ్",
  tagline: "Independent Digital News Across 33 Districts",
  logoUrl: null,
  contactEmail: "desk@telanganacoverage.in",
  officeAddress: "Hyderabad, Telangana, India",
  whatsappChannelUrl: DEFAULT_WHATSAPP_URL,
  footerAboutEn: null,
  footerAboutTe: null,
  social: {
    facebookUrl: null,
    instagramUrl: null,
    whatsappUrl: DEFAULT_WHATSAPP_URL,
    twitterUrl: null,
    youtubeChannelUrl: null,
  },
};

const fetchSiteSettingsCached = unstable_cache(
  async (): Promise<PublicSiteSettings> => {
    try {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from("site_settings")
        .select(
          "brand_name_en, brand_name_te, tagline, logo_url, contact_email, contact_phone, office_address, facebook_url, instagram_url, twitter_url, youtube_channel_url, footer_about_en, footer_about_te"
        )
        .eq("id", 1)
        .maybeSingle();

      if (error || !data) {
        return DEFAULT_PUBLIC_SETTINGS;
      }

      const row = data as Pick<
        SiteSettings,
        | "brand_name_en"
        | "brand_name_te"
        | "tagline"
        | "logo_url"
        | "contact_email"
        | "contact_phone"
        | "office_address"
        | "facebook_url"
        | "instagram_url"
        | "twitter_url"
        | "youtube_channel_url"
        | "footer_about_en"
        | "footer_about_te"
      >;

      const phoneWhatsappUrl = buildWhatsAppUrl(row.contact_phone);
      const whatsappChannelUrl =
        normalizeHttpUrl(process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL) ??
        DEFAULT_WHATSAPP_CHANNEL_URL;
      const whatsappUrl = whatsappChannelUrl || phoneWhatsappUrl;

      return {
        brandNameEn: row.brand_name_en || DEFAULT_PUBLIC_SETTINGS.brandNameEn,
        brandNameTe: row.brand_name_te || DEFAULT_PUBLIC_SETTINGS.brandNameTe,
        tagline: row.tagline || DEFAULT_PUBLIC_SETTINGS.tagline,
        logoUrl: normalizeAssetUrl(row.logo_url),
        contactEmail:
          row.contact_email?.trim() || DEFAULT_PUBLIC_SETTINGS.contactEmail,
        officeAddress:
          row.office_address?.trim() || DEFAULT_PUBLIC_SETTINGS.officeAddress,
        whatsappChannelUrl,
        footerAboutEn: row.footer_about_en ?? null,
        footerAboutTe: row.footer_about_te ?? null,
        social: {
          facebookUrl: normalizeHttpUrl(row.facebook_url),
          instagramUrl: normalizeHttpUrl(row.instagram_url),
          whatsappUrl,
          twitterUrl: normalizeHttpUrl(row.twitter_url),
          youtubeChannelUrl: normalizeHttpUrl(row.youtube_channel_url),
        },
      };
    } catch {
      return DEFAULT_PUBLIC_SETTINGS;
    }
  },
  ["public-site-settings"],
  { revalidate: 60, tags: [CACHE_TAGS.siteSettings] }
);

export const getPublicSiteSettings = cache(
  async (): Promise<PublicSiteSettings> => {
    return fetchSiteSettingsCached();
  }
);
