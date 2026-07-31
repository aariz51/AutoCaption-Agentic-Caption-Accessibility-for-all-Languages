export type VideoSource = {
  src: string;
  type: "video/mp4" | "video/webm";
};

export type VideoStyle = {
  name: string;
  thumbnail: string;
  videoSrcs: VideoSource[];
};

export type PressLogo = {
  name: string;
  slug: string;
};

export type FeatureCard = {
  title: string;
  description: string;
  image: string;
  imageAlt: string;
};

export type FooterLinkGroup = {
  title: string;
  links: { label: string; href: string }[];
};

export type FooterSocial = {
  label: "LinkedIn" | "X" | "TikTok" | "Instagram" | "YouTube";
  href: string;
};
