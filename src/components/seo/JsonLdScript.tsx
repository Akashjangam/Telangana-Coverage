interface JsonLdScriptProps {
  data: Record<string, unknown>;
}

/**
 * Safely serialize JSON-LD structured data into the document without inline HTML injection risk.
 */
export function JsonLdScript({ data }: JsonLdScriptProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
