import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { BlogIndexJsonLd, BreadcrumbListJsonLd } from "@/components/StructuredData";
import { blogPosts } from "@/lib/blog";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Blog: Video Captioning Guides",
  description:
    "Practical AutoCaption guides on video captions, subtitle editing, social video workflows, and caption export for creators and teams.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "AutoCaption Blog: Video Captioning Guides",
    description:
      "Practical AutoCaption guides on video captions, subtitle editing, social video workflows, and caption export.",
    type: "website",
    url: "/blog",
  },
  twitter: {
    card: "summary_large_image",
    title: "AutoCaption Blog: Video Captioning Guides",
    description:
      "Practical AutoCaption guides on video captions, subtitle editing, social video workflows, and caption export.",
  },
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

export default function BlogIndexPage() {
  return (
    <>
      <BlogIndexJsonLd posts={blogPosts} />
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_URL },
          { name: "Blog", url: `${SITE_URL}/blog` },
        ]}
      />
      <SiteHeader />
      <main className="mx-auto max-w-[960px] px-5 py-[120px]">
        <header className="mb-16 max-w-[680px]">
          <p className="mb-4 text-[13px] uppercase tracking-wide text-[var(--ink-500)]">
            AutoCaption Blog
          </p>
          <h1 className="font-serif text-[40px] leading-[1.1] tracking-[-0.01em] text-[var(--ink-800)] md:text-[64px]">
            Video captioning guides.
          </h1>
          <p className="mt-6 text-[18px] leading-[1.5] text-[var(--ink-600)]">
            Practical writing on caption generation, subtitle editing, social-first
            publishing, and how creator and agency teams prepare captioned video.
          </p>
        </header>

        <ul className="flex flex-col gap-12">
          {blogPosts.map((post) => (
            <li key={post.slug} className="border-t border-[var(--ink-200)] pt-12">
              <article>
                <div className="mb-3 flex items-center gap-3 text-[13px] text-[var(--ink-500)]">
                  <time dateTime={post.publishedAt}>
                    {dateFormatter.format(new Date(post.publishedAt))}
                  </time>
                  <span aria-hidden>·</span>
                  <span>{post.readingMinutes} min read</span>
                </div>
                <h2 className="font-serif text-[28px] leading-[1.15] tracking-[-0.01em] text-[var(--ink-800)] md:text-[36px]">
                  <Link href={`/blog/${post.slug}`} className="hover:opacity-80">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-4 text-[17px] leading-[1.5] text-[var(--ink-600)]">
                  {post.description}
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[var(--ink-200)] px-3 py-1 text-[12px] text-[var(--ink-500)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="mt-6">
                  <Link
                    href={`/blog/${post.slug}`}
                    className="text-[15px] font-medium underline decoration-[var(--ink-400)] underline-offset-4 hover:opacity-80"
                  >
                    Read article →
                  </Link>
                </p>
              </article>
            </li>
          ))}
        </ul>

        <section className="mt-24 rounded-[24px] bg-[var(--ink-800)] px-8 py-12 text-white md:px-12 md:py-16">
          <h2 className="font-serif text-[28px] leading-[1.15] md:text-[40px]">
            Generate captions with AutoCaption.
          </h2>
          <p className="mt-4 max-w-[560px] text-[17px] leading-[1.5] text-white/80">
            Open the browser caption generator to upload a video, create editable
            captions, and export subtitle files when you are ready to publish.
          </p>
          <Link
            href="/caption"
            className="mt-8 inline-flex items-center gap-2 rounded-[15px] bg-white px-5 py-3.5 text-[16px] font-medium text-[var(--ink-900)] transition-all hover:opacity-90"
          >
            Open caption generator
            <svg
              className="size-5"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
              />
            </svg>
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
