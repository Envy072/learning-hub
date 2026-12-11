import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Check, Clock, Layers } from 'lucide-react';
import { useFocusRecovery } from '../../hooks/useFocusRecovery';
import type { Course, CourseStatus } from '../../types';
import { getCourseDuration } from '../../data/courses';
import { formatDuration } from '../../lib/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ProgressBar } from '../ui/ProgressBar';
import { StarRatingDisplay } from '../ui/StarRating';
import { CategoryThumb, DifficultyBadge, StatusBadge } from './meta';

interface CourseCardProps {
  course: Course;
  status: CourseStatus;
  progress: number;
  onEnrol?: (courseId: string) => void;
  reason?: string;
}

/** Catalogue card. The title is the primary link; the enrol button is a secondary action. */
export function CourseCard({ course, status, progress, onEnrol, reason }: CourseCardProps) {
  const enrolled = status !== 'not-enrolled';
  const enrolledRef = useRef<HTMLSpanElement>(null);
  const recoverFocus = useFocusRecovery();
  return (
    <article className="relative flex h-full flex-col rounded-card border border-slate-200 bg-white p-5 shadow-card transition-shadow hover:shadow-raised has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-navy-500">
      <div className="flex items-start gap-3">
        <CategoryThumb category={course.category} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-slate-500">{course.category}</p>
          <h3 className="mt-0.5 text-[0.9375rem] leading-snug font-semibold text-slate-900">
            <Link
              to={`/courses/${course.id}`}
              className="after:absolute after:inset-0 after:rounded-card hover:text-navy-700 focus-visible:outline-none"
            >
              {course.title}
            </Link>
          </h3>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-sm text-slate-600">{course.summary}</p>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <DifficultyBadge difficulty={course.difficulty} />
        {course.mandatory && <Badge tone="warning">Mandatory</Badge>}
        {enrolled && <StatusBadge status={status} />}
      </div>

      {reason && (
        <p className="mt-3 rounded-md bg-navy-50 px-2.5 py-1.5 text-xs text-navy-800">
          <span className="font-semibold">Why: </span>
          {reason}
        </p>
      )}

      <div className="mt-auto pt-4">
        {enrolled && status !== 'not-started' && (
          <ProgressBar value={progress} label={`${course.title} progress`} showValue className="mb-3" />
        )}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDuration(getCourseDuration(course))}
            </span>
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              {course.modules.length} modules
            </span>
            <StarRatingDisplay rating={course.rating} />
          </div>
          {onEnrol &&
            (enrolled ? (
              // Focusable (not in the Tab order) so keyboard focus can land here when it replaces the Enrol button.
              <span
                ref={enrolledRef}
                tabIndex={-1}
                className="relative z-10 inline-flex items-center gap-1 rounded text-xs font-semibold text-emerald-700"
              >
                <Check className="h-4 w-4" aria-hidden="true" /> Enrolled
              </span>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                className="relative z-10"
                onClick={() => {
                  recoverFocus(() => enrolledRef.current);
                  onEnrol(course.id);
                }}
                aria-label={`Enrol in ${course.title}`}
              >
                Enrol
              </Button>
            ))}
        </div>
      </div>
    </article>
  );
}
