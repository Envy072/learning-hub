import { cn } from '../../lib/cn';

interface ProgressBarProps {
  value: number;
  label: string;
  showValue?: boolean;
  size?: 'sm' | 'md';
  tone?: 'navy' | 'success' | 'accent';
  className?: string;
}

const TONES = { navy: 'bg-navy-600', success: 'bg-emerald-600', accent: 'bg-accent-500' };

export function ProgressBar({ value, label, showValue = false, size = 'sm', tone, className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const resolvedTone = tone ?? (clamped >= 100 ? 'success' : 'navy');
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn('w-full overflow-hidden rounded-full bg-slate-200', size === 'sm' ? 'h-1.5' : 'h-2.5')}
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-500 ease-out', TONES[resolvedTone])}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showValue && <span className="w-10 shrink-0 text-right text-xs font-semibold text-slate-700 tabular-nums">{clamped}%</span>}
    </div>
  );
}
