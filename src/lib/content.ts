import type { FeatureCard, FooterLinkGroup, FooterSocial, PressLogo, VideoStyle } from "@/types";

export const videoStyles: VideoStyle[] = [
  { name: "Prism Pro", thumbnail: "/images/styles/prism-pro.png", videoSrcs: [] },
  { name: "Ember", thumbnail: "/images/styles/ember.png", videoSrcs: [] },
  { name: "Clarity", thumbnail: "/images/styles/clarity.png", videoSrcs: [] },
  { name: "Film", thumbnail: "/images/styles/film.png", videoSrcs: [] },
  { name: "Pulse", thumbnail: "/images/styles/pulse.png", videoSrcs: [] },
  { name: "Volt", thumbnail: "/images/styles/volt.png", videoSrcs: [] },
  { name: "Neon", thumbnail: "/images/styles/neon.png", videoSrcs: [] },
  { name: "Lumen", thumbnail: "/images/styles/lumen.png", videoSrcs: [] },
];

export const pressLogos: PressLogo[] = [];

export const featureCards: FeatureCard[] = [
  {
    title: "Editable captions in 40+ languages",
    description:
      "Upload any video and generate timestamped captions in Roman Urdu, Hindi, Arabic, Persian, Spanish, French, German, Japanese, and more. Review mixed-language speech, names, and local terms before exporting.",
    image: "/images/start-1-light.png",
    imageAlt: "AutoCaption AI caption generator showing editable multi-language captions with timestamps",
  },
  {
    title: "Edit, export, and style your captions",
    description:
      "Review and edit every caption in a synchronized timeline editor. Download as SRT or VTT subtitle files. Perfect for YouTube, Instagram Reels, and any video platform.",
    image: "/images/start-2-light.png",
    imageAlt: "Caption editor with video preview, timeline sync, and export options for SRT and VTT",
  },
];

export const homeFaqItems = [
  {
    question: "What is AutoCaption.app?",
    answer:
      "AutoCaption.app is the website for AutoCaption, a browser-based AI caption generator for creators and teams publishing captioned video.",
  },
  {
    question: "What can I create with AutoCaption?",
    answer:
      "You can upload a video, generate editable timestamped captions, review the text, style subtitles, and export subtitle files such as SRT or VTT.",
  },
  {
    question: "Does AutoCaption support Roman Urdu and mixed-language videos?",
    answer:
      "Yes. AutoCaption supports 40+ target languages, including Roman Urdu, Hindi, Arabic, and Persian, with an editable workflow for mixed-language speech.",
  },
  {
    question: "Where should I start?",
    answer:
      "Start free caption generation at /caption. If you need to compare free and paid export options first, review the pricing page at /pricing.",
  },
];

export const footerGroups: FooterLinkGroup[] = [
  {
    title: "Product",
    links: [
      { label: "Caption Generator", href: "/caption" },
      { label: "Features", href: "/#features" },
    ],
  },
  {
    title: "Tools",
    links: [
      { label: "Roman Urdu Captions", href: "/roman-urdu-caption-generator" },
      { label: "AI Caption Generator", href: "/caption" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Blog", href: "/blog" },
      { label: "About AutoCaption", href: "/#about" },
    ],
  },
  {
    title: "Contact",
    links: [
      { label: "General inquiries", href: "mailto:hello@autocaption.app" },
      { label: "Press inquiries", href: "mailto:press@autocaption.app" },
    ],
  },
];

export const footerSocials: FooterSocial[] = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/aariz-rasheed-5487a7348" },
  { label: "X", href: "https://x.com/RasheedAariz" },
  { label: "Instagram", href: "https://www.instagram.com/aariz_rasheed_/" },
];

export const footerLegalLinks = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];
