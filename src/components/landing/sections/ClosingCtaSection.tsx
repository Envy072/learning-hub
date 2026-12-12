import { ArrowRight, CalendarDays, LayoutDashboard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container, CtaArrow, CtaLink } from '../primitives';
import { Sunburst } from '../sunburst/Sunburst';

/** Two concrete next steps beside the main action, so the close offers a choice rather than one button. */
const NEXT_STEPS = [
  { icon: LayoutDashboard, title: 'Start on the dashboard', text: 'Progress, the next step and deadlines, on fictional data.', to: '/dashboard' },
  { icon: CalendarDays, title: 'Plan with the calendar', text: 'Sessions, workshops and mandatory deadlines by month.', to: '/calendar' },
];

export function ClosingCtaSection() {
  return (
    <section aria-labelledby="cta-heading" className="bg-lp-bg-alt pt-20 sm:pt-24">
      <Container>
        <div data-reveal="" data-reveal-style="scale" className="relative z-10 overflow-hidden rounded-3xl border border-lp-border bg-lp-surface shadow-[var(--lp-shadow)] lg:grid lg:grid-cols-12">
          <div className="flex flex-col items-start px-6 py-12 sm:px-12 sm:py-14 lg:col-span-7">
            <h2 id="cta-heading" className="font-display text-4xl font-semibold tracking-[-0.02em] text-balance text-lp-fg sm:text-5xl">
              See it working. <span className="text-lp-fg-muted">No sign-up needed.</span>
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-lp-fg-muted sm:text-lg">
              The demo opens on the employee dashboard with fictional data. Changes stay in this browser, and you can reset them at any time.
            </p>
            <CtaLink to="/dashboard" className="mt-8 w-full sm:w-auto">
              Open the demo
              <CtaArrow />
            </CtaLink>
          </div>
          {/* The sunrise panel: two specific places to start. Text sits on solid surfaces, never on the gradient. */}
          <div className="lp-sunrise p-4 sm:p-6 lg:col-span-5 lg:flex lg:flex-col lg:justify-center lg:p-10">
            <ul className="grid gap-3">
              {NEXT_STEPS.map(({ icon: Icon, title, text, to }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="group/next lp-lift flex items-start gap-4 rounded-2xl border border-lp-border bg-lp-surface p-5 transition-colors hover:border-lp-border-strong"
                  >
                    <span className="lp-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" aria-hidden="true">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-lp-fg">{title}</span>
                      <span className="mt-1 block text-sm leading-relaxed text-lp-fg-muted">{text}</span>
                    </span>
                    <ArrowRight
                      className="mt-1 h-4 w-4 shrink-0 text-lp-fg-subtle transition-transform duration-200 group-hover/next:translate-x-0.5 group-hover/next:text-lp-accent motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {/* The close rises out of a sunburst: every path starts from one place. The card sits over its top. */}
        <Sunburst className="-mt-20 h-[20rem] rounded-b-3xl sm:-mt-28 sm:h-[26rem] lg:h-[32rem]" />
      </Container>
    </section>
  );
}
