import { ldJson } from "@/lib/seo";

/** Structured data (schema.org JSON-LD) — dirender di server, terbaca Google tanpa JavaScript. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(data) }} />;
}
