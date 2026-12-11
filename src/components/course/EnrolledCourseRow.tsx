import { Link } from 'react-router-dom';
import { Clock, PlayCircle, RotateCcw } from 'lucide-react';
import type { EnrolledCourse } from '../../lib/courses';
import { formatDuration } from '../../lib/format';
import { formatRelative } from '../../lib/date';
import { ButtonLink } from '../ui/Button';
import { ProgressBar } from '../ui/ProgressBar';
import { CategoryThumb, StatusBadge } from './meta';

interface EnrolledCourseRowProps {
  item: EnrolledCourse;
  dueLabel?: string | null;
  compact?: boolean;
}

/** List row for an enrolled course with progress and a primary resume action. */
export function EnrolledCourseRow({ item, dueLabel, compact = false }: EnrolledCourseRowProps) {
  const { course, progress, status, remainingMinutes, enrolment, nextModuleId } = item;
  const actionLabel = status === 'completed' ? 'Review' : status === 'not-started' ? 'Start' : 'Continue';
  const ActionIcon = status === 'completed' ? RotateCcw : PlayCircle;
  const target = `/courses/${course.id}${nextModuleId ? `#${nextModuleId}` : ''}`;

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <CategoryThumb category={course.category} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link to={`/courses/${course.id}`} className="font-medium text-slate-900 hover:text-navy-700 hover:underline">
              {course.title}
            </Link>
            {!compact && <StatusBadge status={status} />}
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600">
            <span>{course.category}</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {status === 'completed' ? `Completed ${formatRelative(enrolment.completedAt ?? enrolment.lastAccessedAt)}` : `${formatDuration(remainingMinutes)} left`}
            </span>
            {dueLabel && <span className="font-medium text-amber-800">{dueLabel}</span>}
          </p>
          <ProgressBar value={progress} label={`${course.title} progress`} showValue className="mt-2" />
        </div>
      </div>
      {/* A minimum-width action column, so progress bars line up whether the button says Start, Continue or Review. */}
      <div className="flex shrink-0 self-start sm:min-w-28 sm:justify-end sm:self-center">
        <ButtonLink
          to={target}
          variant={status === 'completed' ? 'secondary' : 'primary'}
          size="sm"
          aria-label={`${actionLabel} ${course.title}`}
        >
          <ActionIcon className="h-4 w-4" aria-hidden="true" />
          {actionLabel}
        </ButtonLink>
      </div>
    </li>
  );
}
