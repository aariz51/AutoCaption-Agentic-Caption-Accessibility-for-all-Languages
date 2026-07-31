import type { SVGProps } from "react";

const logos: { name: string; Logo: (p: SVGProps<SVGSVGElement>) => React.JSX.Element }[] = [
  { name: "CNBC", Logo: CNBCLogo },
  { name: "Bloomberg", Logo: BloombergLogo },
  { name: "The New York Times", Logo: NYTLogo },
  { name: "AXIOS", Logo: AxiosLogo },
  { name: "Forbes", Logo: ForbesLogo },
  { name: "NYSE", Logo: NYSELogo },
  { name: "Business Insider", Logo: BusinessInsiderLogo },
  { name: "TechCrunch", Logo: TechCrunchLogo },
];

export function PressLogosMarquee() {
  return (
    <section className="flex flex-col items-center gap-[60px] py-[60px]">
      <p className="px-5 text-[18px] leading-[23.4px] text-[var(--ink-900)]">As seen in:</p>

      <div className="relative flex w-full overflow-hidden">
        <MarqueeTrack />
        <MarqueeTrack ariaHidden />
      </div>
    </section>
  );
}

function MarqueeTrack({ ariaHidden = false }: { ariaHidden?: boolean }) {
  return (
    <ul
      aria-hidden={ariaHidden}
      className="captions-marquee flex shrink-0 items-center gap-20 px-10"
    >
      {logos.map(({ name, Logo }) => (
        <li key={name} className="flex h-[120px] w-[300px] items-center justify-center text-[var(--ink-900)]">
          <Logo className="h-full w-full" aria-label={name} role="img" />
        </li>
      ))}
    </ul>
  );
}

function CNBCLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 180 72" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <text x="50%" y="58%" dominantBaseline="middle" textAnchor="middle" fontFamily="Arial Black, Helvetica, sans-serif" fontSize="26" fontWeight="900" letterSpacing="-0.5" fill="currentColor">CNBC</text>
    </svg>
  );
}

function BloombergLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 180 72" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <text x="50%" y="58%" dominantBaseline="middle" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fontWeight="700" fill="currentColor">Bloomberg</text>
    </svg>
  );
}

function NYTLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 180 72" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <text x="50%" y="56%" dominantBaseline="middle" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontStyle="italic" fontSize="17" fontWeight="700" fill="currentColor">The New York Times</text>
    </svg>
  );
}

function AxiosLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 180 72" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <text x="50%" y="58%" dominantBaseline="middle" textAnchor="middle" fontFamily="Arial Black, Helvetica, sans-serif" fontSize="28" fontWeight="900" letterSpacing="0" fill="currentColor">AXIOS</text>
    </svg>
  );
}

function ForbesLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 180 72" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <text x="50%" y="58%" dominantBaseline="middle" textAnchor="middle" fontFamily="Georgia, serif" fontSize="26" fontWeight="900" fill="currentColor">Forbes</text>
    </svg>
  );
}

function NYSELogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 180 72" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <text x="50%" y="58%" dominantBaseline="middle" textAnchor="middle" fontFamily="Arial Black, Helvetica, sans-serif" fontSize="28" fontWeight="900" letterSpacing="1" fill="currentColor">NYSE</text>
    </svg>
  );
}

function BusinessInsiderLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 180 72" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <text x="50%" y="58%" dominantBaseline="middle" textAnchor="middle" fontFamily="Helvetica Neue, Arial, sans-serif" fontSize="18" fontWeight="800" fill="currentColor">Business Insider</text>
    </svg>
  );
}

function TechCrunchLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 180 72" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <text x="50%" y="58%" dominantBaseline="middle" textAnchor="middle" fontFamily="Helvetica Neue, Arial, sans-serif" fontSize="20" fontWeight="800" fill="currentColor">TechCrunch</text>
    </svg>
  );
}
