import Link from "next/link";
import { blogPosts } from "@/lib/blog";

export function LatestCaptionGuides() {
  return (
    <section
      aria-labelledby="latest-guides-heading"
      className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-5 py-[72px]"
    >
      <div className="max-w-[720px]">
        <p className="mb-4 text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--ink-500)]">
          Caption guides
        </p>
        <h2
          id="latest-guides-heading"
          className="font-serif text-[32px] leading-[1.1] tracking-[-0.01em] text-[var(--ink-800)] md:text-[48px]"
        >
          Practical guides for captioned video.
        </h2>
        <p className="mt-5 text-[17px] leading-[1.55] text-[var(--ink-600)]">
          Read workflow notes on AI captioning, social edits, podcast clips,
          UGC demos, subtitle files, and caption layout before you upload your
          next video.
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-x-8 gap-y-8 border-t border-[var(--ink-200)] pt-8 md:grid-cols-2">
        {blogPosts.map((post) => (
          <li key={post.slug} className="border-b border-[var(--ink-200)] pb-8">
            <h3 className="text-[20px] font-semibold leading-[1.2] text-[var(--ink-800)]">
              <Link href={`/blog/${post.slug}`} className="hover:opacity-80">
                {post.title}
              </Link>
            </h3>
            <p className="mt-3 text-[15px] leading-[1.55] text-[var(--ink-600)]">
              {post.description}
            </p>
            <Link
              href={`/blog/${post.slug}`}
              className="mt-4 inline-flex text-[14px] font-medium underline decoration-[var(--ink-300)] underline-offset-4 hover:opacity-80"
            >
              Read guide
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
