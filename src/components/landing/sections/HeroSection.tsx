import type { CSSProperties, Ref } from 'react';
import { HeroShowcase } from '../HeroShowcase';
import { Container, CtaAnchor, CtaArrow, CtaLink } from '../primitives';

/** Order of an element in the hero entrance (see `data-intro` in index.css). */
const step = (n: number) => ({ '--step': n }) as CSSProperties;

/**
 * Hero. A short two-tone headline on the left, the idea and the actions on the right, then a live view of
 * the product. `ctaGroupRef` marks the call-to-action group, which the header watches.
 */
export function HeroSection({ ctaGroupRef }: { ctaGroupRef: Ref<HTMLDivElement> }) {
  return (
    <section id="top" aria-labelledby="hero-heading" className="relative overflow-hidden bg-lp-bg">
      <Container className="pt-12 sm:pt-16 lg:pt-20">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <p data-intro-step="" style={step(0)} className="flex items-center gap-2.5 text-sm font-medium text-lp-fg-muted">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-lp-accent" aria-hidden="true" />
              Employee learning &amp; development
            </p>
            <h1
              id="hero-heading"
              data-intro-step=""
              style={step(1)}
              className="mt-5 max-w-[18ch] text-[2.125rem] leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-lp-fg min-[360px]:text-[2.375rem] sm:text-5xl lg:text-[3.25rem] xl:text-[3.5rem] lg:max-w-none"
            >
              Know what to learn next. <span className="text-lp-fg-muted lg:block">And how far you’ve come.</span>
            </h1>
          </div>

          {/* The idea and the actions, beside the headline from lg. */}
          <div className="lg:col-span-5 lg:border-l lg:border-lp-border lg:pb-1 lg:pl-10">
            <p data-intro-step="" style={step(2)} className="max-w-[30rem] text-lg leading-relaxed text-pretty text-lp-fg-muted">
              Courses, progress, deadlines and the learning path in one employee portal, so the next step is always clear.
            </p>
            <div data-intro-step="" style={step(3)}>
              <div ref={ctaGroupRef} className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <CtaLink to="/dashboard">
                  Open the demo
                  <CtaArrow />
                </CtaLink>
                <CtaAnchor href="#product" variant="secondary">
                  Watch the product tour
                </CtaAnchor>
              </div>
              <p className="mt-4 text-sm text-lp-fg-subtle">Frontend-only prototype · Fictional demo data · Saved only in this browser</p>
            </div>
          </div>
        </div>
      </Container>

      {/* The live product view straddles the boundary into the next band, linking the hero to what follows. */}
      <div className="relative mt-12 pb-14 sm:mt-16 sm:pb-20">
        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-lp-bg-alt" aria-hidden="true" />
        <Container className="relative">
          <div data-intro-step="visual" className="mx-auto max-w-6xl">
            <HeroShowcase />
          </div>
        </Container>
      </div>
    </section>
  );
}
