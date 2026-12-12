import { Moon, Sun } from 'lucide-react';
import { cn } from '../../lib/cn';
import type { LandingTheme } from './theme';

interface ThemeToggleProps {
  theme: LandingTheme;
  onToggle: () => void;
  /** `icon` for the header; `row` shows the action as text, for the mobile menu. */
  variant?: 'icon' | 'row';
}

/** Switches the Landing Page between its light and dark themes. The name always says what it will do. */
export function ThemeToggle({ theme, onToggle, variant = 'icon' }: ThemeToggleProps) {
  const next: LandingTheme = theme === 'dark' ? 'light' : 'dark';
  const label = `Switch to ${next} theme`;
  const Icon = next === 'light' ? Sun : Moon;

  if (variant === 'row') {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-base text-lp-fg transition-colors hover:bg-lp-surface"
      >
        <Icon className="h-5 w-5 text-lp-fg-muted" aria-hidden="true" />
        {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className={cn('flex h-11 w-11 items-center justify-center rounded-lg text-lp-fg-muted transition-colors hover:bg-lp-surface hover:text-lp-fg')}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
