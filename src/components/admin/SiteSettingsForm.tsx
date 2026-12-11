"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { formatAdminError } from "@/lib/admin/error-utils";
import { updateSiteSettingsAction } from "@/lib/admin/settings-feedback-actions";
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
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBanner(null);
    setUploadingLogo(true);
    try {
      const uploaded = await uploadImageViaApi(file);
      if (!uploaded.ok) {
        setBanner({ type: "error", text: uploaded.error });
        return;
      }
      setLogoUrl(uploaded.url);
    } finally {
      setUploadingLogo(false);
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="border-b border-tc-border pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black">
          Website Settings
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          Configure brand identity, logo, newsroom contact details, social
          links, default bilingual SEO metadata, and footer copy.
        </p>
      </div>

      {banner && (
        <div
          role="status"
          className={cn(
            "rounded-lg border px-4 py-3 text-sm font-medium",
            banner.type === "success"
              ? "border-tc-success/40 bg-tc-success/10 text-tc-success"
              : "border-tc-red/40 bg-tc-red/10 text-tc-red"
          )}
        >
          {banner.text}
        </div>
      )}

      {/* Brand Identity & Logo */}
      <section className="space-y-4 rounded-lg border border-tc-border bg-tc-white p-5">
        <h2 className="border-b border-tc-border pb-2 text-base font-bold text-tc-black">
          Brand Identity &amp; Logo
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Brand Name (English) *
            </label>
            <input
              type="text"
              required
              value={brandNameEn}
              onChange={(e) => setBrandNameEn(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Brand Name (Telugu) *
            </label>
            <input
              type="text"
              required
              lang="te"
              value={brandNameTe}
              onChange={(e) => setBrandNameTe(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Tagline
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-tc-black">
                Logo URL
              </label>
              <label className="cursor-pointer text-xs font-semibold text-tc-red hover:underline">
                {uploadingLogo ? "Uploading..." : "Upload Logo"}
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
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
            {logoUrl && (
              <div className="relative mt-2 h-12 w-40 overflow-hidden rounded border border-tc-border bg-tc-surface">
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
      <section className="space-y-4 rounded-lg border border-tc-border bg-tc-white p-5">
        <h2 className="border-b border-tc-border pb-2 text-base font-bold text-tc-black">
          Newsroom Contact Details
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Contact Email
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Contact Phone
            </label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Office Address
            </label>
            <input
              type="text"
              value={officeAddress}
              onChange={(e) => setOfficeAddress(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Social Media & YouTube */}
      <section className="space-y-4 rounded-lg border border-tc-border bg-tc-white p-5">
        <h2 className="border-b border-tc-border pb-2 text-base font-bold text-tc-black">
          Social Media &amp; YouTube Channel URLs
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              YouTube Channel URL
            </label>
            <input
              type="url"
              value={youtubeChannelUrl}
              onChange={(e) => setYoutubeChannelUrl(e.target.value)}
              placeholder="https://youtube.com/@telanganacoverage"
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Facebook URL
            </label>
            <input
              type="url"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              X / Twitter URL
            </label>
            <input
              type="url"
              value={twitterUrl}
              onChange={(e) => setTwitterUrl(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Instagram URL
            </label>
            <input
              type="url"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Default Bilingual SEO Metadata */}
      <section className="space-y-4 rounded-lg border border-tc-border bg-tc-white p-5">
        <h2 className="border-b border-tc-border pb-2 text-base font-bold text-tc-black">
          Default Bilingual SEO Metadata
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Default SEO Title (Telugu)
            </label>
            <input
              type="text"
              lang="te"
              value={defaultSeoTitleTe}
              onChange={(e) => setDefaultSeoTitleTe(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Default SEO Title (English)
            </label>
            <input
              type="text"
              value={defaultSeoTitleEn}
              onChange={(e) => setDefaultSeoTitleEn(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Default SEO Description (Telugu)
            </label>
            <textarea
              rows={2}
              lang="te"
              value={defaultSeoDescriptionTe}
              onChange={(e) => setDefaultSeoDescriptionTe(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Default SEO Description (English)
            </label>
            <textarea
              rows={2}
              value={defaultSeoDescriptionEn}
              onChange={(e) => setDefaultSeoDescriptionEn(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Footer Text */}
      <section className="space-y-4 rounded-lg border border-tc-border bg-tc-white p-5">
        <h2 className="border-b border-tc-border pb-2 text-base font-bold text-tc-black">
          Footer Editorial Summary
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Footer About Text (Telugu)
            </label>
            <textarea
              rows={3}
              lang="te"
              value={footerAboutTe}
              onChange={(e) => setFooterAboutTe(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-tc-black">
              Footer About Text (English)
            </label>
            <textarea
              rows={3}
              value={footerAboutEn}
              onChange={(e) => setFooterAboutEn(e.target.value)}
              className="mt-1 w-full rounded border border-tc-border px-3 py-2 text-sm focus:border-tc-red focus:outline-none"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-tc-red px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-tc-red-dark disabled:opacity-60"
        >
          {isPending ? "Saving Settings..." : "Save Website Settings"}
        </button>
      </div>
    </form>
  );
}
