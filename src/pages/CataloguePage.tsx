import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, SearchX, SlidersHorizontal } from 'lucide-react';
import type { CourseCategory, Difficulty } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSearchParamsUpdater } from '../hooks/useSearchParamsUpdater';
import { useEnrolWithFeedback } from '../hooks/useEnrolWithFeedback';
import { useFocusRecovery } from '../hooks/useFocusRecovery';
import { CATEGORIES, COURSES, DIFFICULTIES, getCourseDuration } from '../data/courses';
import { filterCourses, getProgress, getStatus } from '../lib/courses';
import { cn } from '../lib/cn';
import { PageHeader } from '../components/ui/PageHeader';
import { SelectField, TextField } from '../components/ui/Field';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { CourseCard } from '../components/course/CourseCard';

type EnrolmentFilter = 'all' | 'enrolled' | 'available';
type SortKey = 'relevance' | 'title' | 'rating' | 'duration-asc' | 'duration-desc';

const SORT_LABELS: Record<SortKey, string> = {
  relevance: 'Catalogue order',
  title: 'Title A–Z',
  rating: 'Highest rated',
  'duration-asc': 'Shortest first',
  'duration-desc': 'Longest first',
};

function readList<T extends string>(params: URLSearchParams, key: string, allowed: readonly T[]): T[] {
  return (params.get(key)?.split(',') ?? []).filter((v): v is T => (allowed as readonly string[]).includes(v));
}

export default function CataloguePage() {
  useDocumentTitle('Course Catalogue');
  const { state } = useAppState();
  const enrolWithFeedback = useEnrolWithFeedback();
  // Filters live in the URL so results are shareable and survive refresh / back navigation.
  // The search box keeps its own state so fast typing is never overwritten by a lagging URL;
  // it re-syncs only when the URL changes from elsewhere (back/forward, the top-bar search).
  const [params, updateParams] = useSearchParamsUpdater({
    onExternalChange: (next) => setSearchText(next.get('q') ?? ''),
  });
  const [searchText, setSearchText] = useState(() => params.get('q') ?? '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const recoverFocus = useFocusRecovery();
  const searchRef = useRef<HTMLInputElement>(null);

  const categories = readList<CourseCategory>(params, 'category', CATEGORIES);
  const difficulties = readList<Difficulty>(params, 'level', DIFFICULTIES);
  const enrolmentFilter = (['all', 'enrolled', 'available'].includes(params.get('show') ?? '') ? params.get('show') : 'all') as EnrolmentFilter;
  const sort = ((params.get('sort') ?? 'relevance') in SORT_LABELS ? params.get('sort') ?? 'relevance' : 'relevance') as SortKey;

  function update(key: string, value: string | string[] | null) {
    const serialised = Array.isArray(value) ? value.join(',') : value;
    updateParams((next) => {
      if (!serialised || serialised === 'all' || serialised === 'relevance') next.delete(key);
      else next.set(key, serialised);
    });
  }

  function handleSearchChange(value: string) {
    setSearchText(value);
    update('q', value);
  }

  /** Removes every URL parameter except those listed in `keep`. */
  function clearParams(keep: string[] = []) {
    updateParams((next) => {
      for (const key of [...next.keys()]) if (!keep.includes(key)) next.delete(key);
    });
  }

  function toggle<T extends string>(key: string, list: T[], value: T) {
    update(key, list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  const byCourse = useMemo(() => new Map(state.enrolments.map((e) => [e.courseId, e])), [state.enrolments]);

  const results = (() => {
    const filtered = filterCourses(COURSES, { query: searchText, categories, difficulties }).filter((course) => {
      if (enrolmentFilter === 'enrolled') return byCourse.has(course.id);
      if (enrolmentFilter === 'available') return !byCourse.has(course.id);
      return true;
    });
    const sorted = [...filtered];
    if (sort === 'title') sorted.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    if (sort === 'duration-asc') sorted.sort((a, b) => getCourseDuration(a) - getCourseDuration(b));
    if (sort === 'duration-desc') sorted.sort((a, b) => getCourseDuration(b) - getCourseDuration(a));
    return sorted;
  })();

  const activeFilterCount = categories.length + difficulties.length + (enrolmentFilter !== 'all' ? 1 : 0);
  const hasAnyFilter = activeFilterCount > 0 || searchText.trim() !== '';

  const filterPanel = (
    <div className="space-y-6" data-filter-panel>
      <FilterGroup legend="Category">
        {CATEGORIES.map((c) => (
          <FilterChip key={c} label={c} checked={categories.includes(c)} onChange={() => toggle('category', categories, c)} />
        ))}
      </FilterGroup>
      <FilterGroup legend="Difficulty">
        {DIFFICULTIES.map((d) => (
          <FilterChip key={d} label={d} checked={difficulties.includes(d)} onChange={() => toggle('level', difficulties, d)} />
        ))}
      </FilterGroup>
      <FilterGroup legend="Enrolment status">
        {(
          [
            ['all', 'All courses'],
            ['available', 'Not enrolled'],
            ['enrolled', 'Enrolled'],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className="flex cursor-pointer items-center gap-2 py-1 text-sm text-slate-700">
            <input
              type="radio"
              name="enrolment-status"
              value={value}
              checked={enrolmentFilter === value}
              onChange={() => update('show', value)}
              className="h-4 w-4 accent-navy-700"
            />
            {label}
          </label>
        ))}
      </FilterGroup>
      {activeFilterCount > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={(event) => {
            // The button hides once no filters remain; stay in the same (desktop or mobile) filter panel.
            const panel = event.currentTarget.closest<HTMLElement>('[data-filter-panel]');
            recoverFocus(() => panel?.querySelector<HTMLElement>('input'));
            clearParams(['q']);
          }}
        >
          Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Course Catalogue"
        description={`Explore ${COURSES.length} courses across ${CATEGORIES.length} skill areas. Enrol in anything that supports your development.`}
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <TextField
          ref={searchRef}
          label="Search the catalogue"
          hideLabel
          type="search"
          placeholder="Search by title, skill or instructor"
          value={searchText}
          onChange={(e) => handleSearchChange(e.target.value)}
          wrapperClassName="flex-1"
        />
        <div className="flex gap-3">
          <Button
            variant="secondary"
            className="lg:hidden"
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
            aria-controls={filtersOpen ? 'mobile-filters' : undefined}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 && <span className="rounded-full bg-navy-800 px-1.5 text-xs text-white">{activeFilterCount}</span>}
          </Button>
          <SelectField label="Sort courses" hideLabel value={sort} onChange={(e) => update('sort', e.target.value)} wrapperClassName="flex-1 sm:w-52">
            {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </SelectField>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
        <aside aria-label="Course filters" className="hidden lg:block">
          <div className="sticky top-24 rounded-card border border-slate-200 bg-white p-5 shadow-card">{filterPanel}</div>
        </aside>
        {filtersOpen && (
          <div id="mobile-filters" className="rounded-card border border-slate-200 bg-white p-5 shadow-card lg:hidden">
            {filterPanel}
          </div>
        )}

        <section aria-labelledby="course-results-heading">
          {/* Gives the course cards (h3) a parent heading under the page h1. */}
          <h2 id="course-results-heading" className="sr-only">
            Course results
          </h2>
          <p className="mb-3 text-sm text-slate-600" aria-live="polite">
            Showing <span className="font-semibold text-slate-900">{results.length}</span> of {COURSES.length} courses
            {searchText.trim() && (
              <>
                {' '}
                for “<span className="font-medium text-slate-900">{searchText.trim()}</span>”
              </>
            )}
          </p>
          {results.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No courses found"
              description="Try a broader search term or remove some filters."
              action={
                hasAnyFilter ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      recoverFocus(() => searchRef.current);
                      setSearchText('');
                      clearParams();
                    }}
                  >
                    Reset search and filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {results.map((course) => {
                const enrolment = byCourse.get(course.id);
                return (
                  <li key={course.id}>
                    <CourseCard
                      course={course}
                      status={getStatus(course, enrolment)}
                      progress={getProgress(course, enrolment)}
                      onEnrol={enrolWithFeedback}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function FilterGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">{legend}</legend>
      <div className="flex flex-wrap gap-2 lg:flex-col lg:gap-0.5">{children}</div>
    </fieldset>
  );
}

function FilterChip({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors lg:rounded-md lg:border-0 lg:px-2 lg:py-1',
        'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-navy-500',
        checked ? 'border-navy-600 bg-navy-50 text-navy-900 lg:bg-navy-50' : 'border-slate-300 text-slate-700 hover:bg-slate-50',
      )}
    >
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      <span
        className={cn(
          'hidden h-4 w-4 shrink-0 items-center justify-center rounded border lg:inline-flex',
          checked ? 'border-navy-700 bg-navy-700 text-white' : 'border-slate-400 bg-white',
        )}
        aria-hidden="true"
      >
        {checked && <Check className="h-3 w-3" />}
      </span>
      {label}
    </label>
  );
}
