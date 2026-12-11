import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { AdSlot } from "@/components/shared/AdSlot";
import {
  getHomepageData,
  HOMEPAGE_CATEGORY_SLUGS,
  type HomepageCategorySlug,
} from "@/data/articles";
import {
  getActiveBreakingNews,
  getActiveLiveStream,
  getPublishedVideos,
} from "@/data/media-ads";
import { getActiveDistricts } from "@/data/taxonomy";
import { isValidLocale } from "@/i18n/config";
import { TELANGANA_DISTRICTS } from "@/lib/constants/telangana";
import { formatIstDateTime } from "@/lib/utils/date";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

const CATEGORY_LABELS: Record<
  HomepageCategorySlug,
  { te: string; en: string }
> = {
  telangana: { te: "తెలంగాణ", en: "Telangana" },
  politics: { te: "రాజకీయాలు", en: "Politics" },
  crime: { te: "నేరం", en: "Crime" },
  education: { te: "విద్య", en: "Education" },
  "government-jobs": { te: "ప్రభుత్వ ఉద్యోగాలు", en: "Government Jobs" },
  agriculture: { te: "వ్యవసాయం", en: "Agriculture" },
  business: { te: "వ్యాపారం", en: "Business" },
  sports: { te: "క్రీడలు", en: "Sports" },
  entertainment: { te: "వినోదం & సినిమా", en: "Entertainment" },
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

  const isTelugu = locale === "te";

  const [homepageData, breakingItems, liveStream, videos, dbDistricts] =
    await Promise.all([
      getHomepageData(locale),
      getActiveBreakingNews(5),
      getActiveLiveStream(),
      getPublishedVideos(4),
      getActiveDistricts(),
    ]);

  const districts =
    dbDistricts.length > 0 ? dbDistricts : TELANGANA_DISTRICTS;
  const liveEmbedUrl = liveStream
    ? getYouTubeEmbedUrl(liveStream.youtube_url || liveStream.youtube_video_id)
    : null;

  const telanganaStories = homepageData.categoryStories.telangana;
  const otherCategorySlugs = HOMEPAGE_CATEGORY_SLUGS.filter(
    (slug) =>
      slug !== "telangana" && homepageData.categoryStories[slug].length > 0
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-10">
      {/* Live Breaking News Ticker */}
      <section
        aria-label={isTelugu ? "బ్రేకింగ్ న్యూస్" : "Breaking news"}
        className="flex items-stretch overflow-hidden rounded border border-tc-border bg-tc-surface"
      >
        <div className="flex shrink-0 items-center gap-2 bg-tc-red px-4 py-2 text-xs font-bold uppercase tracking-wider text-tc-white">
          <span className="h-2 w-2 rounded-full bg-tc-white animate-pulse" />
          <span>{isTelugu ? "బ్రేకింగ్ న్యూస్" : "BREAKING"}</span>
        </div>

        <div className="flex flex-1 items-center gap-6 overflow-x-auto px-4 py-2 text-sm font-medium text-tc-black">
          {breakingItems.length > 0 ? (
            breakingItems.map((item) => {
              const text = isTelugu ? item.text_te : item.text_en;
              return item.link_url ? (
                <Link
                  key={item.id}
                  href={item.link_url}
                  className="shrink-0 hover:text-tc-red hover:underline"
                >
                  {text}
                </Link>
              ) : (
                <span key={item.id} className="shrink-0">
                  {text}
                </span>
              );
            })
          ) : (
            <span>
              {isTelugu
                ? "తెలంగాణ కవరేజ్ పోర్టల్ ప్రారంభమైంది — 33 జిల్లాల తాజా వార్తలు ఇక్కడ ప్రత్యక్షమవుతాయి."
                : "Telangana Coverage newsroom is online — live breaking updates from all 33 districts will appear here."}
            </span>
          )}
        </div>
      </section>

      {/* Main Editorial Grid: Lead & Supporting Stories + Live TV & Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {homepageData.leadStory ? (
            <ArticleCard article={homepageData.leadStory} variant="featured" />
          ) : (
            <article className="overflow-hidden rounded-lg border border-tc-border bg-tc-white shadow-xs">
              <div className="relative flex aspect-video w-full items-center justify-center border-b border-tc-border bg-tc-surface">
                <div className="px-6 text-center">
                  <span className="inline-block rounded bg-tc-red px-2.5 py-0.5 text-xs font-bold uppercase text-tc-white">
                    {isTelugu ? "ప్రధాన వార్త" : "LEAD STORY"}
                  </span>
                  <p className="mt-3 text-sm text-tc-ink-muted">
                    {isTelugu
                      ? "ప్రధాన కథనం చిత్రం / మీడియా ఫ్రేమ్ (16:9)"
                      : "Lead Story Media Frame (16:9)"}
                  </p>
                </div>
              </div>
              <div className="p-5">
                <h1 className="text-2xl font-bold tracking-tight text-tc-black sm:text-3xl">
                  {isTelugu
                    ? "తెలంగాణ అంతటా సమగ్ర జిల్లా వార్తల కోసం ప్రత్యేక డిజిటల్ వేదిక"
                    : "Comprehensive District-Level Journalism Across Telangana"}
                </h1>
                <p className="mt-3 text-sm text-tc-ink-muted sm:text-base">
                  {isTelugu
                    ? "ఎడిటోరియల్ డెస్క్ నుండి కథనాలు ప్రచురించబడిన వెంటనే ఇక్కడ ప్రధాన వార్తలు, ఫోటోలు మరియు విశ్లేషణలు అందుబాటులో ఉంటాయి."
                    : "Featured lead reporting, verified ground dispatches, and bilingual editorial coverage will populate automatically once stories are published."}
                </p>
              </div>
            </article>
          )}

          {/* Supporting Stories */}
          {homepageData.supportingStories.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {homepageData.supportingStories.map((story) => (
                <ArticleCard
                  key={story.id}
                  article={story}
                  variant="horizontal"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[1, 2].map((slot) => (
                <article
                  key={slot}
                  className="flex flex-col overflow-hidden rounded-lg border border-tc-border bg-tc-white"
                >
                  <div className="flex aspect-video items-center justify-center border-b border-tc-border bg-tc-surface text-xs font-medium text-tc-ink-muted">
                    {isTelugu
                      ? `అనుబంధ వార్త స్లాట్ #${slot}`
                      : `Supporting Story Slot #${slot}`}
                  </div>
                  <div className="p-4">
                    <span className="text-xs font-semibold text-tc-red">
                      {slot === 1
                        ? isTelugu
                          ? "రాజకీయాలు"
                          : "Politics"
                        : isTelugu
                          ? "వ్యవసాయం"
                          : "Agriculture"}
                    </span>
                    <h2 className="mt-1 text-base font-bold text-tc-black">
                      {slot === 1
                        ? isTelugu
                          ? "రాష్ట్ర రాజకీయ పరిణామాలు & అసెంబ్లీ అప్‌డేట్స్"
                          : "State Policy & Legislative Assembly Updates"
                        : isTelugu
                          ? "రైతులు, సాగునీరు మరియు పంటల మార్కెట్ వివరాలు"
                          : "Irrigation Projects, Crop Markets & Rural Coverage"}
                    </h2>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Latest News Feed */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b-2 border-tc-red pb-2">
              <h2 className="text-lg font-bold text-tc-black">
                {isTelugu ? "తాజా వార్తలు" : "Latest News"}
              </h2>
              <Link
                href={`/${locale}/news`}
                className="text-xs font-semibold text-tc-red hover:underline"
              >
                {isTelugu ? "అన్నీ చూడండి →" : "All Latest News →"}
              </Link>
            </div>
            {homepageData.latestStories.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {homepageData.latestStories.map((story) => (
                  <ArticleCard
                    key={story.id}
                    article={story}
                    variant="horizontal"
                  />
                ))}
              </div>
            ) : (
              <div className="rounded border border-dashed border-tc-border bg-tc-surface p-6 text-center text-sm text-tc-ink-muted">
                {isTelugu
                  ? "తాజా వార్తలు ప్రచురించబడిన వెంటనే ఇక్కడ కనిపిస్తాయి."
                  : "Latest published news updates will appear here."}
              </div>
            )}
          </section>

          {/* Telangana State News Block */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b-2 border-tc-red pb-2">
              <h2 className="text-lg font-bold text-tc-black">
                {isTelugu ? "తెలంగాణ రాష్ట్ర వార్తలు" : "Telangana State News"}
              </h2>
              <Link
                href={`/${locale}/categories/telangana`}
                className="text-xs font-semibold text-tc-red hover:underline"
              >
                {isTelugu ? "మరిన్ని →" : "More →"}
              </Link>
            </div>
            {telanganaStories.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {telanganaStories.map((story) => (
                  <ArticleCard
                    key={story.id}
                    article={story}
                    variant="compact"
                  />
                ))}
              </div>
            ) : (
              <div className="rounded border border-dashed border-tc-border bg-tc-surface p-6 text-center text-sm text-tc-ink-muted">
                {isTelugu
                  ? "తెలంగాణ రాష్ట్ర విభాగంలోని కథనాలు ఇక్కడ ప్రదర్శించబడతాయి."
                  : "Statewide Telangana reports will appear here."}
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar: Live TV Widget + Ads + 33-Districts Navigator */}
        <aside className="space-y-6 lg:col-span-4">
          <section
            id="live-tv"
            className="overflow-hidden rounded-lg border border-tc-border bg-tc-black text-tc-white"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-tc-red animate-pulse" />
                <h2 className="text-sm font-bold uppercase tracking-wide">
                  {isTelugu ? "తెలంగాణ కవరేజ్ లైవ్ టీవీ" : "YouTube Live TV"}
                </h2>
              </div>
              <Link
                href={`/${locale}/live`}
                className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-tc-success hover:bg-zinc-700"
              >
                {liveEmbedUrl
                  ? isTelugu
                    ? "లైవ్"
                    : "LIVE"
                  : isTelugu
                    ? "చూడండి"
                    : "WATCH"}
              </Link>
            </div>

            {liveEmbedUrl && liveStream ? (
              <div>
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={liveEmbedUrl}
                    title={
                      isTelugu ? liveStream.title_te : liveStream.title_en
                    }
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <p className="px-4 py-2.5 text-xs font-medium text-zinc-200">
                  {isTelugu ? liveStream.title_te : liveStream.title_en}
                </p>
              </div>
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-zinc-900 px-4 text-center">
                <p className="text-sm font-semibold text-zinc-200">
                  {isTelugu
                    ? "YouTube లైవ్ స్ట్రీమ్ ప్లేయర్"
                    : "YouTube Live Stream Container"}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  {isTelugu
                    ? "ప్రస్తుతం లైవ్ ప్రసారం ఆఫ్‌లో ఉంది. తాజా వీడియోల కోసం వీడియో గ్యాలరీ చూడండి."
                    : "No active live broadcast right now. Visit Live TV or Video Gallery for latest updates."}
                </p>
                <Link
                  href={`/${locale}/videos`}
                  className="mt-3 rounded bg-tc-red px-3 py-1.5 text-xs font-semibold text-tc-white hover:bg-tc-red-dark"
                >
                  {isTelugu ? "వీడియోలు చూడండి" : "Watch Videos"}
                </Link>
              </div>
            )}
          </section>

          <AdSlot placement="sidebar_top" locale={locale} />

          {/* Interactive 33-Districts Grid */}
          <section
            aria-label={
              isTelugu ? "33 జిల్లాల వార్తలు" : "33 Telangana Districts"
            }
            className="rounded-lg border border-tc-border bg-tc-white p-4"
          >
            <div className="flex items-center justify-between border-b border-tc-border pb-3">
              <Link
                href={`/${locale}/districts`}
                className="text-base font-bold text-tc-black hover:text-tc-red"
              >
                {isTelugu ? "33 జిల్లాల వార్తలు" : "33 Telangana Districts"}
              </Link>
              <Link
                href={`/${locale}/districts`}
                className="rounded-full bg-tc-surface px-2.5 py-0.5 text-xs font-semibold text-tc-red hover:bg-tc-red hover:text-tc-white"
              >
                {districts.length}
              </Link>
            </div>

            <ul className="mt-3 grid max-h-80 grid-cols-2 gap-1.5 overflow-y-auto pr-1 text-xs">
              {districts.map((district) => (
                <li key={district.slug}>
                  <Link
                    href={`/${locale}/districts/${district.slug}`}
                    className="block rounded border border-tc-border bg-tc-surface px-2.5 py-1.5 font-medium text-tc-ink-muted transition-colors hover:border-tc-red hover:text-tc-red"
                  >
                    {isTelugu ? district.name_te : district.name_en}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <AdSlot placement="sidebar_bottom" locale={locale} />
        </aside>
      </div>

      {/* Category-Grouped Sections */}
      {otherCategorySlugs.length > 0 && (
        <section className="space-y-6 border-t border-tc-border pt-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {otherCategorySlugs.map((catSlug) => {
              const items = homepageData.categoryStories[catSlug];
              const label = CATEGORY_LABELS[catSlug];
              return (
                <div
                  key={catSlug}
                  className="rounded-lg border border-tc-border bg-tc-white p-4"
                >
                  <div className="mb-3 flex items-center justify-between border-b-2 border-tc-red pb-2">
                    <h2 className="text-base font-bold text-tc-black">
                      {isTelugu ? label.te : label.en}
                    </h2>
                    <Link
                      href={`/${locale}/categories/${catSlug}`}
                      className="text-xs font-semibold text-tc-red hover:underline"
                    >
                      {isTelugu ? "మరిన్ని →" : "More →"}
                    </Link>
                  </div>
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

      {/* YouTube Video Section */}
      <section className="space-y-4 border-t border-tc-border pt-6">
        <div className="flex items-center justify-between border-b-2 border-tc-red pb-2">
          <h2 className="text-lg font-bold text-tc-black">
            {isTelugu ? "తాజా వీడియో వార్తలు" : "YouTube Video Bulletins"}
          </h2>
          <Link
            href={`/${locale}/videos`}
            className="text-xs font-semibold text-tc-red hover:underline"
          >
            {isTelugu ? "అన్ని వీడియోలు →" : "All Videos →"}
          </Link>
        </div>

        {videos.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {videos.map((video) => {
              const embedUrl = getYouTubeEmbedUrl(
                video.youtube_url || video.youtube_video_id
              );
              const title = isTelugu ? video.title_te : video.title_en;
              return (
                <article
                  key={video.id}
                  className="overflow-hidden rounded-lg border border-tc-border bg-tc-white"
                >
                  <div className="aspect-video w-full bg-tc-black">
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
                    <h3 className="line-clamp-2 text-sm font-bold text-tc-black">
                      {title}
                    </h3>
                    <time
                      dateTime={video.published_at}
                      className="mt-1 block text-[11px] text-zinc-500"
                    >
                      {formatIstDateTime(video.published_at, locale)}
                    </time>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-tc-border bg-tc-surface p-6 text-center text-sm text-tc-ink-muted">
            {isTelugu
              ? "వీడియో గ్యాలరీలో కొత్త YouTube వార్తలు జోడించబడినప్పుడు ఇక్కడ కనిపిస్తాయి."
              : "Curated YouTube news videos will appear here once published."}
          </div>
        )}
      </section>

      <AdSlot placement="footer_banner" locale={locale} />
    </div>
  );
}
