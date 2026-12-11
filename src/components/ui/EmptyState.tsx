import type { ComponentType, ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface EmptyStateProps {
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>;
  title: string;
  description: ReactNode;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
  /**
   * Heading element for the title. Defaults to h3; use h2 when the empty state is a page's main
   * content, or h1 when it replaces the whole page (e.g. a course that doesn't exist).
   */
  headingLevel?: 'h1' | 'h2' | 'h3';
  /**
   * - `dashed` (default): standalone placeholder with a dashed outline.
   * - `inset`: no outline, for use inside an existing card (avoids a border within a border).
   * - `surface`: solid card surface, for full-page messages such as 404.
   */
  variant?: 'dashed' | 'inset' | 'surface';
}

const VARIANTS = {
  dashed: 'rounded-card border border-dashed border-slate-300 bg-white',
  inset: 'rounded-lg bg-slate-50',
  surface: 'rounded-card border border-slate-200 bg-white shadow-card',
} as const;

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  className,
  headingLevel: Heading = 'h3',
  variant = 'dashed',
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        VARIANTS[variant],
        compact ? 'px-4 py-8' : 'px-6 py-14',
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-navy-50 text-navy-600">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <Heading className="text-base font-semibold text-slate-900">{title}</Heading>
      <p className="mt-1 max-w-sm text-sm text-slate-600">{description}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
