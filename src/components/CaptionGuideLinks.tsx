import Link from "next/link";
import { blogPosts } from "@/lib/blog";

export function CaptionGuideLinks() {
  return (
    <section
      aria-labelledby="caption-guide-links-heading"
      className="mt-16 border-t border-[var(--ink-200)] pt-10"
    >
      <div className="max-w-[680px]">
        <p className="mb-3 text-[12px] font-medium uppercase tracking-[0.12em] text-[var(--ink-500)]">
          Caption guides
        </p>
        <h2
          id="caption-guide-links-heading"
          className="font-serif text-[28px] leading-tight text-[var(--ink-800)] md:text-[36px]"
        >
          More caption workflows to review.
        </h2>
        <p className="mt-4 text-[15px] leading-[1.65] text-[var(--ink-600)]">
          Read the guide that matches the video you are preparing, then return to
          the caption generator when you are ready to upload.
        </p>
      </div>

      <ul className="mt-8 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
        {blogPosts.map((post) => (
          <li key={post.slug} className="border-b border-[var(--ink-200)] pb-6">
            <h3 className="text-[17px] font-semibold leading-[1.25] text-[var(--ink-800)]">
              <Link href={`/blog/${post.slug}`} className="hover:opacity-80">
                {post.title}
              </Link>
            </h3>
            <p className="mt-2 text-[14px] leading-[1.55] text-[var(--ink-600)]">
              {post.description}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
