import { blogPosts } from "@/lib/blog";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

const FEED_DESCRIPTION =
  "Video captioning guides for creators and teams using AutoCaption.";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function GET() {
  const latestTimestamp = blogPosts
    .map((post) => new Date(post.updatedAt ?? post.publishedAt).getTime())
    .reduce((latest, timestamp) => Math.max(latest, timestamp), 0);

  const items = blogPosts
    .map((post) => {
      const url = `${SITE_URL}/blog/${post.slug}`;
      const feedDate = new Date(post.updatedAt ?? post.publishedAt);
      const categories = post.tags
        .map((tag) => `<category>${escapeXml(tag)}</category>`)
        .join("");

      return `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${feedDate.toUTCString()}</pubDate>
      <description>${escapeXml(post.description)}</description>
      ${categories}
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE_NAME} Blog`)}</title>
    <link>${SITE_URL}/blog</link>
    <description>${escapeXml(FEED_DESCRIPTION)}</description>
    <language>en</language>
    <lastBuildDate>${new Date(latestTimestamp).toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
