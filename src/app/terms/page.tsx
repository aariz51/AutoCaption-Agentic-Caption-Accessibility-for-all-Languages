import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "AutoCaption Terms of Service — the agreement governing your use of the AutoCaption website, waitlist and AI video editing software.",
  alternates: { canonical: "/terms" },
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-[760px] px-5 py-[120px] text-[var(--ink-800)]">
      <p className="mb-6 text-[13px] uppercase tracking-wide text-[var(--ink-500)]">
        Legal
      </p>
      <h1 className="font-serif text-[40px] leading-[1.15] tracking-[-0.01em] md:text-[56px]">
        Terms of Service
      </h1>
      <p className="mt-3 text-[14px] text-[var(--ink-500)]">Last updated: May 21, 2026</p>

      <section className="mt-12 space-y-6 text-[17px] leading-[1.6] text-[var(--ink-700)]">
        <p>
          These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of the AutoCaption website, waitlist and any related services (&ldquo;Service&rdquo;) operated by AutoCaption (&ldquo;AutoCaption,&rdquo; &ldquo;we,&rdquo; &ldquo;us&rdquo; or &ldquo;our&rdquo;). By using the Service, you agree to be bound by these Terms.
        </p>

        <h2 className="font-serif text-[28px] leading-[1.2] text-[var(--ink-800)]">1. Eligibility</h2>
        <p>
          You must be at least 13 years old (or the minimum age of digital consent in your country) to use the Service. By submitting your email to the waitlist, you confirm that you meet this requirement.
        </p>

        <h2 className="font-serif text-[28px] leading-[1.2] text-[var(--ink-800)]">2. Waitlist</h2>
        <p>
          Joining the waitlist does not guarantee access to AutoCaption at launch. We may invite users in batches based on factors including location, use case and signup order. Waitlist members will be notified by email when access becomes available.
        </p>

        <h2 className="font-serif text-[28px] leading-[1.2] text-[var(--ink-800)]">3. Intellectual property</h2>
        <p>
          All content on the Service — including the AutoCaption name, logo, copy, design and software — is owned by AutoCaption or its licensors and is protected by applicable intellectual property laws. You may not copy, reproduce, modify or create derivative works without our prior written consent.
        </p>

        <h2 className="font-serif text-[28px] leading-[1.2] text-[var(--ink-800)]">4. Acceptable use</h2>
        <p>
          You agree not to use the Service to: (a) violate any law; (b) infringe anyone&apos;s rights; (c) interfere with the operation or security of the Service; or (d) attempt to gain unauthorized access to any part of the Service.
        </p>

        <h2 className="font-serif text-[28px] leading-[1.2] text-[var(--ink-800)]">5. Disclaimers</h2>
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind, whether express or implied. AutoCaption does not warrant that the Service will be uninterrupted or error-free.
        </p>

        <h2 className="font-serif text-[28px] leading-[1.2] text-[var(--ink-800)]">6. Limitation of liability</h2>
        <p>
          To the maximum extent permitted by law, AutoCaption will not be liable for any indirect, incidental, special, consequential or punitive damages, or any loss of profits or revenues, whether incurred directly or indirectly.
        </p>

        <h2 className="font-serif text-[28px] leading-[1.2] text-[var(--ink-800)]">7. Changes to these Terms</h2>
        <p>
          We may update these Terms from time to time. If we make material changes, we will notify you by email or by posting a notice on the Service. Your continued use after a change constitutes acceptance of the updated Terms.
        </p>

        <h2 className="font-serif text-[28px] leading-[1.2] text-[var(--ink-800)]">8. Contact</h2>
        <p>
          Questions about these Terms? Email{" "}
          <a className="underline" href="mailto:hello@autocaption.app">
            hello@autocaption.app
          </a>
          .
        </p>
      </section>

      <p className="mt-16 text-[14px] text-[var(--ink-500)]">
        <Link className="underline" href="/">
          ← Back to AutoCaption
        </Link>
      </p>
    </main>
  );
}
