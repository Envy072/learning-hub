import type { CourseCategory, CourseStatus, Difficulty } from '../../types';
import { Badge, type BadgeTone } from '../ui/Badge';
import { CATEGORY_ICON, CATEGORY_TINT } from './categoryStyles';

const STATUS: Record<CourseStatus, { label: string; tone: BadgeTone }> = {
  'not-enrolled': { label: 'Not enrolled', tone: 'neutral' },
  'not-started': { label: 'Not started', tone: 'info' },
  'in-progress': { label: 'In progress', tone: 'navy' },
  completed: { label: 'Completed', tone: 'success' },
};

export function StatusBadge({ status }: { status: CourseStatus }) {
  const { label, tone } = STATUS[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const bars = difficulty === 'Beginner' ? 1 : difficulty === 'Intermediate' ? 2 : 3;
  return (
    <Badge
      tone="neutral"
      icon={
        <span className="inline-flex items-end gap-px" aria-hidden="true">
          {[1, 2, 3].map((b) => (
            <span
              key={b}
              className={b <= bars ? 'bg-slate-600' : 'bg-slate-300'}
              style={{ width: 3, height: 4 + b * 2, borderRadius: 1 }}
            />
          ))}
        </span>
      }
    >
      {difficulty}
    </Badge>
  );
}

export function CategoryThumb({ category, size = 'md' }: { category: CourseCategory; size?: 'sm' | 'md' }) {
  const Icon = CATEGORY_ICON[category];
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg ${CATEGORY_TINT[category]} ${
        size === 'sm' ? 'h-9 w-9' : 'h-11 w-11'
      }`}
      aria-hidden="true"
    >
      <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
    </span>
  );
}
