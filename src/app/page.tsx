import { AboutAutoCaption } from "@/components/AboutCaptions";
import { FeaturesSection } from "@/components/FeaturesSection";
import { HomeFaq } from "@/components/HomeFaq";
import { LatestCaptionGuides } from "@/components/LatestCaptionGuides";
import { PageBackground } from "@/components/PageBackground";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { StudioHero } from "@/components/StudioHero";
import { HomeStructuredData } from "@/components/StructuredData";

export default function Home() {
  return (
    <>
      <HomeStructuredData />
      <SiteHeader />
      <main className="relative" style={{ backgroundColor: "var(--surface-page)" }}>
        <PageBackground />
        <div className="relative">
          <StudioHero />
          <section id="features" aria-label="AutoCaption features">
            <FeaturesSection />
          </section>
          <LatestCaptionGuides />
          <HomeFaq />
          <AboutAutoCaption />
        </div>
        <SiteFooter />
      </main>
    </>
  );
}
