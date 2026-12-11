import { useMemo, useRef, useState } from 'react';
import { BookOpen, SearchX } from 'lucide-react';
import type { CourseCategory } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useFocusRecovery } from '../hooks/useFocusRecovery';
import { daysUntil, getCourseDueDate, getEnrolledCourses, matchesQuery, type EnrolledCourse } from '../lib/courses';
import { describeDueIn } from '../lib/date';
import { CATEGORIES } from '../data/courses';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Tabs } from '../components/ui/Tabs';
import { SelectField, TextField } from '../components/ui/Field';
import { Button, ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { EnrolledCourseRow } from '../components/course/EnrolledCourseRow';

type StatusTab = 'all' | 'in-progress' | 'not-started' | 'completed';
type SortKey = 'recent' | 'progress-desc' | 'progress-asc' | 'title' | 'due';

const SORTS: Record<SortKey, { label: string; compare: (a: Row, b: Row) => number }> = {
  recent: { label: 'Recently accessed', compare: (a, b) => b.enrolment.lastAccessedAt.localeCompare(a.enrolment.lastAccessedAt) },
  'progress-desc': { label: 'Progress: high to low', compare: (a, b) => b.progress - a.progress },
  'progress-asc': { label: 'Progress: low to high', compare: (a, b) => a.progress - b.progress },
  title: { label: 'Title A–Z', compare: (a, b) => a.course.title.localeCompare(b.course.title) },
  due: {
    label: 'Due date',
    compare: (a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || a.course.title.localeCompare(b.course.title),
  },
};

interface Row extends EnrolledCourse {
  due: string | null;
}

export default function MyLearningPage() {
  useDocumentTitle('My Learning');
  const { state } = useAppState();
  const [tab, setTab] = useState<StatusTab>('all');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CourseCategory | ''>('');
  const [sort, setSort] = useState<SortKey>('recent');
  const recoverFocus = useFocusRecovery();
  const searchRef = useRef<HTMLInputElement>(null);

  const rows = useMemo<Row[]>(
    () => getEnrolledCourses(state.enrolments).map((e) => ({ ...e, due: getCourseDueDate(e.course, state.seededAt) })),
    [state.enrolments, state.seededAt],
  );

  const counts = {
    all: rows.length,
    'in-progress': rows.filter((r) => r.status === 'in-progress').length,
    'not-started': rows.filter((r) => r.status === 'not-started').length,
    completed: rows.filter((r) => r.status === 'completed').length,
  };

  const visible = rows
    .filter((r) => tab === 'all' || r.status === tab)
    .filter((r) => !category || r.course.category === category)
    .filter((r) => matchesQuery(r.course, query))
    .sort(SORTS[sort].compare);

  const hasFilters = query.trim() !== '' || category !== '';

  return (
    <div>
      <PageHeader
        title="My Learning"
        description="Track your enrolled courses, resume where you left off and review what you’ve completed."
        actions={<ButtonLink to="/catalogue">Find new courses</ButtonLink>}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="You’re not enrolled in any courses yet"
          description="Browse the course catalogue to find training that matches your goals."
          action={<ButtonLink to="/catalogue">Browse the catalogue</ButtonLink>}
        />
      ) : (
        <>
          <Tabs
            idPrefix="my-learning"
            label="Filter by status"
            wrap
            value={tab}
            onChange={setTab}
            className="mb-4 w-full sm:w-fit"
            items={[
              { value: 'all', label: 'All courses', count: counts.all },
              { value: 'in-progress', label: 'In progress', count: counts['in-progress'] },
              { value: 'not-started', label: 'Not started', count: counts['not-started'] },
              { value: 'completed', label: 'Completed', count: counts.completed },
            ]}
          />

          <Card id="my-learning-panel" role="tabpanel" aria-labelledby={`my-learning-tab-${tab}`}>
            <div className="mb-5 grid gap-3 border-b border-slate-100 pb-5 sm:grid-cols-[1fr_auto_auto]">
              <TextField
                ref={searchRef}
                label="Search my courses"
                hideLabel
                type="search"
                placeholder="Search my courses"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <SelectField label="Category" hideLabel value={category} onChange={(e) => setCategory(e.target.value as CourseCategory | '')}>
                <option value="">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectField>
              <SelectField label="Sort by" hideLabel value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                {(Object.keys(SORTS) as SortKey[]).map((key) => (
                  <option key={key} value={key}>
                    Sort: {SORTS[key].label}
                  </option>
                ))}
              </SelectField>
            </div>

            <p className="sr-only" aria-live="polite">
              {visible.length} course{visible.length === 1 ? '' : 's'} shown
            </p>

            {visible.length === 0 ? (
              <EmptyState
                compact
                variant="inset"
                icon={SearchX}
                title="No courses match"
                description={hasFilters ? 'Try a different search term or category.' : 'There are no courses with this status yet.'}
                action={
                  hasFilters ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        // This button is removed once the filters are cleared.
                        recoverFocus(() => searchRef.current);
                        setQuery('');
                        setCategory('');
                      }}
                    >
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {visible.map((row) => (
                  <EnrolledCourseRow
                    key={row.course.id}
                    item={row}
                    dueLabel={row.due && row.status !== 'completed' ? describeDueIn(daysUntil(row.due)) : null}
                  />
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
