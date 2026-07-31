import {
  CONTACT_EMAIL,
  ORG_FOUNDING_DATE,
  ORG_LEGAL_NAME,
  SITE_NAME,
  SITE_TWITTER,
  SITE_URL,
  SOCIAL_PROFILES,
} from "@/lib/site";
import { homeFaqItems } from "@/lib/content";

function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function OrganizationJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    alternateName: ["AutoCaption app", "AutoCaption AI", "autocaption.app"],
    legalName: ORG_LEGAL_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/seo/captions-og-image.png`,
      width: 1200,
      height: 630,
    },
    foundingDate: ORG_FOUNDING_DATE,
    description:
      "AutoCaption builds browser-based AI video caption generation software for creators and teams publishing captioned social and long-form video.",
    sameAs: SOCIAL_PROFILES,
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: CONTACT_EMAIL,
        availableLanguage: ["English"],
        areaServed: ["US", "GB", "CA", "AU", "PK", "IN"],
      },
    ],
  };
  return <JsonLd data={data} />;
}

export function WebSiteJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: ["AutoCaption app", "AutoCaption AI", "autocaption.app"],
    description:
      "Browser-based AI video caption generator with transcription, translation, editable subtitles, styling, and SRT/VTT export.",
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: "en-US",
  };
  return <JsonLd data={data} />;
}

function SoftwareApplicationJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${SITE_URL}/#app`,
    name: SITE_NAME,
    alternateName: ["AutoCaption app", "AutoCaption AI caption generator"],
    applicationCategory: "MultimediaApplication",
    applicationSubCategory: "Captioning Software",
    operatingSystem: "Web",
    description:
      "Browser-based AI caption generator that transcribes video, translates captions into 40+ target languages, keeps subtitles editable, and exports SRT/VTT files or styled captioned video.",
    url: `${SITE_URL}/caption`,
    image: `${SITE_URL}/seo/captions-og-image.png`,
    featureList: [
      "AI video transcription",
      "Timestamped caption generation",
      "Roman Urdu and mixed-language caption support",
      "Caption editing and styling",
      "SRT and VTT subtitle export",
    ],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/caption`,
    },
    publisher: { "@id": `${SITE_URL}/#organization` },
    sameAs: [SITE_URL, `https://twitter.com/${SITE_TWITTER.replace("@", "")}`],
  };
  return <JsonLd data={data} />;
}

function HomeFaqJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homeFaqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
  return <JsonLd data={data} />;
}

export function FaqPageJsonLd({
  items,
}: {
  items: Array<{ question: string; answer: string }>;
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
  return <JsonLd data={data} />;
}

export function HomeStructuredData() {
  return (
    <>
      <SoftwareApplicationJsonLd />
      <HomeFaqJsonLd />
    </>
  );
}

export function BlogPostingJsonLd({
  url,
  headline,
  description,
  datePublished,
  dateModified,
  image,
}: {
  url: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  image?: string;
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#blogposting`,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    isPartOf: { "@id": `${SITE_URL}/blog#blog` },
    headline,
    description,
    image: image ?? `${SITE_URL}/seo/captions-og-image.png`,
    datePublished,
    dateModified: dateModified ?? datePublished,
    author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: "en-US",
  };
  return <JsonLd data={data} />;
}

export function BlogIndexJsonLd({
  posts,
}: {
  posts: Array<{
    slug: string;
    title: string;
    description: string;
    publishedAt: string;
    updatedAt?: string;
  }>;
}) {
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      "@id": `${SITE_URL}/blog#blog`,
      url: `${SITE_URL}/blog`,
      name: "AutoCaption Blog",
      description:
        "Video captioning guides for creators and teams using captions, subtitles, social video workflows, and subtitle exports.",
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en-US",
      blogPost: posts.map((post) => ({
        "@type": "BlogPosting",
        "@id": `${SITE_URL}/blog/${post.slug}#blogposting`,
        url: `${SITE_URL}/blog/${post.slug}`,
        headline: post.title,
        description: post.description,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt ?? post.publishedAt,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "@id": `${SITE_URL}/blog#itemlist`,
      name: "AutoCaption video captioning guides",
      itemListElement: posts.map((post, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${SITE_URL}/blog/${post.slug}`,
        name: post.title,
      })),
    },
  ];
  return <JsonLd data={data} />;
}

export function BreadcrumbListJsonLd({
  items,
}: {
  items: Array<{ name: string; url: string }>;
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
  return <JsonLd data={data} />;
}
