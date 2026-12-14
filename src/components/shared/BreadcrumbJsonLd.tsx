import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { resolvePublicSiteUrl } from "@/lib/utils/og-image";

interface BreadcrumbItem {
  name: string;
  path: string;
}

interface BreadcrumbJsonLdProps {
  items: BreadcrumbItem[];
}

export function BreadcrumbJsonLd({ items }: BreadcrumbJsonLdProps) {
  const siteUrl = resolvePublicSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: entry.path.startsWith("http")
        ? entry.path
        : `${siteUrl}${entry.path.startsWith("/") ? entry.path : `/${entry.path}`}`,
    })),
  };

  return <JsonLdScript data={jsonLd} />;
}
