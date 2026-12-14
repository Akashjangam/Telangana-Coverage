import type { PublishedArticle } from "@/data/articles";
import type { Locale } from "@/i18n/config";

interface BuildCollectionSchemaInput {
  siteUrl: string;
  locale: Locale;
  pageUrl: string;
  name: string;
  description: string;
  articles: PublishedArticle[];
  spatialCoverageName?: string;
}

/**
 * Build a schema.org CollectionPage JSON-LD object with an ItemList of top stories.
 */
export function buildCollectionPageJsonLd({
  siteUrl,
  locale,
  pageUrl,
  name,
  description,
  articles,
  spatialCoverageName,
}: BuildCollectionSchemaInput): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#collection`,
    url: pageUrl,
    name,
    description,
    inLanguage: "te",
    isPartOf: {
      "@id": `${siteUrl}/${locale}#website`,
    },
    ...(spatialCoverageName
      ? {
          spatialCoverage: {
            "@type": "Place",
            name: spatialCoverageName,
          },
        }
      : {}),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: articles.length,
      itemListElement: articles.slice(0, 10).map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${siteUrl}/${locale}/news/${item.slug}`,
        name: item.title,
      })),
    },
  };
}
