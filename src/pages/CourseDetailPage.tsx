import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useOutletContext, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Layers,
  MessageSquarePlus,
  PlayCircle,
  RotateCcw,
  SearchX,
  Star,
  UserRound,
} from 'lucide-react';
import { useAppState } from '../hooks/useAppState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useEnrolWithFeedback } from '../hooks/useEnrolWithFeedback';
import { useFocusRecovery } from '../hooks/useFocusRecovery';
import { useToast } from '../hooks/useToast';
import { getCourse, getCourseDuration } from '../data/courses';
import { daysUntil, getCourseDueDate, getNextModuleId, getProgress, getRemainingMinutes, getStatus } from '../lib/courses';
import { getCalendarEvents } from '../lib/calendar';
import { describeDueIn, formatDate } from '../lib/date';
import { formatDuration } from '../lib/format';
import { cn } from '../lib/cn';
import type { LayoutOutletContext } from '../components/layout/AppLayout';
import { Button, ButtonLink } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { CategoryThumb, DifficultyBadge, StatusBadge } from '../components/course/meta';

export default function CourseDetailPage() {
  const { courseId = '' } = useParams();
  const course = getCourse(courseId);
  useDocumentTitle(course?.title ?? 'Course not found');
  const { state, toggleModule, unenrol, resetCourse, touchCourse } = useAppState();
  const enrolWithFeedback = useEnrolWithFeedback();
  const { notify } = useToast();
  const { openFeedback } = useOutletContext<LayoutOutletContext>();
  const location = useLocation();
  const [confirm, setConfirm] = useState<'unenrol' | 'reset' | null>(null);
  const recoverFocus = useFocusRecovery();
  const enrolButtonRef = useRef<HTMLButtonElement>(null);
  const nextModuleButtonRef = useRef<HTMLButtonElement>(null);
  const completedRef = useRef<HTMLDivElement>(null);
  // Enrolling, finishing the last module, resetting and unenrolling each swap the progress card's
  // primary control for another; keep keyboard focus on whichever one is now shown.
  const keepFocusInProgressCard = () =>
    recoverFocus(() => enrolButtonRef.current ?? nextModuleButtonRef.current ?? completedRef.current);

  const enrolment = state.enrolments.find((e) => e.courseId === courseId);

  // Record "last accessed" when an enrolled course is opened.
  const isEnrolled = Boolean(enrolment);
  useEffect(() => {
    if (isEnrolled) touchCourse(courseId);
  }, [courseId, isEnrolled, touchCourse]);

  // Scroll to a module when linked with #moduleId (e.g. from a "Continue" button).
  useEffect(() => {
    if (!location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el) {
      el.scrollIntoView({ block: 'center' });
      el.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    }
  }, [location.hash, courseId]);

  if (!course) {
    return (
      <EmptyState
        headingLevel="h1"
        icon={SearchX}
        title="Course not found"
        description="This course doesn’t exist or is no longer available in the catalogue."
        action={<ButtonLink to="/catalogue">Back to the catalogue</ButtonLink>}
      />
    );
  }

  const status = getStatus(course, enrolment);
  const progress = getProgress(course, enrolment);
  const remaining = getRemainingMinutes(course, enrolment);
  const nextModuleId = getNextModuleId(course, enrolment);
  const done = new Set(enrolment?.completedModuleIds ?? []);
  const due = getCourseDueDate(course, state.seededAt);
  const relatedEvents = getCalendarEvents(state.seededAt, state.enrolments).filter((e) => e.courseId === course.id && e.type !== 'deadline');

  function handleToggle(moduleId: string, title: string) {
    if (!enrolment) {
      notify({ tone: 'info', title: 'Enrol to track progress', description: 'You need to enrol before you can complete modules.' });
      return;
    }
    const wasDone = done.has(moduleId);
    keepFocusInProgressCard();
    toggleModule(course!.id, moduleId, !wasDone);
    const willComplete = !wasDone && done.size + 1 === course!.modules.length;
    if (willComplete) {
      notify({ tone: 'success', title: 'Course completed!', description: `Great work finishing ${course!.title}.` });
    } else if (!wasDone) {
      notify({ tone: 'success', title: 'Module completed', description: title });
    }
  }

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-4">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-slate-600">
          <li>
            <Link to="/catalogue" className="inline-flex items-center gap-1 hover:text-navy-700 hover:underline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Course Catalogue
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </li>
          <li aria-current="page" className="truncate font-medium text-slate-900">
            {course.title}
          </li>
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Grid order gives phones: summary → progress/action → modules → feedback. */}
        <div className="lg:col-span-2">
          <Card>
            <div className="flex items-start gap-4">
              <CategoryThumb category={course.category} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-500">{course.category}</p>
                <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{course.title}</h1>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <StatusBadge status={status} />
              <DifficultyBadge difficulty={course.difficulty} />
              {course.mandatory && <Badge tone="warning">Mandatory</Badge>}
            </div>
            <p className="mt-4 text-slate-700">{course.description}</p>
            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4">
              <Meta icon={Clock} label="Duration" value={formatDuration(getCourseDuration(course))} />
              <Meta icon={Layers} label="Modules" value={String(course.modules.length)} />
              <Meta icon={UserRound} label="Instructor" value={course.instructor} />
              <div>
                <dt className="text-xs text-slate-500">Rating</dt>
                {/* Same type scale as the neighbouring details (the compact StarRatingDisplay is for course cards). */}
                <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-slate-900">
                  <Star className="h-4 w-4 fill-accent-500 text-accent-500" aria-hidden="true" />
                  {course.rating.toFixed(1)}
                  <span className="sr-only"> out of 5</span>
                </dd>
              </div>
            </dl>
            <div className="mt-5">
              <h2 className="text-sm font-semibold text-slate-900">Skills you’ll build</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {course.skills.map((skill) => (
                  <li key={skill}>
                    <Badge tone="navy">{skill}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

        </div>

        <div className="space-y-6 lg:col-start-3 lg:row-span-2 lg:row-start-1">
          <Card as="section" aria-label="Your progress">
            {!enrolment ? (
              <>
                <h2 className="text-base font-semibold text-slate-900">Start this course</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Enrol to add it to My Learning and track your progress module by module.
                </p>
                <Button
                  ref={enrolButtonRef}
                  className="mt-4 w-full"
                  size="lg"
                  onClick={() => {
                    keepFocusInProgressCard();
                    enrolWithFeedback(course.id);
                  }}
                >
                  Enrol now
                </Button>
              </>
            ) : (
              <>
                <h2 className="text-base font-semibold text-slate-900">Your progress</h2>
                <p className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">{progress}%</p>
                <ProgressBar value={progress} label={`${course.title} progress`} size="md" className="mt-2" />
                {status === 'completed' ? (
                  <div ref={completedRef} tabIndex={-1} className="mt-4 flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                    <Award className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <p>
                      Completed on {formatDate(enrolment.completedAt ?? enrolment.lastAccessedAt)}. Well done!
                    </p>
                  </div>
                ) : (
                  nextModuleId && (
                    <Button
                      ref={nextModuleButtonRef}
                      className="mt-4 w-full"
                      size="lg"
                      onClick={() => {
                        const m = course.modules.find((x) => x.id === nextModuleId);
                        if (m) handleToggle(m.id, m.title);
                      }}
                    >
                      <PlayCircle className="h-5 w-5" aria-hidden="true" />
                      {status === 'not-started' ? 'Start: complete module 1' : 'Complete next module'}
                    </Button>
                  )
                )}
                <p className="mt-3 text-xs text-slate-500">Enrolled {formatDate(enrolment.enrolledAt)}</p>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {done.size > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => setConfirm('reset')}>
                      <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset progress
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" className="text-red-700 hover:bg-red-50" onClick={() => setConfirm('unenrol')}>
                    Unenrol
                  </Button>
                </div>
              </>
            )}

            {due && status !== 'completed' && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <p>
                  <span className="font-semibold">{describeDueIn(daysUntil(due))}</span> — mandatory deadline {formatDate(due)}.
                </p>
              </div>
            )}
          </Card>

          {relatedEvents.length > 0 && (
            <Card as="section" aria-labelledby="sessions-heading">
              <CardHeader id="sessions-heading" title="Related sessions" as="h2" />
              <ul className="space-y-3">
                {relatedEvents.map((event) => (
                  <li key={event.id} className="flex gap-3 text-sm">
                    <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" aria-hidden="true" />
                    <div>
                      <Link to={`/calendar?date=${event.date}&event=${event.id}`} className="font-medium text-slate-900 hover:text-navy-700 hover:underline">
                        {event.title}
                      </Link>
                      <p className="text-xs text-slate-600">
                        {formatDate(event.date, { weekday: 'short', day: 'numeric', month: 'short' })}
                        {event.startTime && ` · ${event.startTime}–${event.endTime}`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}

        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card as="section" aria-labelledby="modules-heading">
            <CardHeader
              id="modules-heading"
              title="Course content"
              description={
                enrolment
                  ? `${done.size} of ${course.modules.length} modules complete · ${formatDuration(remaining)} remaining`
                  : `${course.modules.length} modules · enrol to start tracking your progress`
              }
            />
            <ol className="space-y-2">
              {course.modules.map((module, index) => {
                const complete = done.has(module.id);
                const isNext = enrolment && module.id === nextModuleId;
                return (
                  <li
                    key={module.id}
                    id={module.id}
                    className={cn(
                      'flex scroll-mt-24 items-center gap-3 rounded-lg border p-3 transition-colors',
                      isNext ? 'border-navy-300 bg-navy-50/60' : 'border-slate-200',
                    )}
                  >
                    {enrolment ? (
                      <button
                        type="button"
                        onClick={() => handleToggle(module.id, module.title)}
                        aria-pressed={complete}
                        aria-label={complete ? `Mark “${module.title}” as not complete` : `Mark “${module.title}” as complete`}
                        className="shrink-0 rounded-full text-slate-400 hover:text-navy-700"
                      >
                        {complete ? (
                          <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Circle className="h-6 w-6" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      // Not enrolled: a plain status marker, not a disabled control. The section description
                      // ("enrol to start tracking your progress") explains why modules can't be completed yet.
                      <span className="shrink-0 text-slate-300" aria-hidden="true" data-testid="module-marker">
                        <Circle className="h-6 w-6" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-sm font-medium', complete ? 'text-slate-500' : 'text-slate-900')}>
                        <span className="text-slate-500">{index + 1}. </span>
                        {module.title}
                      </p>
                      <p className="text-xs text-slate-500">{formatDuration(module.durationMinutes)}</p>
                    </div>
                    {isNext && <Badge tone="navy">Up next</Badge>}
                    {complete && <span className="sr-only">Completed</span>}
                  </li>
                );
              })}
            </ol>
          </Card>
          <Card>
            <h2 className="text-sm font-semibold text-slate-900">Have thoughts on this course?</h2>
            <p className="mt-1 text-sm text-slate-600">Your feedback helps improve the learning experience.</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={openFeedback}>
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" /> Give feedback
            </Button>
          </Card>
        </div>

      </div>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        size="sm"
        title={confirm === 'unenrol' ? 'Unenrol from this course?' : 'Reset your progress?'}
        description={
          confirm === 'unenrol'
            ? 'The course will be removed from My Learning and your progress will be lost.'
            : 'All modules will be marked as not complete. You will stay enrolled.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)} data-autofocus>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                // The button that opened this dialog is removed by the action, so focus can't return to it.
                keepFocusInProgressCard();
                if (confirm === 'unenrol') {
                  unenrol(course.id);
                  notify({ tone: 'info', title: 'Unenrolled', description: `${course.title} was removed from My Learning.` });
                } else {
                  resetCourse(course.id);
                  notify({ tone: 'info', title: 'Progress reset', description: course.title });
                }
                setConfirm(null);
              }}
            >
              {confirm === 'unenrol' ? 'Unenrol' : 'Reset progress'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">{course.title}</p>
      </Modal>
    </div>
  );
}

function Meta({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-slate-900">
        <Icon className="h-4 w-4 text-slate-500" aria-hidden="true" />
        {value}
      </dd>
    </div>
  );
}
