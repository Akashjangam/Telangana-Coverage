import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/shared/AdSlot";
import { ShareButtons } from "@/components/shared/ShareButtons";
import { YouTubeLineIcon } from "@/components/shared/social-icons";
import { getActiveLiveStream, getPublishedVideos } from "@/data/media-ads";
import { isValidLocale } from "@/i18n/config";
import { formatIstDateTime } from "@/lib/utils/date";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

export const revalidate = 60;

const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@TelanganaCoverage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isTelugu = locale === "te";

  return {
    title: isTelugu
      ? "తెలంగాణ కవరేజ్ లైవ్ టీవీ | Telangana Coverage Live TV"
      : "Telangana Coverage Live TV | 24x7 Telugu News Broadcast",
    description: isTelugu
      ? "తెలంగాణ కవరేజ్ 24×7 ప్రత్యక్ష ప్రసారం, బ్రేకింగ్ బులెటిన్లు మరియు ప్రత్యేక కథనాలు."
      : "Watch Telangana Coverage 24x7 live broadcast, breaking news bulletins, and ground reports.",
    alternates: {
      canonical: `/${locale}/live`,
      languages: {
        "te-IN": "/te/live",
        "en-IN": "/en/live",
      },
    },
  };
}

export default async function LiveTvPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const isTelugu = locale === "te";
  const [liveStream, recentVideos] = await Promise.all([
    getActiveLiveStream(),
    getPublishedVideos(4),
  ]);

  const embedUrl = liveStream
    ? getYouTubeEmbedUrl(liveStream.youtube_url || liveStream.youtube_video_id)
    : null;

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");
  const shareUrl = `${siteUrl}/${locale}/live`;
  const shareTitle =
    liveStream && (isTelugu ? liveStream.title_te : liveStream.title_en)
      ? `${isTelugu ? liveStream.title_te : liveStream.title_en} — Telangana Coverage Live TV`
      : isTelugu
        ? "తెలంగాణ కవరేజ్ లైవ్ టీవీ | ప్రత్యక్ష ప్రసారం"
        : "Telangana Coverage Live TV — 24×7 Broadcast";

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-6 px-4 py-5 sm:space-y-8 sm:px-6 sm:py-7 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-tc-red pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-tc-red animate-pulse" />
            <h1 className="text-2xl font-extrabold text-tc-black sm:text-3xl">
              {isTelugu ? "తెలంగాణ కవరేజ్ లైవ్ టీవీ" : "Telangana Coverage Live TV"}
            </h1>
          </div>
          <p className="mt-1 text-sm text-tc-ink-muted">
            {isTelugu
              ? "24×7 ప్రత్యక్ష ప్రసారం, బ్రేకింగ్ బులెటిన్లు మరియు ప్రత్యేక చర్చలు."
              : "24×7 live broadcast, breaking bulletins, and special ground coverage."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] max-w-full items-center gap-2 rounded bg-tc-red px-4 py-2 text-center text-xs font-bold text-tc-white transition-colors hover:bg-tc-red-dark sm:text-sm"
          >
            <YouTubeLineIcon className="h-4 w-4 shrink-0" />
            <span>
              {isTelugu
                ? "YouTube లో చూడండి & సబ్‌స్క్రైబ్ చేయండి (@TelanganaCoverage)"
                : "Watch & Subscribe on YouTube (@TelanganaCoverage)"}
            </span>
          </a>

          <Link
            href={`/${locale}/videos`}
            className="inline-flex min-h-[40px] items-center rounded border border-tc-border bg-tc-surface px-4 py-2 text-xs font-semibold text-tc-black transition-colors hover:border-tc-red hover:text-tc-red sm:text-sm"
          >
            {isTelugu ? "అన్ని వీడియోలు →" : "All Videos →"}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 space-y-4 lg:col-span-8">
          <div className="overflow-hidden rounded-lg border border-tc-border bg-tc-black text-tc-white">
            {embedUrl && liveStream ? (
              <div>
                <div className="aspect-video w-full">
                  <iframe
                    src={embedUrl}
                    title={
                      isTelugu ? liveStream.title_te : liveStream.title_en
                    }
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="p-4">
                  <span className="inline-flex items-center gap-1.5 rounded bg-tc-red px-2.5 py-0.5 text-xs font-bold uppercase">
                    <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                    {isTelugu ? "ప్రత్యక్ష ప్రసారం" : "ON AIR NOW"}
                  </span>
                  <h2 className="mt-2 text-lg font-bold">
                    {isTelugu ? liveStream.title_te : liveStream.title_en}
                  </h2>
                  {liveStream.started_at && (
                    <p className="mt-1 text-xs text-zinc-400">
                      {isTelugu ? "ప్రారంభం:" : "Started:"}{" "}
                      {formatIstDateTime(liveStream.started_at, locale)}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-zinc-900 px-6 text-center">
                <span className="rounded bg-zinc-800 px-3 py-1 text-xs font-bold uppercase tracking-wider text-zinc-300">
                  {isTelugu ? "ఆఫ్‌లైన్" : "STREAM STANDBY"}
                </span>
                <h2 className="mt-3 text-lg font-bold text-white">
                  {isTelugu
                    ? "ప్రస్తుతం ప్రత్యక్ష ప్రసారం అందుబాటులో లేదు"
                    : "No Live Broadcast Active Right Now"}
                </h2>
                <p className="mt-2 max-w-md text-sm text-zinc-400">
                  {isTelugu
                    ? "తదుపరి లైవ్ బులెటిన్ ప్రారంభమైన వెంటనే ఇక్కడ ప్రసారం అవుతుంది. అప్పటివరకు మా తాజా వీడియో నివేదికలు చూడండి."
                    : "The live stream will begin here as soon as our broadcast goes on air. Watch our latest video reports in the meantime."}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-tc-border bg-tc-surface px-4 py-3">
            <ShareButtons
              title={shareTitle}
              url={shareUrl}
              locale={locale}
              variant="bar"
            />
          </div>
        </div>

        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <AdSlot placement="sidebar_top" locale={locale} />

          {recentVideos.length > 0 && (
            <section className="rounded-lg border border-tc-border bg-tc-white p-4">
              <h2 className="border-b-2 border-tc-red pb-2 text-base font-bold text-tc-black">
                {isTelugu ? "తాజా వీడియోలు" : "Recent Bulletins"}
              </h2>
              <ul className="mt-3 space-y-3">
                {recentVideos.map((v) => {
                  const embed = getYouTubeEmbedUrl(
                    v.youtube_url || v.youtube_video_id
                  );
                  return (
                    <li
                      key={v.id}
                      className="border-b border-tc-border pb-3 last:border-b-0 last:pb-0"
                    >
                      <p className="text-sm font-semibold text-tc-black">
                        {isTelugu ? v.title_te : v.title_en}
                      </p>
                      {embed && (
                        <Link
                          href={`/${locale}/videos`}
                          className="mt-1 inline-block text-xs font-semibold text-tc-red hover:underline"
                        >
                          {isTelugu ? "వీడియో గ్యాలరీలో చూడండి →" : "Watch in gallery →"}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
