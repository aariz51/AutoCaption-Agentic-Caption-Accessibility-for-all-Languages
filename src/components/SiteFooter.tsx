import Link from "next/link";
import { AutoCaptionLogo, InstagramIcon, LinkedInIcon, XIcon } from "@/components/icons";
import { footerGroups, footerLegalLinks, footerSocials } from "@/lib/content";

const socialIconMap: Record<string, typeof LinkedInIcon> = {
  LinkedIn: LinkedInIcon,
  X: XIcon,
  Instagram: InstagramIcon,
};

export function SiteFooter() {
  return (
    <div className="relative -mt-10">
      <footer className="relative rounded-t-[40px] bg-white px-6 pb-20 pt-[80px] md:px-20 md:pb-20 md:pt-[120px]">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-10">
          <div className="flex flex-col gap-10 md:flex-row md:gap-5">
            <div className="flex items-start md:w-[480px]">
              <Link href="/" aria-label="AutoCaption home" className="flex items-center">
                <AutoCaptionLogo className="h-[26px] w-[160px] text-[var(--ink-900)]" aria-hidden />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-10 md:flex md:flex-1 md:justify-between md:gap-5">
              {footerGroups.map((group) => (
                <div key={group.title} className="flex w-full flex-col gap-[30px] md:w-[180px]">
                  <h3 className="text-[16px] font-medium text-[var(--ink-500)]">{group.title}</h3>
                  <ul className="flex flex-col gap-[18px]">
                    {group.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          className="text-[16px] font-normal text-[var(--ink-900)] transition-opacity hover:opacity-70"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 flex items-center gap-[15px]">
            {footerSocials.map((social) => {
              const Icon = socialIconMap[social.label];
              if (!Icon) return null;
              return (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="flex size-6 items-center justify-center text-[var(--ink-900)] transition-opacity hover:opacity-70"
                >
                  <Icon className="size-6" aria-hidden />
                </a>
              );
            })}
          </div>

          <div className="flex flex-col gap-5 text-[14px] leading-[18.2px] text-[var(--ink-900)] md:flex-row md:items-center md:justify-between">
            <p>© 2026 AutoCaption. All rights reserved.</p>
            <div className="flex flex-wrap gap-6">
              {footerLegalLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="transition-opacity hover:opacity-70"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
