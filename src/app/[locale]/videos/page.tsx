import { notFound } from "next/navigation";
import { AdSlot } from "@/components/shared/AdSlot";
import { getPublishedVideos } from "@/data/media-ads";
import { isValidLocale } from "@/i18n/config";
import { formatIstDateTime } from "@/lib/utils/date";
import { getYouTubeEmbedUrl } from "@/lib/utils/youtube";

export const revalidate = 60;

export default async function VideosPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const isTelugu = locale === "te";
  const videos = await getPublishedVideos(24);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="border-b-2 border-tc-red pb-4">
        <h1 className="text-2xl font-extrabold text-tc-black sm:text-3xl">
          {isTelugu ? "వీడియో గ్యాలరీ" : "Video Gallery"}
        </h1>
        <p className="mt-1 text-sm text-tc-ink-muted">
          {isTelugu
            ? "తెలంగాణ కవరేజ్ ప్రత్యేక వీడియో నివేదికలు, ఇంటర్వ్యూలు మరియు జిల్లా వార్తలు."
            : "Special video reports, interviews, and district dispatches from Telangana Coverage."}
        </p>
      </div>

      {videos.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => {
            const embedUrl = getYouTubeEmbedUrl(
              video.youtube_url || video.youtube_video_id
            );
            const title = isTelugu ? video.title_te : video.title_en;
            const description = isTelugu
              ? video.description_te
              : video.description_en;

            return (
              <article
                key={video.id}
                className="flex flex-col overflow-hidden rounded-lg border border-tc-border bg-tc-white shadow-xs"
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
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
                      {isTelugu
                        ? "చెల్లని వీడియో లింక్"
                        : "Invalid video stream"}
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h2 className="line-clamp-2 text-base font-bold text-tc-black">
                      {title}
                    </h2>
                    {description && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-tc-ink-muted">
                        {description}
                      </p>
                    )}
                  </div>
                  <time
                    dateTime={video.published_at}
                    className="mt-3 text-xs text-zinc-500"
                  >
                    {formatIstDateTime(video.published_at, locale)}
                  </time>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-tc-border bg-tc-surface p-10 text-center">
          <p className="text-base font-semibold text-tc-black">
            {isTelugu
              ? "ప్రస్తుతం ప్రచురితమైన వీడియోలు లేవు."
              : "No videos published yet."}
          </p>
          <p className="mt-1 text-sm text-tc-ink-muted">
            {isTelugu
              ? "అడ్మిన్ డెస్క్ నుండి YouTube వీడియోలు జోడించబడినప్పుడు ఇక్కడ కనిపిస్తాయి."
              : "Curated YouTube news bulletins will appear here once added from the admin desk."}
          </p>
        </div>
      )}

      <AdSlot placement="footer_banner" locale={locale} />
    </div>
  );
}
