import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import type { EnrolledCourse, LearningStats } from '../../lib/courses';
import type { NextAction } from '../../lib/learningPath';
import { formatDuration, pluralise } from '../../lib/format';
import { ButtonLink } from '../ui/Button';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';

interface LearningOverviewProps {
  stats: LearningStats;
  /** Minutes left across courses that are in progress. */
  inProgressMinutesLeft: number;
}

/**
 * Level 1 of the dashboard: overall progress is the single dominant figure, with three
 * supporting counts underneath that share one typographic style.
 */
export function LearningOverview({ stats, inProgressMinutesLeft }: LearningOverviewProps) {
  const hasEnrolments = stats.enrolled > 0;
  return (
    <Card as="section" aria-labelledby="statistics-heading" className="flex flex-col sm:p-6">
      <h2 id="statistics-heading" className="text-base font-semibold text-slate-900">
        Learning statistics
      </h2>

      <div className="mt-4 mb-5">
        <p className="text-sm font-medium text-slate-600">Overall progress</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-5xl leading-none font-semibold tracking-tight text-slate-900 tabular-nums">{stats.overallProgress}%</p>
          <p className="text-sm text-slate-600">
            {hasEnrolments
              ? `average completion across ${pluralise(stats.enrolled, 'enrolled course')}`
              : 'Enrol in a course to start tracking progress'}
          </p>
        </div>
        <ProgressBar value={stats.overallProgress} label="Overall learning progress" size="md" className="mt-4" />
        {hasEnrolments && (
          <p className="mt-2 text-xs text-slate-500 tabular-nums">{formatDuration(stats.minutesCompleted)} of learning completed</p>
        )}
      </div>

      <dl className="mt-auto grid grid-cols-3 border-t border-slate-200 pt-4">
        <Kpi label="Enrolled courses" value={stats.enrolled} hint={stats.notStarted ? `${stats.notStarted} not started` : undefined} />
        <Kpi
          label="In progress"
          value={stats.inProgress}
          hint={stats.inProgress ? `${formatDuration(inProgressMinutesLeft)} left` : undefined}
          divided
        />
        <Kpi label="Completed" value={stats.completed} hint={hasEnrolments ? `of ${stats.enrolled} enrolled` : undefined} divided />
      </dl>
    </Card>
  );
}

function Kpi({ label, value, hint, divided = false }: { label: string; value: number; hint?: ReactNode; divided?: boolean }) {
  return (
    <div className={divided ? 'border-l border-slate-200 pl-3 sm:pl-5' : 'pr-3 sm:pr-5'}>
      {/* Below sm the three columns are narrow, so labels reserve two lines and the values stay aligned. */}
      <dt className="min-h-10 text-xs/5 font-medium text-slate-600 sm:min-h-0 sm:text-sm">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</dd>
      {hint && <dd className="mt-0.5 text-xs text-slate-500 tabular-nums">{hint}</dd>}
    </div>
  );
}

interface NextStepCardProps {
  nextAction: NextAction | null;
  /** The enrolment behind the recommended course, if the user is already enrolled. */
  enrolled?: EnrolledCourse;
  dueLabel?: string | null;
  pathTitle: string;
}

/** Level 2: the one recommended action, with the reason it was chosen. The only dark block on the page. */
export function NextStepCard({ nextAction, enrolled, dueLabel, pathTitle }: NextStepCardProps) {
  return (
    <section
      aria-labelledby="next-step-heading"
      className="dark-surface flex flex-col rounded-card bg-navy-900 p-5 text-white shadow-card sm:p-6"
    >
      <h2 id="next-step-heading" className="text-xs font-semibold tracking-wide text-accent-400 uppercase">
        Recommended next step
      </h2>
      {nextAction ? (
        <>
          <p className="mt-3 text-lg leading-snug font-semibold text-balance">{nextAction.course.title}</p>
          <p className="mt-1 text-sm text-navy-200">
            Next course in your current milestone, <span className="font-medium text-white">{nextAction.milestone.title}</span>
          </p>
          {/* Progress as text: the shared progress bar's light track reads as inverted on this dark surface. */}
          {(enrolled?.status === 'in-progress' || dueLabel) && (
            <p className="mt-3 text-sm text-navy-100 tabular-nums">
              {[
                enrolled?.status === 'in-progress' && `${enrolled.progress}% complete`,
                enrolled?.status === 'in-progress' && `${formatDuration(enrolled.remainingMinutes)} left`,
                dueLabel,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          <div className="mt-auto pt-5">
            <ButtonLink to={`/courses/${nextAction.course.id}`} variant="accent">
              {nextAction.action === 'continue' ? 'Continue course' : nextAction.action === 'start' ? 'Start course' : 'View course'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 text-lg leading-snug font-semibold">You’ve completed every milestone</p>
          <p className="mt-1 text-sm text-navy-200">{pathTitle} is complete. Explore the catalogue to keep growing.</p>
          <div className="mt-auto pt-5">
            <ButtonLink to="/catalogue" variant="accent">
              Explore the catalogue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </>
      )}
    </section>
  );
}
