import type { Metadata } from "next";
import Link from "next/link";
import { PageBackground } from "@/components/PageBackground";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const PAGE_PATH = "/roman-urdu-caption-generator";
const TITLE = "Urdu to Roman Urdu Caption Generator for Videos";
const DESCRIPTION =
  "Turn Urdu or mixed Urdu-English speech into editable Roman Urdu captions in your browser. Review spellings, style subtitles, and export for social video.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "Roman Urdu caption generator",
    "Roman Urdu subtitles",
    "Urdu video captions",
    "Urdu to Roman Urdu captions",
    "Roman Urdu video subtitles",
    "Urdu captions in English letters",
  ],
  alternates: { canonical: PAGE_PATH },
  openGraph: {
    type: "website",
    url: PAGE_PATH,
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
  },
};

const faqItems = [
  {
    question: "What are Roman Urdu captions?",
    answer:
      "Roman Urdu captions write Urdu speech with the Latin alphabet instead of Urdu script. They are useful for viewers who speak Urdu but prefer reading familiar Roman spellings on social video.",
  },
  {
    question: "Can I turn Urdu speech into Roman Urdu captions?",
    answer:
      "Yes. Upload the video, choose Roman Urdu as the target caption language, then review the generated Latin-script captions before export.",
  },
  {
    question: "Should I use Roman Urdu captions or Urdu script subtitles?",
    answer:
      "Use Roman Urdu when your audience reads Urdu more comfortably in English letters. Use Urdu script subtitles when the publishing channel or audience expects Nastaliq or another Urdu-script presentation.",
  },
  {
    question: "Can AutoCaption handle mixed Urdu and English speech?",
    answer:
      "AutoCaption is designed to detect mixed-language speech and produce one timestamped caption track. Always review names, slang, and code-switched phrases before exporting.",
  },
  {
    question: "Can I edit the Roman Urdu captions?",
    answer:
      "Yes. You can review and edit the generated caption text and timing before choosing a style or export format.",
  },
  {
    question: "Which subtitle files can I download?",
    answer:
      "AutoCaption supports common subtitle workflows including SRT and VTT, as well as styled video export options shown in the editor.",
  },
];

export default function RomanUrduCaptionGeneratorPage() {
  const pageUrl = `${SITE_URL}${PAGE_PATH}`;
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: `${SITE_NAME} Roman Urdu Caption Generator`,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: pageUrl,
      description: DESCRIPTION,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <SiteHeader />
      <main className="relative overflow-hidden bg-[var(--surface-page)]">
        <PageBackground />
        <div className="relative mx-auto max-w-[1040px] px-5 pb-28 pt-36 md:pt-48">
          <header className="mx-auto max-w-[760px] text-center">
            <p className="text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--ink-500)]">
              Roman Urdu video captions
            </p>
            <h1 className="mt-5 font-serif text-[42px] leading-[1.08] tracking-[-0.02em] text-[var(--ink-800)] md:text-[68px]">
              Turn Urdu speech into Roman Urdu video captions.
            </h1>
            <p className="mx-auto mt-6 max-w-[660px] text-[18px] leading-[1.6] text-[var(--ink-600)]">
              Turn Urdu or mixed Urdu-English speech into timestamped captions written in the Latin alphabet. Review every line, choose a readable style, and export for Reels, Shorts, TikTok, or YouTube.
            </p>
            <Link
              href="/caption"
              className="mt-9 inline-flex min-h-14 items-center justify-center rounded-2xl bg-[var(--ink-800)] px-7 text-[17px] font-medium text-white transition-opacity hover:opacity-90"
            >
              Generate Roman Urdu captions
            </Link>
            <p className="mt-3 text-[13px] text-[var(--ink-500)]">
              Review generated text before publishing—names, dialect, and slang can vary.
            </p>
          </header>

          <section className="mt-24 grid gap-5 md:grid-cols-3" aria-labelledby="workflow-heading">
            <h2 id="workflow-heading" className="sr-only">How Roman Urdu caption generation works</h2>
            {[
              ["1", "Upload your video", "Choose the video you want to caption in the browser-based editor."],
              ["2", "Select Roman Urdu", "AutoCaption transcribes the speech and converts the caption track to readable Latin script."],
              ["3", "Review and export", "Correct spellings, adjust the style, and export the captioned video or subtitle file."],
            ].map(([number, heading, body]) => (
              <article key={number} className="rounded-[24px] border border-black/5 bg-white/80 p-7 shadow-sm backdrop-blur-sm">
                <span className="text-[13px] font-semibold text-[var(--ink-400)]">STEP {number}</span>
                <h3 className="mt-4 text-[20px] font-semibold text-[var(--ink-800)]">{heading}</h3>
                <p className="mt-3 text-[15px] leading-[1.6] text-[var(--ink-600)]">{body}</p>
              </article>
            ))}
          </section>

          <section className="mx-auto mt-24 max-w-[760px]" aria-labelledby="why-heading">
            <h2 id="why-heading" className="font-serif text-[36px] leading-[1.15] text-[var(--ink-800)] md:text-[48px]">
              Made for the way Urdu is written online.
            </h2>
            <div className="mt-7 space-y-5 text-[17px] leading-[1.7] text-[var(--ink-600)]">
              <p>
                Roman Urdu uses the Latin alphabet for Urdu words, but spelling is not completely standardized. A useful caption workflow therefore needs an editable result—not a locked transcript. AutoCaption keeps the caption track open for review so you can match the spellings your audience expects.
              </p>
              <p>
                Mixed-language videos add another challenge: a speaker may move between Urdu and English inside one sentence. AutoCaption’s caption pipeline is built to preserve timing while handling multilingual segments, then lets you correct names, local expressions, and brand terms before export.
              </p>
            </div>
          </section>

          <section className="mx-auto mt-24 max-w-[760px]" aria-labelledby="faq-heading">
            <h2 id="faq-heading" className="font-serif text-[36px] text-[var(--ink-800)] md:text-[48px]">
              Roman Urdu caption questions
            </h2>
            <div className="mt-8 divide-y divide-[var(--ink-200)] border-y border-[var(--ink-200)]">
              {faqItems.map((item) => (
                <article key={item.question} className="py-7">
                  <h3 className="text-[18px] font-semibold text-[var(--ink-800)]">{item.question}</h3>
                  <p className="mt-3 text-[16px] leading-[1.65] text-[var(--ink-600)]">{item.answer}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="mx-auto mt-20 flex max-w-[760px] flex-col items-start justify-between gap-6 rounded-[28px] bg-[var(--ink-800)] p-8 text-white md:flex-row md:items-center md:p-10">
            <div>
              <h2 className="font-serif text-[30px] leading-tight">Create your first caption track.</h2>
              <p className="mt-2 text-[15px] text-white/75">Start with the editor, or compare the available plans first.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/caption" className="rounded-xl bg-white px-5 py-3 text-[15px] font-medium text-[var(--ink-900)]">Open caption generator</Link>
              <Link href="/pricing" className="rounded-xl border border-white/30 px-5 py-3 text-[15px] font-medium text-white">View pricing</Link>
            </div>
          </section>
        </div>
        <SiteFooter />
      </main>
    </>
  );
}
