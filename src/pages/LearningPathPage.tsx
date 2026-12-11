import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Flag, Lock, PlayCircle, Target } from 'lucide-react';
import { useAppState } from '../hooks/useAppState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useEnrolWithFeedback } from '../hooks/useEnrolWithFeedback';
import { useFocusRecovery } from '../hooks/useFocusRecovery';
import { LEARNING_PATH } from '../data/learningPath';
import { getMilestoneProgress, getNextAction, getPathProgress, type MilestoneProgress } from '../lib/learningPath';
import { getStatus } from '../lib/courses';
import { cn } from '../lib/cn';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { CategoryThumb, StatusBadge } from '../components/course/meta';
import type { Enrolment } from '../types';

export default function LearningPathPage() {
  useDocumentTitle('Learning Path');
  const { state } = useAppState();
  const enrolWithFeedback = useEnrolWithFeedback();
  const milestones = useMemo(() => getMilestoneProgress(LEARNING_PATH, state.enrolments), [state.enrolments]);
  const next = getNextAction(LEARNING_PATH, state.enrolments);
  const overall = getPathProgress(LEARNING_PATH, state.enrolments);
  const completedMilestones = milestones.filter((m) => m.state === 'completed').length;
  const byCourse = new Map(state.enrolments.map((e) => [e.courseId, e]));
  const recoverFocus = useFocusRecovery();
  const nextActionRef = useRef<HTMLDivElement>(null);
  const milestonesRef = useRef<HTMLOListElement>(null);

  // Enrolling replaces the Enrol button, so keep keyboard focus next to where it was.
  const enrolFromNextAction = (courseId: string) => {
    recoverFocus(() => nextActionRef.current?.querySelector<HTMLElement>('a[href], button'));
    enrolWithFeedback(courseId);
  };
  const enrolFromMilestone = (courseId: string) => {
    recoverFocus(() => milestonesRef.current?.querySelector<HTMLElement>(`[data-course-link="${courseId}"]`));
    enrolWithFeedback(courseId);
  };

  return (
    <div>
      <PageHeader title="Learning Path" description={LEARNING_PATH.description} eyebrow={<Badge tone="navy">Target role: {LEARNING_PATH.targetRole}</Badge>} />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">{LEARNING_PATH.title}</h2>
          <div className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-3">
            <div>
              <p className="text-3xl font-semibold text-slate-900 tabular-nums">{overall}%</p>
              <p className="text-xs text-slate-500">Path complete</p>
            </div>
            <div>
              <p className="text-3xl font-semibold text-slate-900 tabular-nums">
                {completedMilestones}
                <span className="text-lg text-slate-400">/{milestones.length}</span>
              </p>
              <p className="text-xs text-slate-500">Milestones achieved</p>
            </div>
          </div>
          <ProgressBar value={overall} label="Learning path progress" size="md" className="mt-4" />
        </Card>

        <Card ref={nextActionRef} className="border-navy-200 bg-navy-50/60">
          <div className="flex items-center gap-2 text-navy-800">
            <Target className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Next recommended action</h2>
          </div>
          {next ? (
            <>
              <p className="mt-2 font-medium text-slate-900">
                {next.action === 'continue' ? 'Continue' : next.action === 'start' ? 'Start' : 'Enrol in'} {next.course.title}
              </p>
              <p className="mt-0.5 text-sm text-slate-600">
                Completing it moves you closer to finishing <span className="font-medium">{next.milestone.title}</span>.
              </p>
              {next.action === 'enrol' ? (
                <Button size="sm" className="mt-3" onClick={() => enrolFromNextAction(next.course.id)}>
                  Enrol now
                </Button>
              ) : (
                <ButtonLink to={`/courses/${next.course.id}`} size="sm" className="mt-3">
                  Go to course <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-700">You’ve completed every milestone. Speak to your manager about your next development step.</p>
          )}
        </Card>
      </div>

      <section aria-labelledby="milestones-heading">
        <h2 id="milestones-heading" className="mb-4 text-base font-semibold text-slate-900">
          Milestones
        </h2>
        <ol ref={milestonesRef} className="relative space-y-4">
          {milestones.map((m, index) => (
            <MilestoneCard key={m.milestone.id} item={m} index={index} isLast={index === milestones.length - 1} byCourse={byCourse} onEnrol={enrolFromMilestone} />
          ))}
        </ol>
      </section>
    </div>
  );
}

interface MilestoneCardProps {
  item: MilestoneProgress;
  index: number;
  isLast: boolean;
  byCourse: Map<string, Enrolment>;
  onEnrol: (courseId: string) => void;
}

function MilestoneCard({ item, index, isLast, byCourse, onEnrol }: MilestoneCardProps) {
  const { milestone, state, courses, completedCount, progress } = item;
  const locked = state === 'locked';
  const StateIcon = state === 'completed' ? CheckCircle2 : locked ? Lock : index === 0 ? Flag : PlayCircle;
  const stateLabel = state === 'completed' ? 'Completed' : locked ? 'Locked' : 'In progress';

  return (
    <li className="relative flex gap-4">
      <div className="flex flex-col items-center">
        <span
          className={cn(
            'z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-4 ring-slate-50',
            state === 'completed' && 'bg-emerald-600 text-white',
            state === 'current' && 'bg-navy-800 text-white',
            locked && 'bg-slate-200 text-slate-500',
          )}
          aria-hidden="true"
        >
          <StateIcon className="h-5 w-5" />
        </span>
        {!isLast && <span className={cn('w-0.5 flex-1', state === 'completed' ? 'bg-emerald-300' : 'bg-slate-200')} aria-hidden="true" />}
      </div>

      <Card className={cn('mb-1 min-w-0 flex-1', state === 'current' && 'border-navy-300 ring-1 ring-navy-200', locked && 'bg-slate-50/80')}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              Milestone {index + 1} · {milestone.skillCategory}
            </p>
            <h3 className={cn('text-base font-semibold', locked ? 'text-slate-600' : 'text-slate-900')}>{milestone.title}</h3>
          </div>
          <Badge tone={state === 'completed' ? 'success' : locked ? 'neutral' : 'navy'} icon={locked ? <Lock className="h-3 w-3" aria-hidden="true" /> : undefined}>
            {stateLabel}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-slate-600">{milestone.description}</p>
        {locked ? (
          <p className="mt-3 text-sm text-slate-500">Complete the previous milestone to unlock this one. You can still preview its courses.</p>
        ) : (
          <div className="mt-3 flex items-center gap-3">
            <ProgressBar value={progress} label={`${milestone.title} progress`} className="flex-1" />
            <span className="text-xs font-medium text-slate-600 tabular-nums">
              {completedCount}/{courses.length} courses
            </span>
          </div>
        )}

        <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
          {courses.map((course) => {
            const status = getStatus(course, byCourse.get(course.id));
            return (
              <li key={course.id} className="flex flex-col gap-2 py-3 last:pb-0 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <CategoryThumb category={course.category} size="sm" />
                  <Link to={`/courses/${course.id}`} data-course-link={course.id} className="min-w-0 text-sm font-medium text-slate-900 hover:text-navy-700 hover:underline">
                    {course.title}
                  </Link>
                </div>
                <div className="flex items-center gap-2 pl-12 sm:pl-0">
                  <StatusBadge status={status} />
                  {status === 'not-enrolled' && !locked && (
                    <Button size="sm" variant="secondary" onClick={() => onEnrol(course.id)} aria-label={`Enrol in ${course.title}`}>
                      Enrol
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </li>
  );
}
