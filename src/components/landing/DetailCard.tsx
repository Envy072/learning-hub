import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { CtaArrow } from './primitives';

interface DetailCardProps {
  title: string;
  summary: string;
  /** Number or icon shown above (or beside) the title. */
  leading: ReactNode;
  onOpen: () => void;
  /**
   * - `default`: a compact card;
   * - `feature`: a large card that fills a tall grid cell;
   * - `wide`: a full-width card, title and summary side by side from `lg`;
   * - `row`: no card at all, an editorial row divided by a rule (used where cards would repeat a pattern).
   */
  variant?: 'default' | 'feature' | 'wide' | 'row';
}

const FRAME = {
  default: 'rounded-2xl border border-lp-border bg-lp-surface p-6',
  feature: 'rounded-2xl border border-lp-border bg-lp-surface p-6 sm:p-8 lg:p-10',
  wide: 'rounded-2xl border border-lp-border bg-lp-surface p-6 sm:p-8 lg:grid lg:grid-cols-12 lg:gap-x-10',
  row: 'border-t border-lp-border py-8 pr-12 sm:grid sm:grid-cols-[2.75rem_minmax(0,1fr)] sm:gap-x-6 lg:py-10',
};

const TITLE = {
  default: 'mt-4 text-lg leading-snug',
  feature: 'mt-6 text-2xl leading-tight tracking-tight sm:text-3xl lg:mt-auto lg:pt-16 lg:text-[2.25rem] lg:leading-[1.1]',
  wide: 'mt-4 text-xl leading-snug tracking-tight lg:col-span-5 lg:text-2xl',
  row: 'mt-4 text-xl leading-snug tracking-tight sm:mt-0 lg:text-2xl',
};

/**
 * A card that opens a dialog with more detail. The real control is the "Learn more" button; its
 * pseudo-element stretches over the card, so the whole card is clickable while the semantics stay a
 * single, clearly named button.
 */
export function DetailCard({ title, summary, leading, onOpen, variant = 'default' }: DetailCardProps) {
  const card = variant !== 'row';
  const button = (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onOpen}
      className={cn(
        'group/cta inline-flex min-h-11 items-end gap-1.5 self-start pt-5 text-sm font-semibold text-lp-fg after:absolute after:inset-0 after:content-[\'\'] focus-visible:outline-none',
        card ? 'after:rounded-2xl' : 'after:-inset-x-3',
        card && variant !== 'feature' && 'mt-auto',
      )}
    >
      Learn more<span className="sr-only">: {title}</span>
      <CtaArrow className="h-4 w-4" />
    </button>
  );

  // The corner indicator fills with the accent while the card is hovered or its button is focused.
  const corner = (
    <span
      className={cn(
        'lp-corner absolute flex h-8 w-8 items-center justify-center rounded-lg border border-lp-border-strong text-lp-fg-muted',
        card ? 'top-4 right-4 sm:top-5 sm:right-5' : 'top-8 right-0 lg:top-10',
      )}
      aria-hidden="true"
    >
      <ArrowUpRight className="h-4 w-4" />
    </span>
  );

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col transition-[border-color,box-shadow,transform] duration-200 ease-out has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-lp-focus motion-reduce:transition-none',
        FRAME[variant],
        card
          ? 'hover:-translate-y-0.5 hover:border-lp-border-strong hover:shadow-[var(--lp-shadow)] motion-reduce:hover:translate-y-0'
          : 'hover:border-lp-fg has-[button:focus-visible]:rounded-lg',
      )}
    >
      {corner}
      {variant === 'wide' ? (
        <>
          <div className="lg:col-span-12">{leading}</div>
          <h3 className={cn('font-display font-semibold text-lp-fg', TITLE.wide)}>{title}</h3>
          <div className="flex flex-col lg:col-span-6 lg:col-start-7 lg:mt-4">
            <p className="mt-2 text-base leading-relaxed text-lp-fg-muted lg:mt-0">{summary}</p>
            {button}
          </div>
        </>
      ) : variant === 'row' ? (
        <>
          <div className="pt-1">{leading}</div>
          <div className="flex flex-col">
            <h3 className={cn('font-display font-semibold text-lp-fg', TITLE.row)}>{title}</h3>
            <p className="mt-3 max-w-[40rem] text-base leading-relaxed text-lp-fg-muted">{summary}</p>
            {button}
          </div>
        </>
      ) : (
        <>
          {leading}
          <h3 className={cn('font-display font-semibold text-lp-fg', TITLE[variant])}>{title}</h3>
          <p className={cn('mt-2 leading-relaxed text-lp-fg-muted', variant === 'feature' ? 'max-w-xl text-base sm:text-lg' : 'text-sm')}>{summary}</p>
          {button}
        </>
      )}
    </article>
  );
}
