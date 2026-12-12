import { useState, type CSSProperties } from 'react';
import { cn } from '../../../lib/cn';
import { QUESTIONS } from '../content';
import { CardDetailContent, CardDetailFooter } from '../CardDetailContent';
import { DetailCard } from '../DetailCard';
import { LandingDialog } from '../LandingDialog';
import { Container, SplitHeading } from '../primitives';

export function ProblemSection() {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = QUESTIONS.find((q) => q.id === openId);

  return (
    <section id="problem" aria-labelledby="problem-heading" className="scroll-mt-16 bg-lp-bg-alt py-20 sm:py-28">
      <Container>
        <SplitHeading
          id="problem-heading"
          eyebrow="The problem"
          title="Learning tools often hide the answers people need."
          continuation="Learning Hub puts four of them first."
          description="The information usually exists, just not where the decision is made. Each card below is a question an employee should be able to answer at a glance; open one to see how the product answers it."
        />
        {/* Asymmetric: the first question leads at full height, two follow beside it, the fourth spans below. */}
        <ol className="mt-12 grid gap-4 sm:mt-16 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
          {QUESTIONS.map((q, i) => {
            const variant = i === 0 ? 'feature' : i === 3 ? 'wide' : 'default';
            return (
              <li
                key={q.id}
                data-reveal=""
                data-reveal-style={i === 0 ? 'scale' : undefined}
                style={{ '--reveal-index': i } as CSSProperties}
                className={cn(
                  i === 0 && 'md:col-span-2 lg:col-span-7 lg:row-span-2',
                  (i === 1 || i === 2) && 'lg:col-span-5',
                  i === 3 && 'md:col-span-2 lg:col-span-12',
                )}
              >
                <DetailCard
                  variant={variant}
                  title={q.question}
                  summary={q.answer}
                  onOpen={() => setOpenId(q.id)}
                  leading={
                    <span
                      className={cn('font-semibold text-lp-fg tabular-nums', i === 0 ? 'text-5xl tracking-tight sm:text-6xl' : 'text-sm')}
                      aria-hidden="true"
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  }
                />
              </li>
            );
          })}
        </ol>
      </Container>

      <LandingDialog
        open={Boolean(open)}
        onClose={() => setOpenId(null)}
        eyebrow="How Learning Hub answers it"
        title={open?.question ?? ''}
        footer={open && <CardDetailFooter detail={open.detail} />}
      >
        {open && <CardDetailContent detail={open.detail} />}
      </LandingDialog>
    </section>
  );
}
