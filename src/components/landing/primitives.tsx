import type { CSSProperties, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { cn } from '../../lib/cn';

/*
 * Landing Page primitives. Colours come from the Landing theme tokens
 * (`lp-*`), so every primitive follows the light and dark themes. Kept separate from the app's
 * navy/amber components so the internal application is unaffected.
 */

type CtaVariant = 'primary' | 'secondary';
type CtaSize = 'md' | 'lg';

const CTA_VARIANTS: Record<CtaVariant, string> = {
  // Action colour on both themes (contrast checked in the theme test).
  primary: 'bg-lp-primary text-lp-on-primary hover:bg-lp-primary-hover',
  secondary: 'border border-lp-border-strong text-lp-fg hover:border-lp-fg-subtle hover:bg-lp-surface',
};

const CTA_SIZES: Record<CtaSize, string> = {
  md: 'h-10 px-3.5 text-sm gap-2 sm:px-4',
  lg: 'h-12 px-5 text-base gap-2',
};

function ctaClasses(variant: CtaVariant = 'primary', size: CtaSize = 'lg', className?: string): string {
  return cn(
    'group/cta inline-flex shrink-0 items-center justify-center rounded-lg font-semibold whitespace-nowrap',
    'transition-[background-color,border-color,color,transform,box-shadow] duration-150 hover:-translate-y-px hover:shadow-[0_8px_20px_-10px_var(--lp-primary)] active:translate-y-px motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0',
    CTA_VARIANTS[variant],
    CTA_SIZES[size],
    className,
  );
}

/** An arrow that nudges forward on hover (not with reduced motion). */
export function CtaArrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('h-5 w-5 transition-transform duration-200 group-hover/cta:translate-x-0.5 motion-reduce:transition-none', className)}
    >
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
    </svg>
  );
}

interface CtaLinkProps extends Omit<LinkProps, 'className'> {
  variant?: CtaVariant;
  size?: CtaSize;
  className?: string;
}

/** Router link styled as a landing call to action. */
export function CtaLink({ variant, size, className, ...rest }: CtaLinkProps) {
  return <Link className={ctaClasses(variant, size, className)} {...rest} />;
}

/** In-page anchor styled as a landing call to action. */
export function CtaAnchor({
  variant,
  size,
  className,
  ...rest
}: { variant?: CtaVariant; size?: CtaSize; className?: string; href: string; children: ReactNode; onClick?: () => void }) {
  return <a className={ctaClasses(variant, size, className)} {...rest} />;
}

/** Brand mark and wordmark, in the theme's foreground colour with the accent on the mark. */
export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5 text-lp-fg">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-lp-border-strong text-lp-accent" aria-hidden="true">
        <GraduationCap className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} />
      </span>
      <span className="font-display text-base font-semibold tracking-tight whitespace-nowrap">Learning Hub</span>
    </span>
  );
}

/** Content width and side padding shared by every section. */
export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-[88rem] px-5 sm:px-8 lg:px-12', className)}>{children}</div>;
}

interface SectionHeadingProps {
  id: string;
  eyebrow: string;
  title: ReactNode;
  /** A muted second sentence, set at the same size as the title (a two-tone heading). */
  continuation?: ReactNode;
  description?: ReactNode;
}

function HeadingText({ id, title, continuation, className }: { id: string; title: ReactNode; continuation?: ReactNode; className?: string }) {
  return (
    <h2
      id={id}
      className={cn('mt-3 font-display text-3xl font-semibold tracking-[-0.02em] text-balance text-lp-fg sm:text-4xl lg:text-[2.5rem] lg:leading-[1.12]', className)}
    >
      {title}
      {continuation && (
        <>
          {' '}
          <span className="text-lp-fg-muted">{continuation}</span>
        </>
      )}
    </h2>
  );
}

/** Eyebrow, h2 and supporting text, revealed together as one group on scroll. */
export function SectionHeading({ id, eyebrow, title, continuation, description }: SectionHeadingProps) {
  return (
    <div className="max-w-2xl" data-reveal="">
      <p className="text-sm font-semibold text-lp-accent">{eyebrow}</p>
      <HeadingText id={id} title={title} continuation={continuation} />
      {description && <p className="mt-4 text-base leading-relaxed text-pretty text-lp-fg-muted sm:text-lg">{description}</p>}
    </div>
  );
}

/**
 * A split section header: the two-tone heading on the left and the supporting text on the right from
 * `lg`, stacked below. The two halves reveal from opposite sides.
 */
export function SplitHeading({ id, eyebrow, title, continuation, description }: SectionHeadingProps) {
  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-12">
      <div className="lg:col-span-7" data-reveal="" data-reveal-style="left">
        <p className="text-sm font-semibold text-lp-accent">{eyebrow}</p>
        <HeadingText id={id} title={title} continuation={continuation} />
      </div>
      {description && (
        <p
          data-reveal=""
          data-reveal-style="right"
          style={{ '--reveal-index': 1 } as CSSProperties}
          className="max-w-xl text-base leading-relaxed text-pretty text-lp-fg-muted sm:text-lg lg:col-span-5 lg:pb-1"
        >
          {description}
        </p>
      )}
    </div>
  );
}

interface ScreenshotProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority?: boolean;
  /** Optional phone-sized capture, served below the `sm` breakpoint instead of the desktop image. */
  mobile?: { src: string; width: number; height: number };
  className?: string;
}

/** A real application screenshot in a quiet frame. Fixed dimensions prevent layout shift while it loads. */
export function Screenshot({ src, alt, width, height, priority = false, mobile, className }: ScreenshotProps) {
  return (
    <div className={cn('overflow-hidden rounded-xl border border-lp-border bg-lp-surface p-1.5 shadow-[var(--lp-shadow)]', className)}>
      {/* With a mobile capture, <picture> lets each device download only the image it shows. */}
      <picture>
        {mobile && <source media="(max-width: 639px)" srcSet={mobile.src} width={mobile.width} height={mobile.height} />}
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          className="block h-auto w-full rounded-lg"
        />
      </picture>
    </div>
  );
}
