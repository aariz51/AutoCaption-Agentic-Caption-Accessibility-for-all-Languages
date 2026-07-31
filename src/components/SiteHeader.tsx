import Link from "next/link";
import { AutoCaptionLogo, ChevronDownIcon, HamburgerIcon } from "@/components/icons";
import { AuthButton } from "@/components/AuthButton";

const navItems = [
  { label: "Caption Generator", href: "/caption", hasDropdown: false },
  { label: "Pricing", href: "/pricing", hasDropdown: false },
  { label: "History", href: "/history", hasDropdown: false },
  { label: "Features", href: "/#features", hasDropdown: false },
  { label: "Resources", href: "/blog", hasDropdown: false },
];

export function SiteHeader() {
  return (
    <header
      className="fixed left-1/2 top-[20px] z-20 grid w-[calc(100%-40px)] max-w-[1400px] -translate-x-1/2 grid-cols-[auto_1fr_auto] items-center gap-5 rounded-[30px] py-[15px] pl-5 pr-[15px] text-[var(--ink-900)] backdrop-blur-[120px] md:grid-cols-[auto_1fr_auto]"
      style={{
        boxShadow:
          "rgba(255, 255, 255, 0.4) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.02) 0px 10px 30px 0px",
      }}
    >
      <Link href="/" aria-label="AutoCaption home" className="flex items-center">
        <AutoCaptionLogo className="h-[26px] w-[160px] text-[var(--ink-900)]" aria-hidden />
      </Link>

      <nav className="hidden items-stretch justify-center md:flex">
        {navItems.map((item) => (
          <div key={item.label} className="flex items-center">
            {item.hasDropdown ? (
              <button
                type="button"
                className="flex items-center gap-1 rounded-md px-4 py-2 text-[16px] font-normal text-[var(--ink-900)] transition-colors hover:text-[var(--ink-800)]"
              >
                {item.label}
                <ChevronDownIcon className="size-[18px] text-[var(--ink-900)]" aria-hidden />
              </button>
            ) : (
              <Link
                href={item.href}
                className="px-4 py-2 text-[16px] font-normal text-[var(--ink-900)] transition-colors hover:text-[var(--ink-800)]"
              >
                {item.label}
              </Link>
            )}
          </div>
        ))}
      </nav>

      <AuthButton />

      <button
        type="button"
        aria-label="Open menu"
        className="inline-flex size-10 items-center justify-center rounded-lg border border-black/10 bg-white md:hidden"
      >
        <HamburgerIcon className="size-5 text-[var(--ink-800)]" aria-hidden />
      </button>
    </header>
  );
}
