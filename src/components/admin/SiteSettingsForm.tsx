"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import { updateSiteSettingsAction } from "@/lib/admin/settings-feedback-actions";
import { DEFAULT_WHATSAPP_CHANNEL_URL } from "@/lib/constants/social";
import { cn } from "@/lib/utils/cn";
import { uploadImageViaApi } from "@/lib/utils/upload-client";
import type { SiteSettings } from "@/types/database";

interface SiteSettingsFormProps {
  initialSettings: SiteSettings;
}

export function SiteSettingsForm({ initialSettings }: SiteSettingsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [brandNameEn, setBrandNameEn] = useState(
    initialSettings.brand_name_en
  );
  const [brandNameTe, setBrandNameTe] = useState(
    initialSettings.brand_name_te
  );
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [logoUrl, setLogoUrl] = useState(initialSettings.logo_url ?? "");

  const [contactEmail, setContactEmail] = useState(
    initialSettings.contact_email ?? ""
  );
  const [contactPhone, setContactPhone] = useState(
    initialSettings.contact_phone ?? ""
  );
  const [officeAddress, setOfficeAddress] = useState(
    initialSettings.office_address ?? ""
  );

  const [youtubeChannelUrl, setYoutubeChannelUrl] = useState(
    initialSettings.youtube_channel_url ?? ""
  );
  const [facebookUrl, setFacebookUrl] = useState(
    initialSettings.facebook_url ?? ""
  );
  const [twitterUrl, setTwitterUrl] = useState(
    initialSettings.twitter_url ?? ""
  );
  const [instagramUrl, setInstagramUrl] = useState(
    initialSettings.instagram_url ?? ""
  );

  const [defaultSeoTitleTe, setDefaultSeoTitleTe] = useState(
    initialSettings.default_seo_title_te ?? ""
  );
  const [defaultSeoTitleEn, setDefaultSeoTitleEn] = useState(
    initialSettings.default_seo_title_en ?? ""
  );
  const [defaultSeoDescriptionTe, setDefaultSeoDescriptionTe] = useState(
    initialSettings.default_seo_description_te ?? ""
  );
  const [defaultSeoDescriptionEn, setDefaultSeoDescriptionEn] = useState(
    initialSettings.default_seo_description_en ?? ""
  );

  const [footerAboutTe, setFooterAboutTe] = useState(
    initialSettings.footer_about_te ?? ""
  );
  const [footerAboutEn, setFooterAboutEn] = useState(
    initialSettings.footer_about_en ?? ""
  );

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoProgress, setLogoProgress] = useState(0);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBanner(null);
    setLogoProgress(0);
    setUploadingLogo(true);
    try {
      const uploaded = await uploadImageViaApi(file, {
        onProgress: (percent) => setLogoProgress(percent),
      });
      if (!uploaded.ok) {
        setBanner({ type: "error", text: uploaded.error });
        return;
      }
      setLogoUrl(uploaded.url);
    } finally {
      setUploadingLogo(false);
      setLogoProgress(0);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBanner(null);

    startTransition(async () => {
      try {
        const result = await updateSiteSettingsAction({
          brandNameEn,
          brandNameTe,
          tagline,
          logoUrl,
          contactEmail,
          contactPhone,
          officeAddress,
          youtubeChannelUrl,
          facebookUrl,
          twitterUrl,
          instagramUrl,
          defaultSeoTitleTe,
          defaultSeoTitleEn,
          defaultSeoDescriptionTe,
          defaultSeoDescriptionEn,
          footerAboutTe,
          footerAboutEn,
        });

        setBanner({
          type: result.status === "error" ? "error" : "success",
          text: result.message,
        });
        if (result.status === "success") {
          router.refresh();
        }
      } catch (err) {
        setBanner({
          type: "error",
          text: formatAdminError(err, "Unable to update website settings."),
        });
      }
    });
  }

  const inputClass =
    "mt-1.5 w-full rounded border border-zinc-200 bg-white px-3 py-2 text-sm text-[#121212] transition-colors focus:border-[#C8102E] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <div className="border-l-4 border-[#C8102E] pl-3">
          <h1 className="text-xl font-extrabold uppercase tracking-wide text-[#121212] sm:text-2xl">
            Website Settings
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Configure brand identity, logo, newsroom contact details, social
            links, default bilingual SEO metadata, and footer copy.
          </p>
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className={cn(
            "rounded border px-4 py-3 text-sm font-medium",
            banner.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-[#C8102E]/40 bg-[#C8102E]/10 text-[#C8102E]"
          )}
        >
          {banner.text}
        </div>
      )}

      {/* Brand Identity & Logo */}
      <section className="space-y-5 rounded border border-zinc-200 bg-white p-5">
        <h2 className="border-b border-zinc-200 pb-3">
          <span className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Brand Identity &amp; Logo
          </span>
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Brand Name (English) *
            </label>
            <input
              type="text"
              required
              value={brandNameEn}
              onChange={(e) => setBrandNameEn(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Brand Name (Telugu) *
            </label>
            <input
              type="text"
              required
              lang="te"
              value={brandNameTe}
              onChange={(e) => setBrandNameTe(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Tagline
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                Logo URL
              </label>
              <label className="cursor-pointer text-xs font-bold text-[#C8102E] hover:underline">
                {uploadingLogo ? `Uploading ${logoProgress}%` : "Upload Logo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingLogo}
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              className={inputClass}
            />
            {logoUrl && (
              <div className="relative mt-2 h-12 w-40 overflow-hidden rounded border border-zinc-200 bg-[#F4F4F5]">
                <Image
                  src={logoUrl}
                  alt="Site logo preview"
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Contact Details */}
      <section className="space-y-5 rounded border border-zinc-200 bg-white p-5">
        <h2 className="border-b border-zinc-200 pb-3">
          <span className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Newsroom Contact Details
          </span>
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Contact Email
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Contact Phone
            </label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Office Address
            </label>
            <input
              type="text"
              value={officeAddress}
              onChange={(e) => setOfficeAddress(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Social Media & YouTube */}
      <section className="space-y-5 rounded border border-zinc-200 bg-white p-5">
        <h2 className="border-b border-zinc-200 pb-3">
          <span className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Social Media &amp; YouTube Channel URLs
          </span>
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              YouTube Channel URL
            </label>
            <input
              type="url"
              value={youtubeChannelUrl}
              onChange={(e) => setYoutubeChannelUrl(e.target.value)}
              placeholder="https://youtube.com/@telanganacoverage"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Facebook URL
            </label>
            <input
              type="url"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              X / Twitter URL
            </label>
            <input
              type="url"
              value={twitterUrl}
              onChange={(e) => setTwitterUrl(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Instagram URL
            </label>
            <input
              type="url"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
                Official WhatsApp Channel URL
              </label>
              <a
                href={
                  process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL ||
                  DEFAULT_WHATSAPP_CHANNEL_URL
                }
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-[#15803D] hover:underline"
              >
                Open Channel ↗
              </a>
            </div>
            <input
              type="url"
              readOnly
              value={
                process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL ||
                DEFAULT_WHATSAPP_CHANNEL_URL
              }
              className={cn(inputClass, "bg-[#F4F4F5] text-zinc-700")}
            />
            <p className="mt-1 text-[11px] text-zinc-500">
              Active public channel fallback (override via{" "}
              <code className="font-mono">NEXT_PUBLIC_WHATSAPP_CHANNEL_URL</code>
              ). Contact phone above is saved directly to{" "}
              <code className="font-mono">site_settings</code>.
            </p>
          </div>
        </div>
      </section>

      {/* Default Bilingual SEO Metadata */}
      <section className="space-y-5 rounded border border-zinc-200 bg-white p-5">
        <h2 className="border-b border-zinc-200 pb-3">
          <span className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Default Bilingual SEO Metadata
          </span>
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Default SEO Title (Telugu)
            </label>
            <input
              type="text"
              lang="te"
              value={defaultSeoTitleTe}
              onChange={(e) => setDefaultSeoTitleTe(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Default SEO Title (English)
            </label>
            <input
              type="text"
              value={defaultSeoTitleEn}
              onChange={(e) => setDefaultSeoTitleEn(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Default SEO Description (Telugu)
            </label>
            <textarea
              rows={2}
              lang="te"
              value={defaultSeoDescriptionTe}
              onChange={(e) => setDefaultSeoDescriptionTe(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Default SEO Description (English)
            </label>
            <textarea
              rows={2}
              value={defaultSeoDescriptionEn}
              onChange={(e) => setDefaultSeoDescriptionEn(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Footer Text */}
      <section className="space-y-5 rounded border border-zinc-200 bg-white p-5">
        <h2 className="border-b border-zinc-200 pb-3">
          <span className="border-l-4 border-[#C8102E] pl-3 text-sm font-bold uppercase tracking-wide text-[#121212]">
            Footer Editorial Summary
          </span>
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Footer About Text (Telugu)
            </label>
            <textarea
              rows={3}
              lang="te"
              value={footerAboutTe}
              onChange={(e) => setFooterAboutTe(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#121212]">
              Footer About Text (English)
            </label>
            <textarea
              rows={3}
              value={footerAboutEn}
              onChange={(e) => setFooterAboutEn(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="rounded bg-[#C8102E] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#9E0B22] disabled:opacity-60"
        >
          {isPending ? "Saving Settings..." : "Save Website Settings"}
        </button>
      </div>
    </form>
  );
}
