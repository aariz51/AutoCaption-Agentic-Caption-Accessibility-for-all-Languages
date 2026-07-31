import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Caption Generator for Video: Edit and Export SRT/VTT",
  description:
    "Start free in the browser. Upload video, generate editable captions in 40+ languages, review timing, and export SRT or VTT subtitle files.",
  alternates: { canonical: "/caption" },
  openGraph: {
    title: "AI Caption Generator for Video: Edit and Export SRT/VTT",
    description:
      "Upload video, generate editable captions in 40+ languages, review timing, and export SRT or VTT subtitle files.",
    url: "/caption",
    type: "website",
  },
  keywords: [
    "AI caption generator",
    "video subtitles generator",
    "auto caption",
    "video transcription",
    "SRT generator",
    "Roman Urdu captions",
    "Hindi captions",
    "Arabic subtitles",
    "multi-language captions",
    "subtitle editor",
  ],
};

export default function CaptionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
