import type { ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { cn } from '../../lib/cn';

/*
 * Landing Page primitives in the Graphite identity. Kept separate from the app's navy/amber
 * components so the internal application is unaffected.
 */

type CtaVariant = 'primary' | 'secondary-dark' | 'secondary-light';
type CtaSize = 'md' | 'lg';

const CTA_VARIANTS: Record<CtaVariant, string> = {
  // Graphite text on orange: 6.2:1. White on orange would fail AA (3.1:1).
  primary: 'bg-ignition-500 text-graphite-950 hover:bg-ignition-400 active:bg-ignition-600',
  'secondary-dark': 'border border-graphite-600 text-sand-100 hover:border-graphite-400 hover:bg-graphite-800',
  'secondary-light': 'border border-graphite-900/20 text-graphite-900 hover:border-graphite-900/40 hover:bg-sand-100',
};

const CTA_SIZES: Record<CtaSize, string> = {
  md: 'h-10 px-3.5 text-sm gap-2 sm:px-4',
  lg: 'h-12 px-5 text-base gap-2',
};

function ctaClasses(variant: CtaVariant = 'primary', size: CtaSize = 'lg', className?: string): string {
  return cn(
    'inline-flex shrink-0 items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-colors',
    CTA_VARIANTS[variant],
    CTA_SIZES[size],
    className,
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
}: { variant?: CtaVariant; size?: CtaSize; className?: string; href: string; children: ReactNode }) {
  return <a className={ctaClasses(variant, size, className)} {...rest} />;
}

/** Brand mark and wordmark. */
export function Wordmark({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ignition-500 text-graphite-950" aria-hidden="true">
        <GraduationCap className="h-[1.125rem] w-[1.125rem]" />
      </span>
      <span className={cn('text-[0.9375rem] font-semibold tracking-tight whitespace-nowrap', tone === 'dark' ? 'text-sand-50' : 'text-graphite-900')}>
        Learning Hub
      </span>
    </span>
  );
}

/** Content width and side padding shared by every section. */
export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-6xl px-5 sm:px-8', className)}>{children}</div>;
}

interface SectionHeadingProps {
  id: string;
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  tone?: 'light' | 'dark';
  align?: 'left' | 'center';
}

/** Eyebrow, h2 and supporting text. Orange eyebrows only appear on graphite, where they meet AA contrast. */
export function SectionHeading({ id, eyebrow, title, description, tone = 'light', align = 'left' }: SectionHeadingProps) {
  const dark = tone === 'dark';
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
      <p className={cn('text-sm font-semibold', dark ? 'text-ignition-500' : 'text-ignition-700')}>{eyebrow}</p>
      <h2 id={id} className={cn('mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl', dark ? 'text-sand-50' : 'text-graphite-900')}>
        {title}
      </h2>
      {description && (
        <p className={cn('mt-4 text-base leading-relaxed text-pretty sm:text-lg', dark ? 'text-graphite-300' : 'text-graphite-600')}>{description}</p>
      )}
    </div>
  );
}

interface ScreenshotProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  tone?: 'light' | 'dark';
  priority?: boolean;
  /** Optional phone-sized capture, served below the `sm` breakpoint instead of the desktop image. */
  mobile?: { src: string; width: number; height: number };
  className?: string;
}

/** A real application screenshot in a quiet frame. Fixed dimensions prevent layout shift while it loads. */
export function Screenshot({ src, alt, width, height, tone = 'light', priority = false, mobile, className }: ScreenshotProps) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl p-1.5 ring-1',
        tone === 'dark' ? 'bg-graphite-800 ring-graphite-700' : 'bg-sand-50 shadow-[0_1px_2px_rgb(23_24_27/0.06),0_12px_32px_-12px_rgb(23_24_27/0.18)] ring-sand-300',
        className,
      )}
    >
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
