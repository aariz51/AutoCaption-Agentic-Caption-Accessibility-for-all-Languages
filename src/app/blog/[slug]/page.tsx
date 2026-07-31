import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { blogPosts, getPostBySlug } from "@/lib/blog";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import {
  BlogPostingJsonLd,
  BreadcrumbListJsonLd,
  FaqPageJsonLd,
} from "@/components/StructuredData";
import { SITE_URL } from "@/lib/site";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return blogPosts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  const url = `/blog/${post.slug}`;
  return {
    title: post.title,
    description: post.description,
    keywords: [post.primaryKeyword, ...post.tags, "AutoCaption"],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? post.publishedAt,
      tags: post.tags,
      authors: ["AutoCaption"],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

function getRelatedPosts(slug: string) {
  const post = getPostBySlug(slug);
  if (!post) return [];

  const scoredPosts = blogPosts
    .filter((candidate) => candidate.slug !== slug)
    .map((candidate, index) => {
      const sharedTags = candidate.tags.filter((tag) => post.tags.includes(tag)).length;
      const keywordMatch =
        candidate.primaryKeyword.toLowerCase().includes("caption") &&
        post.primaryKeyword.toLowerCase().includes("caption")
          ? 1
          : 0;

      return {
        post: candidate,
        score: sharedTags * 2 + keywordMatch,
        index,
      };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index);

  return scoredPosts.slice(0, 3).map((item) => item.post);
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const url = `${SITE_URL}/blog/${post.slug}`;
  const Body = post.Body;
  const relatedPosts = getRelatedPosts(post.slug);

  return (
    <>
      <BlogPostingJsonLd
        url={url}
        headline={post.title}
        description={post.description}
        datePublished={post.publishedAt}
        dateModified={post.updatedAt}
      />
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_URL },
          { name: "Blog", url: `${SITE_URL}/blog` },
          { name: post.title, url },
        ]}
      />
      {post.faqItems?.length ? <FaqPageJsonLd items={post.faqItems} /> : null}
      <SiteHeader />
      <main className="mx-auto max-w-[760px] px-5 py-[100px]">
        <p className="mb-4 text-[13px]">
          <Link
            href="/blog"
            className="text-[var(--ink-500)] underline decoration-[var(--ink-300)] underline-offset-4 hover:opacity-80"
          >
            ← All articles
          </Link>
        </p>

        <article>
          <header className="mb-12">
            <div className="mb-4 flex items-center gap-3 text-[13px] text-[var(--ink-500)]">
              <time dateTime={post.publishedAt}>
                {dateFormatter.format(new Date(post.publishedAt))}
              </time>
              <span aria-hidden>·</span>
              <span>{post.readingMinutes} min read</span>
            </div>
            <h1 className="font-serif text-[36px] leading-[1.1] tracking-[-0.01em] text-[var(--ink-800)] md:text-[56px]">
              {post.title}
            </h1>
            <p className="mt-6 text-[19px] leading-[1.5] text-[var(--ink-600)]">
              {post.description}
            </p>
          </header>

          <div className="blog-prose space-y-6 text-[18px] leading-[1.65] text-[var(--ink-700)]">
            <Body />
          </div>

          {post.faqItems?.length ? (
            <section className="mt-14 border-t border-[var(--ink-200)] pt-10">
              <h2 className="font-serif text-[24px] leading-[1.15] text-[var(--ink-800)] md:text-[32px]">
                Quick answers
              </h2>
              <div className="mt-6 divide-y divide-[var(--ink-100)] border-y border-[var(--ink-100)]">
                {post.faqItems.map((item) => (
                  <article key={item.question} className="py-5">
                    <h3 className="text-[17px] font-semibold text-[var(--ink-800)]">
                      {item.question}
                    </h3>
                    <p className="mt-2 text-[15px] leading-[1.6] text-[var(--ink-600)]">
                      {item.answer}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          <footer className="mt-16 border-t border-[var(--ink-200)] pt-10">
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--ink-200)] px-3 py-1 text-[12px] text-[var(--ink-500)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </footer>
        </article>

        {relatedPosts.length > 0 ? (
          <section className="mt-16 border-t border-[var(--ink-200)] pt-10">
            <h2 className="font-serif text-[24px] leading-[1.15] text-[var(--ink-800)] md:text-[32px]">
              More caption guides
            </h2>
            <ul className="mt-6 space-y-5">
              {relatedPosts.map((relatedPost) => (
                <li key={relatedPost.slug}>
                  <Link
                    href={`/blog/${relatedPost.slug}`}
                    className="text-[18px] font-medium text-[var(--ink-800)] underline decoration-[var(--ink-300)] underline-offset-4 hover:opacity-80"
                  >
                    {relatedPost.title}
                  </Link>
                  <p className="mt-2 text-[15px] leading-[1.5] text-[var(--ink-600)]">
                    {relatedPost.description}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-20 rounded-[24px] bg-[var(--ink-800)] px-8 py-12 text-white md:px-12 md:py-14">
          <h2 className="font-serif text-[24px] leading-[1.15] md:text-[32px]">
            Caption your next video with AutoCaption.
          </h2>
          <p className="mt-3 max-w-[520px] text-[16px] leading-[1.5] text-white/80">
            Upload a video in the browser, generate editable captions, then
            export subtitle files or a styled captioned video.
          </p>
          <Link
            href="/caption"
            className="mt-6 inline-flex items-center gap-2 rounded-[15px] bg-white px-5 py-3 text-[15px] font-medium text-[var(--ink-900)] transition-all hover:opacity-90"
          >
            Open caption generator
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
