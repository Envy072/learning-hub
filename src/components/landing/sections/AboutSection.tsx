import type { CSSProperties } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { FAQ, IS, IS_NOT } from '../content';
import { Container, SectionHeading } from '../primitives';

/** What the project is and isn't, and answers to real questions about it. */
export function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-heading" className="relative scroll-mt-16 bg-lp-bg py-20 sm:py-28">
      {/* Earlier links pointed to #scope; keep them working. */}
      <span id="scope" className="absolute top-0 scroll-mt-16" aria-hidden="true" />
      <Container>
        <SectionHeading
          id="about-heading"
          eyebrow="About"
          title="What this is, and what it isn’t"
          description="An honest view of the project, so nothing on this page is mistaken for a production platform."
        />
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <div data-reveal="" className="rounded-2xl border border-lp-border bg-lp-surface p-6 sm:p-8">
            <h3 className="font-display text-lg font-semibold text-lp-fg">It is</h3>
            <ul className="mt-5 space-y-3">
              {IS.map((item) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed text-lp-fg">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-lp-fg" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div data-reveal="" style={{ '--reveal-index': 1 } as CSSProperties} className="rounded-2xl border border-dashed border-lp-border-strong p-6 sm:p-8">
            <h3 className="font-display text-lg font-semibold text-lp-fg">It isn’t</h3>
            <ul className="mt-5 space-y-3">
              {IS_NOT.map((item) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed text-lp-fg">
                  <Minus className="mt-0.5 h-4 w-4 shrink-0 text-lp-fg-subtle" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-16 grid gap-8 sm:mt-20 lg:grid-cols-12 lg:gap-14">
          <div data-reveal="" className="lg:col-span-4">
            <h3 className="font-display text-2xl font-semibold tracking-tight text-lp-fg">Questions</h3>
            <p className="mt-2 text-base leading-relaxed text-lp-fg-muted">About the prototype and its limits.</p>
          </div>
          <div data-reveal="" className="divide-y divide-lp-border border-y border-lp-border lg:col-span-8">
            {FAQ.map((item) => (
              <details key={item.question} className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-4 text-base font-medium text-lp-fg [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <Plus
                    className="h-5 w-5 shrink-0 text-lp-fg-muted transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </summary>
                <p className="pr-9 pb-5 text-sm leading-relaxed text-lp-fg-muted sm:text-base">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
