import { useRef, useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useHeroCtaInView } from '../components/landing/useHeroCtaInView';
import { useLandingTheme } from '../components/landing/useLandingTheme';
import { prefersReducedMotion, useIntro, useScrollReveal } from '../components/landing/motion';
import { useLandingScrollRestoration } from '../components/landing/useLandingScrollRestoration';
import { LandingPortalContext } from '../components/landing/portal';
import { LandingThemeContext } from '../components/landing/themeContext';
import { LandingHeader } from '../components/landing/sections/LandingHeader';
import { HeroSection } from '../components/landing/sections/HeroSection';
import { ProblemSection } from '../components/landing/sections/ProblemSection';
import { JourneySection } from '../components/landing/sections/JourneySection';
import { ProductSection } from '../components/landing/sections/ProductSection';
import { FeaturesSection } from '../components/landing/sections/FeaturesSection';
import { DevelopmentShowcase } from '../components/landing/DevelopmentShowcase';
import { EngineeringSection } from '../components/landing/sections/EngineeringSection';
import { AboutSection } from '../components/landing/sections/AboutSection';
import { ClosingCtaSection } from '../components/landing/sections/ClosingCtaSection';
import { LandingFooter } from '../components/landing/sections/LandingFooter';

/**
 * Public Landing Page at `/`, outside the application shell. Content lives in
 * `components/landing/content.ts`; theme, motion and the preview are Landing-only and never touch the app.
 */
export default function LandingPage() {
  useDocumentTitle('');
  // The header hides its call to action on small screens while the hero's is visible.
  const [heroCtaRef, heroCtaInView] = useHeroCtaInView();
  const { theme, toggle } = useLandingTheme();
  const intro = useIntro();
  const rootRef = useRef<HTMLDivElement>(null);
  // Dialogs render here, inside the themed root.
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  // Restore first, so scroll reveals measure from the final position.
  useLandingScrollRestoration();
  // Scroll reveals run on every visit while motion is allowed; the hero entrance only on the first.
  const [motionAllowed] = useState(() => !prefersReducedMotion());
  useScrollReveal(rootRef, motionAllowed);

  return (
    <LandingThemeContext.Provider value={theme}>
    <LandingPortalContext.Provider value={portal}>
      <div ref={rootRef} data-theme={theme} data-intro={intro} className="landing min-h-screen bg-lp-bg font-display text-lp-fg">
        <a
          href="#landing-main"
          className="sr-only z-[70] rounded-lg bg-lp-fg px-4 py-2 font-medium text-lp-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to main content
        </a>

        <LandingHeader heroCtaInView={heroCtaInView} theme={theme} onToggleTheme={toggle} />

        <main id="landing-main" tabIndex={-1} className="focus:outline-none">
          <HeroSection ctaGroupRef={heroCtaRef} />
          <ProblemSection />
          <JourneySection />
          <ProductSection />
          <FeaturesSection />
          <DevelopmentShowcase />
          <EngineeringSection />
          <AboutSection />
          <ClosingCtaSection />
        </main>

        <LandingFooter />
        <div ref={setPortal} />
      </div>
    </LandingPortalContext.Provider>
    </LandingThemeContext.Provider>
  );
}
