import { useRef, type KeyboardEvent } from 'react';
import { Star } from 'lucide-react';
import { cn } from '../../lib/cn';

interface StarRatingInputProps {
  value: number;
  onChange: (value: number) => void;
  labelledBy: string;
  invalid?: boolean;
  /** Id(s) of elements describing the group, e.g. its validation message. */
  describedBy?: string;
}

const LABELS = ['Very poor', 'Poor', 'Okay', 'Good', 'Excellent'];

/** Radio-group star rating with arrow-key support. */
export function StarRatingInput({ value, onChange, labelledBy, invalid, describedBy }: StarRatingInputProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, rating: number) {
    let next: number;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.min(5, rating + 1);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(1, rating - 1);
    else return;
    event.preventDefault();
    onChange(next);
    refs.current[next - 1]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      className="flex items-center gap-1"
    >
      {[1, 2, 3, 4, 5].map((rating) => {
        const active = rating <= value;
        const checked = rating === value;
        return (
          <button
            key={rating}
            ref={(el) => {
              refs.current[rating - 1] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${rating} star${rating === 1 ? '' : 's'} – ${LABELS[rating - 1]}`}
            tabIndex={checked || (value === 0 && rating === 1) ? 0 : -1}
            onClick={() => onChange(rating)}
            onKeyDown={(e) => handleKeyDown(e, value === 0 ? 0 : rating)}
            className="rounded-md p-1 transition-transform hover:scale-110"
          >
            <Star
              className={cn('h-7 w-7', active ? 'fill-accent-500 text-accent-500' : 'text-slate-300')}
              aria-hidden="true"
            />
          </button>
        );
      })}
      <span className="ml-2 text-sm text-slate-600" aria-hidden="true">
        {value > 0 ? LABELS[value - 1] : 'Select a rating'}
      </span>
    </div>
  );
}

export function StarRatingDisplay({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
      <Star className="h-3.5 w-3.5 fill-accent-500 text-accent-500" aria-hidden="true" />
      <span>
        {rating.toFixed(1)}
        <span className="sr-only"> out of 5</span>
      </span>
    </span>
  );
}
