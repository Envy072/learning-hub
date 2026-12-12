import { useState, type CSSProperties } from 'react';
import { ENGINEERING, ENGINEERING_STATS, STACK } from '../content';
import { CardDetailContent } from '../CardDetailContent';
import { DetailCard } from '../DetailCard';
import { LandingDialog } from '../LandingDialog';
import { Container, SplitHeading } from '../primitives';

/** Engineering, on a night-blue band in both themes: the quality figures, then the four problems solved. */
export function EngineeringSection() {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = ENGINEERING.find((item) => item.id === openId);

  return (
    <section id="engineering" aria-labelledby="engineering-heading" className="lp-band-night relative scroll-mt-16 py-20 text-lp-fg sm:py-28">
      <Container>
        <SplitHeading
          id="engineering-heading"
          eyebrow="Engineering"
          title="Without a backend, the hard problems move into the browser."
          continuation="Each one was reproduced, fixed and tested."
          description="Consistency, persistence and accessibility all have to be solved in the client. Every issue below was traced to a root cause and fixed with a regression test."
        />

        {/* The project's quality figures, in their own place: what was checked, and how often. */}
        <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 border-y border-lp-border py-8 sm:mt-14 lg:grid-cols-4 lg:py-10">
          {ENGINEERING_STATS.map((stat, i) => (
            <div
              key={stat.label}
              data-reveal=""
              data-reveal-style="fade"
              style={{ '--reveal-index': i } as CSSProperties}
              className="flex flex-col-reverse justify-end lg:border-l lg:border-lp-border lg:pl-6 lg:first:border-l-0 lg:first:pl-0"
            >
              <dt className="mt-2 text-sm leading-snug text-lp-fg-muted">{stat.label}</dt>
              <dd className="text-4xl font-medium tracking-tight text-lp-fg tabular-nums sm:text-5xl">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24" data-reveal="" data-reveal-style="left">
              <h3 className="font-display text-lg font-semibold text-lp-fg">Checked before every commit</h3>
              <p className="mt-2 text-sm leading-relaxed text-lp-fg-muted">
                Strict type checking, linting, the automated tests and a production build. Layout and focus behaviour were also checked in a real
                browser at eight screen widths, in both themes.
              </p>
              <h3 className="mt-8 font-display text-lg font-semibold text-lp-fg">Stack</h3>
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Technology stack">
                {STACK.map((item) => (
                  <li key={item} className="rounded-full border border-lp-border-strong bg-lp-surface/60 px-3 py-1 text-sm text-lp-fg-muted">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <ul className="border-b border-lp-border lg:col-span-8">
            {ENGINEERING.map(({ id, icon: Icon, title, text }, i) => (
              <li key={id} data-reveal="" style={{ '--reveal-index': i } as CSSProperties}>
                <DetailCard
                  variant="row"
                  title={title}
                  summary={text}
                  onOpen={() => setOpenId(id)}
                  leading={
                    <span className="lp-chip flex h-11 w-11 items-center justify-center rounded-xl" aria-hidden="true">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      </Container>

      <LandingDialog open={Boolean(open)} onClose={() => setOpenId(null)} eyebrow="Engineering" title={open?.title ?? ''}>
        {open && <CardDetailContent detail={open.detail} />}
      </LandingDialog>
    </section>
  );
}
