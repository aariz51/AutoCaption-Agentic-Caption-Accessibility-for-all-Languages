import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL } from "@/lib/site";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/components/StructuredData";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif",
  weight: ["400"],
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-sans",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const TITLE = "AutoCaption.app — AI Caption Generator for Video";
const DESCRIPTION =
  "AutoCaption.app is a browser-based AI caption generator. Upload video, create editable 40+ language captions, export SRT/VTT files, and start free.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: "%s | AutoCaption",
  },
  description: DESCRIPTION,
  applicationName: "AutoCaption",
  authors: [{ name: "AutoCaption" }],
  creator: "AutoCaption",
  publisher: "AutoCaption",
  category: "Technology",
  keywords: [
    "AutoCaption",
    "AutoCaption AI",
    "AutoCaption app",
    "autocaption.app",
    "AI caption generator",
    "AI captions generator",
    "AI subtitle generator",
    "auto caption generator",
    "automatic captions",
    "video caption generator",
    "SRT generator",
    "VTT subtitles",
    "Roman Urdu captions",
    "video captions for creators",
  ],
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
    languages: {
      "en-US": "/",
      "en-GB": "/",
      "en-CA": "/",
      "en-AU": "/",
      "x-default": "/",
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["en_GB", "en_CA", "en_AU"],
    url: SITE_URL,
    siteName: "AutoCaption",
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: "/seo/captions-og-image.png",
        width: 1200,
        height: 630,
        alt: "AutoCaption.app — AI Caption Generator for Video",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@RasheedAariz",
    creator: "@RasheedAariz",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/seo/captions-og-image.png"],
  },
  icons: {
    icon: [{ url: "/seo/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/seo/apple-touch-icon.png" }],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    yandex: process.env.NEXT_PUBLIC_YANDEX_SITE_VERIFICATION,
    other: {
      "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ?? "",
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${inter.variable} antialiased`}
    >
      <head>
        <link
          href={`${SITE_URL}/feed.xml`}
          rel="alternate"
          title="AutoCaption Blog"
          type="application/rss+xml"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Montserrat:wght@400;500;600;700;800;900&family=Poppins:wght@400;500;600;700;800;900&family=Playfair+Display:wght@400;500;600;700;800;900&family=Oswald:wght@400;500;600;700&family=Bebas+Neue&family=Raleway:wght@400;500;600;700;800&family=Lato:wght@400;700;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <OrganizationJsonLd />
        <WebSiteJsonLd />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
