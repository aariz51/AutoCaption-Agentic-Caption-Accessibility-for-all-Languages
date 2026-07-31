import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing — Free, Pro, and Business AI Video Captions",
  description:
    "Compare AutoCaption Free, Pro, and Business plans for AI video captions, subtitle editing, caption styles, SRT/VTT downloads, and watermark-free exports.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "AutoCaption Pricing — Free, Pro, and Business Plans",
    description:
      "Compare AutoCaption plans for AI video captions, subtitle editing, styles, SRT/VTT downloads, and exports.",
    url: "/pricing",
    type: "website",
  },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
