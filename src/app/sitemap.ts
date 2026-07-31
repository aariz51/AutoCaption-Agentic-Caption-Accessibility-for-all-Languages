import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { blogPosts } from "@/lib/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  const discoveryPageLastModified = new Date("2026-07-27");
  const romanUrduPageLastModified = new Date("2026-07-31");
  const latestBlogLastModified = new Date(
    Math.max(
      ...blogPosts.map((post) =>
        new Date(post.updatedAt ?? post.publishedAt).getTime()
      )
    )
  );

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: discoveryPageLastModified,
      changeFrequency: "weekly",
      priority: 1.0,
      alternates: {
        languages: {
          "en-US": `${SITE_URL}/`,
          "en-GB": `${SITE_URL}/`,
          "en-CA": `${SITE_URL}/`,
          "en-AU": `${SITE_URL}/`,
        },
      },
    },
    {
      url: `${SITE_URL}/caption`,
      lastModified: discoveryPageLastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/roman-urdu-caption-generator`,
      lastModified: romanUrduPageLastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/pricing`,
      lastModified: discoveryPageLastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/blog`,
      lastModified: latestBlogLastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/terms`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/privacy`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const blogRoutes: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt ?? post.publishedAt),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...blogRoutes];
}
