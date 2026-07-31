import type { SVGProps } from "react";

export function AutoCaptionLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 260 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="AutoCaption"
      {...props}
    >
      {/* CC speech-bubble icon */}
      <rect x="2" y="6" width="22" height="18" rx="4" fill="currentColor" opacity="0.15" />
      <rect x="2" y="6" width="22" height="18" rx="4" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <text x="7" y="19.5" fontFamily="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Inter, sans-serif" fontSize="10" fontWeight="800" fill="currentColor">CC</text>
      <polygon points="10,24 14,29 18,24" fill="currentColor" />
      <text
        x="30"
        y="22"
        fontFamily="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Inter, sans-serif"
        fontSize="20"
        fontWeight="600"
        letterSpacing="-0.02em"
        fill="currentColor"
      >
        AutoCaption
      </text>
    </svg>
  );
}

export function ChevronDownIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="21" height="20" viewBox="0 0 21 20" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M6.75 8.33333L10.5 12.0833L14.25 8.33333" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChevronLeftIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" fill="none" {...props}>
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.25" d="M11.25 6.25 7.5 10l3.75 3.75" />
    </svg>
  );
}

export function ChevronRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" fill="none" {...props}>
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.25" d="M8.75 6.25 12.5 10l-3.75 3.75" />
    </svg>
  );
}

export function ExpandIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 20 20" {...props}>
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.25" d="M13.75 7.917 10 4.167l-3.75 3.75m0 4.166 3.75 3.75 3.75-3.75" />
    </svg>
  );
}

export function PlusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="24" height="24" fill="none" {...props}>
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.25" d="M10 15V5m-5 5h10" />
    </svg>
  );
}

export function AttachIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20" {...props}>
      <path stroke="currentColor" strokeLinecap="round" strokeWidth="1.25" d="m16.645 8.49-3.981 6.897a5 5 0 0 1-8.66-5L8.17 3.17a3.333 3.333 0 0 1 5.774 3.333L9.73 13.8a1.667 1.667 0 1 1-2.887-1.667l4.028-6.976" />
    </svg>
  );
}

export function MagicWandIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" fill="none" {...props}>
      <path fill="currentColor" fillRule="evenodd" d="m9.91 16.88 3.136-.553a4.375 4.375 0 0 0 3.549-5.068l-1.15-6.519.774.137c1.7.3 2.835 1.92 2.535 3.62l-1.158 6.566a3.125 3.125 0 0 1-3.62 2.534z" clipRule="evenodd" />
      <rect width="11.667" height="11.667" x="1.25" y="4.318" stroke="currentColor" strokeWidth="1.25" rx="2.5" transform="rotate(-10 1.25 4.318)" />
      <path fill="currentColor" d="M6.976 6.489a.417.417 0 0 1 .744-.131l.84 1.198c.056.08.138.138.233.164l1.414.38c.341.09.42.54.13.743l-1.198.84a.42.42 0 0 0-.163.233l-.38 1.414a.417.417 0 0 1-.743.13l-.84-1.198a.42.42 0 0 0-.234-.163l-1.413-.38a.417.417 0 0 1-.131-.743l1.198-.84a.42.42 0 0 0 .164-.233z" />
    </svg>
  );
}

export function ArrowRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" fill="none" {...props}>
      <path stroke="currentColor" strokeLinecap="round" strokeWidth="1.25" d="M5 10h10.417" />
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.25" d="M12.083 5.417 16.25 10l-4.167 4.583" />
    </svg>
  );
}

export function HamburgerIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="20" height="21" viewBox="0 0 20 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M20 15.2812L20 16.5312L0 16.5312L-5.46392e-08 15.2812L20 15.2812ZM20 5.28125L20 6.53125L-4.37114e-07 6.53125L-4.91753e-07 5.28125L20 5.28125Z" fill="currentColor" />
    </svg>
  );
}

export function LinkedInIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M21.775 0.5H2.225C1.7675 0.5 1.32874 0.681741 1.00524 1.00524C0.681741 1.32874 0.5 1.7675 0.5 2.225V21.775C0.5 22.2325 0.681741 22.6713 1.00524 22.9948C1.32874 23.3183 1.7675 23.5 2.225 23.5H21.775C22.2325 23.5 22.6713 23.3183 22.9948 22.9948C23.3183 22.6713 23.5 22.2325 23.5 21.775V2.225C23.5 1.7675 23.3183 1.32874 22.9948 1.00524C22.6713 0.681741 22.2325 0.5 21.775 0.5ZM7.32 19.89H3.9V8.97H7.32V19.89ZM5.61 7.47C5.21715 7.47 4.83312 7.3535 4.50654 7.13526C4.17996 6.91703 3.92545 6.6069 3.77515 6.24424C3.62485 5.88157 3.58551 5.48283 3.66213 5.09786C3.73874 4.71289 3.9278 4.35918 4.20551 4.08147C4.48322 3.80376 4.83693 3.6147 5.2219 3.53809C5.60687 3.46147 6.00561 3.50081 6.36828 3.65111C6.73094 3.80141 7.04107 4.05592 7.2593 4.3825C7.47754 4.70908 7.59404 5.09311 7.59404 5.48596C7.594 5.74783 7.54252 6.00713 7.44262 6.24908C7.34272 6.49103 7.19636 6.71079 7.01186 6.8956C6.82736 7.0804 6.60833 7.22661 6.36722 7.326C6.12611 7.42538 5.86772 7.47608 5.61 7.47ZM19.89 19.89H16.47V14.13C16.47 12.75 15.6 11.52 14.19 11.52C12.78 11.52 11.82 12.75 11.82 14.13V19.89H8.4V8.97H11.82V10.62C12.34 9.56 13.46 8.73 14.86 8.73C17.85 8.73 19.89 11.22 19.89 14.13V19.89Z" fill="currentColor" />
    </svg>
  );
}

export function XIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M18.6716 0.5H22.1971L14.4563 10.2601L23.5 23.5H16.403L10.8466 15.4542L4.48534 23.5H0.959847L9.16045 13.0609L0.5 0.5H7.77324L12.7932 7.84982L18.6716 0.5ZM17.4377 21.2085H19.392L6.74625 2.70664H4.64628L17.4377 21.2085Z" fill="currentColor" />
    </svg>
  );
}

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M19.7275 5.68926C19.7275 6.47407 19.0904 7.10652 18.3102 7.10652C17.5254 7.10652 16.893 6.46945 16.893 5.68926C16.893 4.90446 17.5301 4.272 18.3102 4.272C19.0904 4.272 19.7275 4.90908 19.7275 5.68926Z" fill="currentColor" />
      <rect x="1.16666" y="1.16666" width="21.6667" height="21.6667" rx="5.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="11.9995" cy="12" r="4.92424" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function YouTubeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="24" height="24" viewBox="0 0 20 21" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M17.9942 6.22158C17.8993 5.86942 17.7138 5.54825 17.4562 5.29005C17.1986 5.03186 16.8778 4.84563 16.5259 4.74992C15.2209 4.39158 10 4.38575 10 4.38575C10 4.38575 4.78003 4.37992 3.4742 4.72242C3.12247 4.82254 2.80238 5.0114 2.54467 5.27086C2.28696 5.53032 2.10027 5.85168 2.00253 6.20408C1.65836 7.50908 1.65503 10.2157 1.65503 10.2157C1.65503 10.2157 1.6517 12.9357 1.99336 14.2274C2.18503 14.9416 2.74753 15.5057 3.46253 15.6982C4.78086 16.0566 9.98753 16.0624 9.98753 16.0624C9.98753 16.0624 15.2084 16.0682 16.5134 15.7266C16.8654 15.631 17.1865 15.4452 17.4447 15.1876C17.703 14.9299 17.8895 14.6093 17.9859 14.2574C18.3309 12.9532 18.3334 10.2474 18.3334 10.2474C18.3334 10.2474 18.35 7.52658 17.9942 6.22158ZM8.33003 12.7232L8.3342 7.72325L12.6734 10.2274L8.33003 12.7232Z" fill="currentColor" />
    </svg>
  );
}
