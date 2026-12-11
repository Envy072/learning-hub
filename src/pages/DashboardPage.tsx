import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, BookOpen, CalendarClock, CheckCircle2, Library, PlayCircle, Target, TrendingUp } from 'lucide-react';
import { useAppState } from '../hooks/useAppState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { computeStats, daysUntil, getCourseDueDate, getEnrolledCourses } from '../lib/courses';
import { getCalendarEvents, getUpcomingEvents, EVENT_TYPE_LABEL } from '../lib/calendar';
import { getRecommendations } from '../lib/recommendations';
import { getNextAction, getPathProgress } from '../lib/learningPath';
import { describeDueIn, formatDate, greetingFor } from '../lib/date';
import { getWeeklyActivity } from '../data/activity';
import { LEARNING_PATH } from '../data/learningPath';
import { getCourse } from '../data/courses';
import { useEnrolWithFeedback } from '../hooks/useEnrolWithFeedback';
import { useFocusRecovery } from '../hooks/useFocusRecovery';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { ProgressBar } from '../components/ui/ProgressBar';
import { StatCard } from '../components/dashboard/StatCard';
import { CategoryProgressChart, WeeklyActivityChart } from '../components/dashboard/LearningCharts';
import { EnrolledCourseRow } from '../components/course/EnrolledCourseRow';
import { CourseCard } from '../components/course/CourseCard';

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { state } = useAppState();
  const enrolWithFeedback = useEnrolWithFeedback();
  const recoverFocus = useFocusRecovery();
  const recommendedHeadingRef = useRef<HTMLHeadingElement>(null);
  const { profile, enrolments, seededAt } = state;

  // Enrolling removes the card from the recommendations, so keep keyboard focus in this section.
  const enrolFromRecommendations = (courseId: string) => {
    recoverFocus(() => recommendedHeadingRef.current);
    enrolWithFeedback(courseId);
  };

  const stats = useMemo(() => computeStats(enrolments), [enrolments]);
  const enrolled = useMemo(() => getEnrolledCourses(enrolments), [enrolments]);
  const continueLearning = enrolled
    .filter((e) => e.status !== 'completed')
    // In-progress courses first (closest to completion matters most), then most recently accessed.
    .sort(
      (a, b) =>
        Number(b.status === 'in-progress') - Number(a.status === 'in-progress') ||
        b.enrolment.lastAccessedAt.localeCompare(a.enrolment.lastAccessedAt),
    )
    .slice(0, 4);
  const upcoming = useMemo(() => getUpcomingEvents(getCalendarEvents(seededAt, enrolments), new Date(), 5), [seededAt, enrolments]);
  const recommendations = useMemo(() => getRecommendations(profile, enrolments, LEARNING_PATH, 4), [profile, enrolments]);
  const nextAction = getNextAction(LEARNING_PATH, enrolments);
  const pathProgress = getPathProgress(LEARNING_PATH, enrolments);
  const activity = useMemo(() => getWeeklyActivity(seededAt), [seededAt]);

  const categoryProgress = useMemo(() => {
    const groups = new Map<string, number[]>();
    for (const e of enrolled) groups.set(e.course.category, [...(groups.get(e.course.category) ?? []), e.progress]);
    return [...groups.entries()]
      .map(([category, values]) => ({ category, progress: Math.round(values.reduce((a, b) => a + b, 0) / values.length) }))
      .sort((a, b) => b.progress - a.progress);
  }, [enrolled]);

  // Highlight mandatory, incomplete courses due within 14 days.
  const urgent = enrolled
    .map((e) => ({ ...e, due: getCourseDueDate(e.course, seededAt) }))
    .filter((e) => e.status !== 'completed' && e.due && daysUntil(e.due) <= 14)
    .sort((a, b) => (a.due ?? '').localeCompare(b.due ?? ''));

  const dueLabelFor = (courseId: string) => {
    const course = getCourse(courseId);
    const due = course ? getCourseDueDate(course, seededAt) : null;
    return due ? describeDueIn(daysUntil(due)) : null;
  };

  return (
    <div className="space-y-6">
      <section aria-labelledby="welcome-heading" className="rounded-card bg-navy-900 px-5 py-6 text-white sm:px-8 sm:py-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 id="welcome-heading" className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
              {greetingFor()}, {profile.firstName}
            </h1>
            <p className="mt-1 max-w-xl text-sm text-navy-200 sm:text-base">
              Continue developing your skills and stay on track with your learning goals.
            </p>
          </div>
          {nextAction && (
            <div className="dark-surface rounded-xl bg-white/8 p-4 ring-1 ring-white/10 md:max-w-sm">
              <p className="text-xs font-semibold tracking-wide text-accent-400 uppercase">Recommended next step</p>
              <p className="mt-1 text-sm font-medium text-white">{nextAction.course.title}</p>
              <p className="text-xs text-navy-200">Milestone: {nextAction.milestone.title}</p>
              <ButtonLink to={`/courses/${nextAction.course.id}`} variant="accent" size="sm" className="mt-3">
                {nextAction.action === 'continue' ? 'Continue course' : nextAction.action === 'start' ? 'Start course' : 'View course'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            </div>
          )}
        </div>
      </section>

      {urgent.length > 0 && (
        <div role="region" aria-label="Upcoming mandatory deadlines" className="flex items-start gap-3 rounded-card border border-amber-200 bg-amber-50 p-4 sm:items-center">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 sm:mt-0" aria-hidden="true" />
          <div className="min-w-0 flex-1 text-sm text-amber-900">
            <p className="font-semibold">
              {urgent.length === 1 ? 'You have a mandatory course due soon' : `You have ${urgent.length} mandatory courses due soon`}
            </p>
            <ul className="mt-0.5">
              {urgent.map((u) => (
                <li key={u.course.id}>
                  <Link to={`/courses/${u.course.id}`} className="underline underline-offset-2 hover:text-amber-950">
                    {u.course.title}
                  </Link>{' '}
                  — {describeDueIn(daysUntil(u.due!)).toLowerCase()} ({u.progress}% complete)
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <section aria-label="Learning statistics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Enrolled courses" value={stats.enrolled} icon={BookOpen} hint={`${stats.notStarted} not started yet`} />
        <StatCard label="Completed" value={stats.completed} icon={CheckCircle2} hint={`${Math.round(stats.minutesCompleted / 60)} h of learning`} />
        <StatCard label="In progress" value={stats.inProgress} icon={PlayCircle} hint="Keep the momentum going" />
        <StatCard label="Overall progress" value={`${stats.overallProgress}%`} icon={TrendingUp}>
          <ProgressBar value={stats.overallProgress} label="Overall learning progress" className="mt-2" />
        </StatCard>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card as="section" aria-labelledby="continue-heading" className="lg:col-span-2">
          <CardHeader
            id="continue-heading"
            title="Continue learning"
            description="Pick up where you left off"
            action={
              <Link to="/my-learning" className="text-sm font-medium text-navy-700 hover:underline">
                View all
              </Link>
            }
          />
          {continueLearning.length === 0 ? (
            <EmptyState
              compact
              variant="inset"
              icon={BookOpen}
              title="Nothing in progress"
              description="You’ve completed everything you’re enrolled in. Explore the catalogue to keep growing."
              action={
                <ButtonLink to="/catalogue" size="sm">
                  Browse courses
                </ButtonLink>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {continueLearning.map((item) => (
                <EnrolledCourseRow key={item.course.id} item={item} dueLabel={dueLabelFor(item.course.id)} />
              ))}
            </ul>
          )}
        </Card>

        <Card as="section" aria-labelledby="upcoming-heading">
          <CardHeader
            id="upcoming-heading"
            title="Upcoming training"
            action={
              <Link to="/calendar" className="text-sm font-medium text-navy-700 hover:underline">
                Calendar
              </Link>
            }
          />
          {upcoming.length === 0 ? (
            <EmptyState compact variant="inset" icon={CalendarClock} title="No upcoming training" description="New sessions will appear here when scheduled." />
          ) : (
            <ul className="space-y-3">
              {upcoming.map((event) => {
                const days = daysUntil(event.date);
                const isDeadline = event.type === 'deadline';
                return (
                  <li key={event.id} className="flex gap-3">
                    <div
                      className={`flex w-12 shrink-0 flex-col items-center justify-center rounded-lg py-1.5 ${isDeadline ? 'bg-amber-50 text-amber-900' : 'bg-navy-50 text-navy-800'}`}
                    >
                      <span className="text-[0.6875rem] font-semibold uppercase">{formatDate(event.date, { month: 'short' })}</span>
                      <span className="text-lg leading-none font-semibold">{formatDate(event.date, { day: 'numeric' })}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link to={`/calendar?date=${event.date}&event=${event.id}`} className="line-clamp-2 text-sm font-medium text-slate-900 hover:text-navy-700 hover:underline">
                        {event.title}
                      </Link>
                      <p className="text-xs text-slate-600">
                        {formatDate(event.date, { weekday: 'short', day: 'numeric', month: 'short' })}
                        {event.startTime ? ` · ${event.startTime}` : ''}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge tone={isDeadline ? 'warning' : 'navy'}>{EVENT_TYPE_LABEL[event.type]}</Badge>
                        <Badge tone={days <= 3 ? 'danger' : 'neutral'}>
                          {isDeadline ? describeDueIn(days) : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}
                        </Badge>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card as="section" aria-labelledby="analytics-heading" className="lg:col-span-2">
          <CardHeader id="analytics-heading" title="Learning analytics" description="Your activity and progress at a glance" />
          <div className="grid gap-8 md:grid-cols-2">
            <WeeklyActivityChart data={activity} weeklyGoal={profile.weeklyGoalMinutes} />
            <CategoryProgressChart data={categoryProgress} />
          </div>
        </Card>

        <Card as="section" aria-labelledby="path-heading" className="flex flex-col">
          <CardHeader id="path-heading" title="Learning path" description={LEARNING_PATH.title} />
          <div className="flex items-center gap-3">
            <Target className="h-8 w-8 shrink-0 text-navy-600" aria-hidden="true" />
            <div className="flex-1">
              <p className="text-2xl font-semibold text-slate-900 tabular-nums">{pathProgress}%</p>
              <p className="text-xs text-slate-500">Towards {LEARNING_PATH.targetRole}</p>
            </div>
          </div>
          <ProgressBar value={pathProgress} label="Learning path progress" size="md" className="mt-3" />
          {nextAction ? (
            <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
              <p className="text-xs font-semibold text-slate-500 uppercase">Current milestone</p>
              <p className="mt-0.5 font-medium text-slate-900">{nextAction.milestone.title}</p>
              <p className="mt-0.5 text-slate-600">{nextAction.milestone.description}</p>
            </div>
          ) : (
            <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">You’ve completed every milestone on this path.</p>
          )}
          <ButtonLink to="/learning-path" variant="secondary" size="sm" className="mt-4 self-start">
            View learning path
          </ButtonLink>
        </Card>
      </div>

      <section aria-labelledby="recommended-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="recommended-heading" ref={recommendedHeadingRef} tabIndex={-1} className="text-base font-semibold text-slate-900">
              Recommended for you
            </h2>
            <p className="text-sm text-slate-600">Based on your interests, learning path and mandatory training</p>
          </div>
          <Link to="/catalogue" className="text-sm font-medium text-navy-700 hover:underline">
            Browse catalogue
          </Link>
        </div>
        {recommendations.length === 0 ? (
          <EmptyState icon={Library} title="No recommendations right now" description="You’re enrolled in every available course." />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {recommendations.map((r) => (
              <li key={r.course.id}>
                <CourseCard course={r.course} status="not-enrolled" progress={0} onEnrol={enrolFromRecommendations} reason={r.reasons[0]} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
