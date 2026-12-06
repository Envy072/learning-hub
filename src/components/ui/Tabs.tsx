import { useRef, type KeyboardEvent } from 'react';
import { cn } from '../../lib/cn';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  idPrefix: string;
  className?: string;
  /**
   * Opt-in: on small screens lay tabs out in a two-column grid instead of a single
   * horizontally scrolling row, so every tab stays visible. From `sm` up it is a normal row.
   */
  wrap?: boolean;
}

/**
 * WAI-ARIA tablist with roving tabindex and arrow-key navigation.
 * The associated panel should use id `${idPrefix}-panel` and
 * aria-labelledby `${idPrefix}-tab-${value}`.
 */
export function Tabs<T extends string>({ items, value, onChange, label, idPrefix, className, wrap = false }: TabsProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === 'ArrowRight') next = (index + 1) % items.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    else return;
    event.preventDefault();
    onChange(items[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        wrap
          ? 'grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 sm:flex'
          : 'flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 [scrollbar-width:none]',
        className,
      )}
    >
      {items.map((item, index) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            id={`${idPrefix}-tab-${item.value}`}
            role="tab"
            type="button"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              wrap && 'justify-center',
              selected ? 'bg-white text-navy-900 shadow-card' : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 text-xs tabular-nums',
                  selected ? 'bg-navy-100 text-navy-800' : 'bg-slate-200 text-slate-600',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
