import type { CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { ACCESS_JOURNEY as access, ALSO_INCLUDED } from '../content';
import { Container, CtaArrow, CtaLink, Screenshot, SplitHeading } from '../primitives';
import { FeatureBento } from '../FeatureBento';
import { GlobeCard } from '../GlobeCard';

/**
 * What the tour leaves out: the access-request journey, continuing straight on from the tour above, then
 * the portal's six areas as an asymmetrical grid, then the smaller features beside an interactive globe.
 */
export function FeaturesSection() {
  return (
    <section id="features" aria-labelledby="features-heading" className="relative scroll-mt-16 bg-lp-bg pb-20 sm:pb-28">
      <Container>
        {/* The thread from the tour above into the card: the same journey, one step further. */}
        <div className="ml-[1.0625rem] flex flex-col items-center self-start" style={{ width: '0.5rem' }} aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-[var(--stripe-ribbon-coral)]" />
          <span className="lp-thread block h-14 w-0.5 rounded-full sm:h-[4.5rem]" />
        </div>

        <article
          data-reveal=""
          data-reveal-style="scale"
          className="group relative overflow-hidden rounded-3xl border border-lp-border bg-lp-surface shadow-[var(--lp-shadow)]"
        >
          <span className="lp-bridge-edge absolute inset-x-0 top-0 h-1" aria-hidden="true" />
          <div className="grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-12 lg:gap-12 lg:p-10">
            <div className="lg:order-2 lg:col-span-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-lp-accent">
                <span className="h-2 w-2 rounded-full bg-[var(--stripe-ribbon-coral)]" aria-hidden="true" />
                After the tour · Restricted areas
              </p>
              <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-lp-fg sm:text-[1.75rem]">
                {access.title}. <span className="text-lp-fg-muted">{access.description}</span>
              </h3>
              <ul className="mt-6 space-y-3">
                {access.points.map((point, i) => (
                  <li
                    key={point}
                    data-reveal=""
                    data-reveal-style="right"
                    style={{ '--reveal-index': i + 1 } as CSSProperties}
                    className="flex gap-3 text-sm leading-relaxed text-lp-fg"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-lp-accent" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
              <CtaLink to="/team-reports" variant="secondary" size="md" className="mt-7 max-md:h-11">
                Try the access request
                <CtaArrow className="h-4 w-4" />
              </CtaLink>
            </div>
            <div className="lg:order-1 lg:col-span-7">
              <div className="overflow-hidden rounded-xl transition-transform duration-500 ease-out group-hover:scale-[1.012] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                <Screenshot
                  src={access.image.src}
                  alt={access.image.alt}
                  width={1440}
                  height={900}
                  mobile={{ src: access.image.mobile, width: 780, height: 1440 }}
                  className="mx-auto w-full max-w-[20rem] sm:max-w-none"
                />
              </div>
            </div>
          </div>
        </article>

        <div className="mt-20 sm:mt-24">
          <SplitHeading
            id="features-heading"
            eyebrow="Features"
            title="Every part of learning, in one portal."
            continuation="Six areas, one shared record of progress."
            description="Each card is a working glimpse of the demo, drawn from its fictional data. Try the tabs, the categories and the calendar, or open an area from its corner."
          />
          <div className="mt-10 sm:mt-12">
            <FeatureBento />
          </div>
        </div>

        {/* The smaller features, beside the globe: a large visual card and a compact list, as one row. */}
        <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-12 lg:gap-5">
          <div className="lg:col-span-7" data-reveal="" data-reveal-style="scale">
            <GlobeCard />
          </div>
          <div className="flex flex-col rounded-3xl border border-lp-border bg-lp-bg-alt p-6 sm:p-8 lg:col-span-5" data-reveal="" style={{ '--reveal-index': 1 } as CSSProperties}>
            <h3 className="font-display text-xl font-semibold tracking-tight text-lp-fg sm:text-2xl">
              Also included. <span className="text-lp-fg-muted">The details that make it feel finished.</span>
            </h3>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-1 lg:gap-4 xl:gap-5">
              {ALSO_INCLUDED.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <span className="lp-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" aria-hidden="true">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <div>
                    <p className="font-semibold text-lp-fg">{title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-lp-fg-muted">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
