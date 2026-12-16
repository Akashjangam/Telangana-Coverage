import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionHeader } from "@/components/home/SectionHeader";
import { ArticleCard } from "@/components/news/ArticleCard";
import { MainNewsCarousel } from "@/components/news/MainNewsCarousel";
import { TrendingWidget } from "@/components/news/TrendingWidget";
import { AdSlot } from "@/components/shared/AdSlot";
import { WhatsAppChannelBanner } from "@/components/shared/WhatsAppChannelBanner";
import {
  getHomepageData,
  getTrendingArticles,
  HOMEPAGE_CATEGORY_SLUGS,
  type HomepageCategorySlug,
} from "@/data/articles";
import {
  getActiveLiveStream,
  getPublishedVideos,
} from "@/data/media-ads";
import { getPublicSiteSettings } from "@/data/site-settings";
import { getActiveDistricts } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import { TELANGANA_DISTRICTS } from "@/lib/constants/telangana";
import { formatIstDateTime } from "@/lib/utils/date";
import { PUBLIC_INDEX_ROBOTS } from "@/lib/seo/metadata";
import {
  buildSocialOpenGraphImage,
  resolvePublicSiteUrl,
} from "@/lib/utils/og-image";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const siteUrl = resolvePublicSiteUrl();
  const siteSettings = await getPublicSiteSettings();
  const title =
    (locale === "te"
      ? siteSettings.defaultSeoTitleTe
      : siteSettings.defaultSeoTitleEn) ||
    siteSettings.defaultSeoTitleTe ||
    siteSettings.defaultSeoTitleEn ||
    "Telangana Coverage | Latest Telangana News & Live TV";
  const description =
    (locale === "te"
      ? siteSettings.defaultSeoDescriptionTe
      : siteSettings.defaultSeoDescriptionEn) ||
    siteSettings.defaultSeoDescriptionTe ||
    siteSettings.defaultSeoDescriptionEn ||
    "Latest Telangana Telugu news across all 33 districts — Politics, Hyderabad, Agriculture, Education, Jobs, and Live TV.";
  const siteName = siteSettings.brandNameEn || "Telangana Coverage";

  if (!isValidLocale(locale)) {
    return {
      metadataBase: new URL(siteUrl),
      title,
    };
  }

  const homepageData = await getHomepageData(locale);
  const featuredLeadUrl =
    homepageData.leadStory?.featuredImageUrl ||
    homepageData.heroSlides[0]?.featuredImageUrl ||
    null;
  const ogImage = buildSocialOpenGraphImage(featuredLeadUrl, title, siteUrl);

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    robots: PUBLIC_INDEX_ROBOTS,
    alternates: {
      canonical: `/${locale}`,
      languages: {
        "te-IN": "/te",
      },
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${locale}`,
      siteName,
      locale: "te_IN",
      type: "website",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: ogImage.url, alt: title }],
    },
  };
}

const CATEGORY_LABELS: Record<
  HomepageCategorySlug,
  { te: string; en: string }
> = {
  telangana: { te: "తెలంగాణ", en: "Telangana" },
  "local-news": { te: "స్థానిక వార్తలు", en: "Local News" },
  politics: { te: "రాజకీయాలు", en: "Politics" },
  crime: { te: "క్రైమ్", en: "Crime" },
  education: { te: "విద్య", en: "Education" },
  jobs: { te: "ఉద్యోగాలు", en: "Jobs" },
  agriculture: { te: "వ్యవసాయం", en: "Agriculture" },
  business: { te: "వ్యాపారం", en: "Business" },
  sports: { te: "క్రీడలు", en: "Sports" },
  entertainment: { te: "వినోదం", en: "Entertainment" },
  technology: { te: "టెక్నాలజీ", en: "Technology" },
};

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const [
    homepageData,
    trendingArticles,
    liveStream,
    videos,
    dbDistricts,
    siteSettings,
  ] = await Promise.all([
    getHomepageData(locale),
    getTrendingArticles(locale, 6),
    getActiveLiveStream(),
    getPublishedVideos(4),
    getActiveDistricts(),
    getPublicSiteSettings(),
  ]);

  const districts =
    dbDistricts.length > 0 ? dbDistricts : TELANGANA_DISTRICTS;
  const liveEmbedUrl = liveStream
    ? getYouTubeEmbedUrl(liveStream.youtube_url || liveStream.youtube_video_id)
    : null;

  const latestGridStories = homepageData.latestStories.slice(0, 9);
  const sidebarLatestStories = homepageData.latestStories.slice(0, 6);
  const telanganaStories = homepageData.categoryStories.telangana;
  const telanganaLead = telanganaStories[0] ?? null;
  const telanganaMore = telanganaStories.slice(1);
  const otherCategorySlugs = HOMEPAGE_CATEGORY_SLUGS.filter(
    (slug) =>
      slug !== "telangana" && homepageData.categoryStories[slug].length > 0
  );

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8">
      <h1 className="sr-only">
        Telangana Coverage — Latest Telangana Telugu News Across 33 Districts
      </h1>
      {/* 1. Visible Top Leaderboard Ad Slot (renders editorial ad frame when unscheduled) */}
      <AdSlot placement="homepage_hero_top" locale={locale} />

      {/* 2. Original Split-Hero Bento & Editorial 2-Column Grid (~68% Main / ~32% Sidebar) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left Main Editorial Column (lg:col-span-8) */}
        <div className="min-w-0 space-y-6 sm:space-y-8 lg:col-span-8">
          {/* MAIN NEWS Interactive Hero Carousel */}
          <MainNewsCarousel
            articles={homepageData.heroSlides}
            locale={locale}
          />

          {/* LATEST 3-Column Story Grid */}
          <section className="space-y-3.5">
            <SectionHeader
              title="LATEST"
              href={`/${locale}/news`}
              viewAllLabel="VIEW ALL"
            />
            {latestGridStories.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {latestGridStories.map((story) => (
                  <ArticleCard
                    key={story.id}
                    article={story}
                    variant="grid"
                  />
                ))}
              </div>
            ) : (
              <div className="rounded border border-dashed border-zinc-300 bg-[#F4F4F5] p-5 text-center text-sm text-zinc-600">
                Latest published news updates will appear here.
              </div>
            )}
          </section>

          {/* 2. Visible Mid-Feed Ad Banner between LATEST and Telangana State News */}
          <AdSlot placement="homepage_in_feed" locale={locale} />

          {/* Telangana State News (Horizontal Featured + List Layout) */}
          <section className="space-y-3">
            <SectionHeader
              title="TELANGANA STATE NEWS"
              href={`/${locale}/categories/telangana`}
              viewAllLabel="VIEW ALL"
            />
            {telanganaLead ? (
              <div className="space-y-3">
                <ArticleCard article={telanganaLead} variant="horizontal" />
                {telanganaMore.length > 0 && (
                  <div className="grid grid-cols-1 gap-x-5 rounded border border-zinc-200 bg-white px-3.5 py-1 sm:grid-cols-2">
                    {telanganaMore.map((story) => (
                      <ArticleCard
                        key={story.id}
                        article={story}
                        variant="compact"
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded border border-dashed border-zinc-300 bg-[#F4F4F5] p-5 text-center text-sm text-zinc-600">
                Statewide Telangana reports will appear here.
              </div>
            )}
          </section>

          {/* YouTube Video Bulletins inside Main Content Column */}
          <section className="space-y-3">
            <SectionHeader
              title="LATEST VIDEO NEWS"
              href={`/${locale}/videos`}
              viewAllLabel="VIEW ALL"
            />

            {videos.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {videos.map((video) => {
                  const embedUrl = getYouTubeEmbedUrl(
                    video.youtube_url || video.youtube_video_id
                  );
                  const title = video.title_te || video.title_en;
                  return (
                    <article
                      key={video.id}
                      className="overflow-hidden rounded border border-zinc-200 bg-white"
                    >
                      <div className="aspect-video w-full bg-[#121212]">
                        {embedUrl ? (
                          <iframe
                            src={embedUrl}
                            title={title}
                            className="h-full w-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        ) : null}
                      </div>
                      <div className="p-3">
                        <h3 lang="te" className="line-clamp-2 text-sm font-bold leading-snug text-[#121212]">
                          {title}
                        </h3>
                        <time
                          dateTime={video.published_at}
                          className="mt-1 block text-[11px] text-zinc-500"
                        >
                          {formatIstDateTime(video.published_at, "en")}
                        </time>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded border border-dashed border-zinc-300 bg-[#F4F4F5] p-5 text-center text-sm text-zinc-600">
                Curated YouTube news videos will appear here once published.
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar (lg:col-span-4): LIVE TV -> WhatsApp Card -> sidebar_top Ad -> TRENDING -> LATEST UPDATES -> 33 Districts */}
        <aside className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-4">
          {/* 1. YouTube Live TV Card */}
          <section
            id="live-tv"
            className="overflow-hidden rounded border border-zinc-800 bg-[#121212] text-white"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C8102E] animate-pulse" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider sm:text-sm">
                  LIVE TV
                </h2>
              </div>
              <Link
                href={`/${locale}/live`}
                className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-emerald-400 hover:bg-zinc-700"
              >
                {liveEmbedUrl ? "LIVE" : "WATCH"}
              </Link>
            </div>

            {liveEmbedUrl && liveStream ? (
              <div>
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={liveEmbedUrl}
                    title={liveStream.title_te || liveStream.title_en}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <p lang="te" className="px-3.5 py-2 text-xs font-medium text-zinc-200">
                  {liveStream.title_te || liveStream.title_en}
                </p>
              </div>
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-zinc-900 px-4 text-center">
                <p className="text-sm font-semibold text-zinc-100">
                  YouTube Live Stream
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  No active live broadcast right now. Watch latest bulletins in
                  Video Gallery.
                </p>
                <Link
                  href={`/${locale}/videos`}
                  className="mt-3 rounded bg-[#C8102E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#9E0B22]"
                >
                  Watch Videos
                </Link>
              </div>
            )}
          </section>

          {/* 2. Sidebar WhatsApp Community Card */}
          <WhatsAppChannelBanner
            locale={locale}
            whatsappUrl={siteSettings.whatsappChannelUrl}
            variant="card"
          />

          {/* 3. Visible Sidebar Ad Slot */}
          <AdSlot placement="sidebar_top" locale={locale} />

          {/* 4. TRENDING Widget */}
          <TrendingWidget
            articles={trendingArticles}
            locale={locale}
            title="TRENDING"
            maxItems={6}
            showRank
          />

          {/* 5. LATEST UPDATES Sidebar List */}
          <TrendingWidget
            articles={sidebarLatestStories}
            locale={locale}
            title="LATEST UPDATES"
            viewAllHref={`/${locale}/news`}
            maxItems={6}
            showRank={false}
          />

          {/* 6. 33-Districts Directory Card */}
          <section
            aria-label="33 Districts News"
            className="rounded border border-zinc-200 bg-white p-3.5"
          >
            <SectionHeader
              title="33 DISTRICTS NEWS"
              href={`/${locale}/districts`}
              viewAllLabel="VIEW ALL"
              className="mb-3"
            />

            <ul className="grid max-h-72 grid-cols-2 gap-1.5 overflow-y-auto pr-1 text-xs">
              {districts.map((district) => (
                <li key={district.slug}>
                  <Link
                    href={`/${locale}/districts/${district.slug}`}
                    lang="te"
                    className="block truncate rounded border border-zinc-200 bg-[#F4F4F5] px-2.5 py-1 font-medium text-[#121212] transition-colors hover:border-[#C8102E] hover:text-[#C8102E]"
                  >
                    {district.name_te}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {/* Category-Grouped Sections */}
      {otherCategorySlugs.length > 0 && (
        <section className="border-t border-zinc-200 pt-6 sm:pt-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {otherCategorySlugs.map((catSlug) => {
              const items = homepageData.categoryStories[catSlug];
              const label = CATEGORY_LABELS[catSlug];
              return (
                <div
                  key={catSlug}
                  className="rounded border border-zinc-200 bg-white p-3.5"
                >
                  <SectionHeader
                    title={label.en.toUpperCase()}
                    href={`/${locale}/categories/${catSlug}`}
                    viewAllLabel="VIEW ALL"
                    className="mb-2"
                  />
                  <div>
                    {items.map((item) => (
                      <ArticleCard
                        key={item.id}
                        article={item}
                        variant="compact"
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
