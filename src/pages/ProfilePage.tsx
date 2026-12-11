import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, Briefcase, Building2, CalendarDays, CheckCircle2, Clock, Mail, MapPin, Pencil, Plus, Target, Trash2, UserRound, X } from 'lucide-react';
import type { CourseCategory, EmployeeProfile, SkillLevel } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { useFocusRecovery } from '../hooks/useFocusRecovery';
import { CATEGORIES } from '../data/courses';
import { LEARNING_PATH } from '../data/learningPath';
import { computeStats, getEnrolledCourses } from '../lib/courses';
import { getPathProgress } from '../lib/learningPath';
import { formatDate, formatRelative } from '../lib/date';
import { createId, formatDuration } from '../lib/format';
import { cn } from '../lib/cn';
import { Card, CardHeader } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { SelectField, TextAreaField, TextField } from '../components/ui/Field';
import { EmptyState } from '../components/ui/EmptyState';
import { CategoryThumb } from '../components/course/meta';

/** After removing item `index`, focus the same action on the item now in its place (else the previous one), else `fallback`. */
function neighbourOrFallback(list: HTMLElement | null, action: string, index: number, fallback: HTMLElement | null) {
  const buttons = list?.querySelectorAll<HTMLElement>(`[data-action="${action}"]`) ?? [];
  return buttons[index] ?? buttons[index - 1] ?? fallback;
}

const SKILL_LABELS: Record<SkillLevel, string> = { 1: 'Awareness', 2: 'Developing', 3: 'Proficient', 4: 'Advanced', 5: 'Expert' };

export default function ProfilePage() {
  useDocumentTitle('My Profile');
  const { state, updateProfile } = useAppState();
  const { notify } = useToast();
  const { profile, enrolments, feedback, accessRequests } = state;
  const [editing, setEditing] = useState(false);

  const stats = computeStats(enrolments);
  const completed = getEnrolledCourses(enrolments)
    .filter((e) => e.status === 'completed')
    .sort((a, b) => (b.enrolment.completedAt ?? '').localeCompare(a.enrolment.completedAt ?? ''));
  const pathProgress = getPathProgress(LEARNING_PATH, enrolments);

  // List edits are computed from the latest saved profile (see ProfilePatch), not this render's copy,
  // so a change saved meanwhile in another tab is kept.
  function setInterest(category: CourseCategory, active: boolean) {
    updateProfile((latest) => ({
      interests: active ? [...latest.interests.filter((c) => c !== category), category] : latest.interests.filter((c) => c !== category),
    }));
  }

  return (
    <div className="space-y-6">
      <h1 className="sr-only">My Profile</h1>
      <Card padded={false} className="overflow-hidden">
        <div className="h-20 bg-navy-900 sm:h-24" aria-hidden="true" />
        <div className="px-5 pb-5 sm:px-6">
          {/* Only the avatar overlaps the banner; the name and title always sit on the white surface. */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <Avatar firstName={profile.firstName} lastName={profile.lastName} size="xl" className="-mt-10 ring-4 ring-white" />
              <div className="min-w-0 sm:pt-3">
                <h2 className="text-xl font-semibold text-slate-900 sm:text-2xl">
                  {profile.firstName} {profile.lastName}
                </h2>
                <p className="text-sm text-slate-600">
                  {profile.jobTitle} · {profile.department}
                </p>
              </div>
            </div>
            <Button variant="secondary" onClick={() => setEditing(true)} className="self-start sm:mt-3">
              <Pencil className="h-4 w-4" aria-hidden="true" /> Edit profile
            </Button>
          </div>
          {profile.bio && <p className="mt-4 max-w-3xl text-sm text-slate-700">{profile.bio}</p>}
          <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <InfoItem icon={Mail} label="Email (demo)" value={profile.email} />
            <InfoItem icon={MapPin} label="Location" value={profile.location} />
            <InfoItem icon={Building2} label="Department" value={profile.department} />
            <InfoItem icon={UserRound} label="Manager" value={profile.manager} />
            <InfoItem icon={Briefcase} label="Employee ID" value={profile.employeeId} />
            <InfoItem icon={CalendarDays} label="Start date" value={formatDate(profile.startDate)} />
          </dl>
        </div>
      </Card>

      <section aria-label="Learning statistics" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <MiniStat icon={CheckCircle2} label="Courses completed" value={stats.completed} />
        <MiniStat icon={BookOpen} label="Courses in progress" value={stats.inProgress} />
        <MiniStat icon={Clock} label="Learning time" value={formatDuration(stats.minutesCompleted)} />
        <MiniStat icon={Target} label="Path progress" value={`${pathProgress}%`} />
      </section>

      {/* grid-cols-1 = minmax(0, 1fr): lets cards shrink below their content's intrinsic width on phones. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SkillsCard profile={profile} onChange={(update) => updateProfile((latest) => ({ skills: update(latest.skills) }))} />
        <GoalsCard
          profile={profile}
          onChange={(update) => updateProfile((latest) => ({ goals: update(latest.goals) }))}
          onCompleted={(text) => notify({ tone: 'success', title: 'Goal achieved', description: text })}
        />
      </div>

      <Card as="section" aria-labelledby="interests-heading">
        <CardHeader
          id="interests-heading"
          title="Learning interests"
          description="Recommendations on your dashboard are ranked using these interests."
        />
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="interests-heading">
          {CATEGORIES.map((c) => {
            const active = profile.interests.includes(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={active}
                onClick={() => setInterest(c, !active)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                  active ? 'border-navy-700 bg-navy-800 text-white hover:bg-navy-700' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
                )}
              >
                {active && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                {c}
              </button>
            );
          })}
        </div>
        {profile.interests.length === 0 && (
          <p className="mt-3 text-sm text-amber-800">Select at least one interest to get more relevant recommendations.</p>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card as="section" aria-labelledby="completed-heading">
          <CardHeader id="completed-heading" title="Completed courses" description={`${completed.length} course${completed.length === 1 ? '' : 's'} completed`} />
          {completed.length === 0 ? (
            <EmptyState compact variant="inset" icon={Award} title="No completed courses yet" description="Finished courses will be listed here with their completion date." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {completed.map(({ course, enrolment }) => (
                <li key={course.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <CategoryThumb category={course.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/courses/${course.id}`} className="text-sm font-medium text-slate-900 hover:text-navy-700 hover:underline">
                      {course.title}
                    </Link>
                    <p className="text-xs text-slate-500">Completed {formatDate(enrolment.completedAt ?? enrolment.lastAccessedAt)}</p>
                  </div>
                  <Award className="h-5 w-5 shrink-0 text-accent-600" aria-label="Completed" />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card as="section" aria-labelledby="activity-heading">
          <CardHeader id="activity-heading" title="Your submissions" description="Feedback and access requests made in this demo" />
          {feedback.length === 0 && accessRequests.length === 0 ? (
            <EmptyState compact variant="inset" icon={Mail} title="Nothing submitted yet" description="Feedback you send and access requests you make will appear here." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {accessRequests.map((r) => (
                <li key={r.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-slate-900">Access request · {r.resource}</p>
                    <Badge tone="warning">Pending review</Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    {r.reference} · {formatRelative(r.requestedAt)}
                  </p>
                </li>
              ))}
              {feedback.map((f) => (
                <li key={f.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-slate-900">Feedback · {f.category}</p>
                    <Badge tone="accent">
                      {f.rating}/5<span className="sr-only"> stars</span>
                    </Badge>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{f.comment}</p>
                  <p className="text-xs text-slate-500">{formatRelative(f.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <EditProfileModal
        open={editing}
        profile={profile}
        onClose={() => setEditing(false)}
        onSave={(patch) => {
          updateProfile(patch);
          setEditing(false);
          notify({ tone: 'success', title: 'Profile updated', description: 'Your changes have been saved.' });
        }}
      />
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="truncate font-medium text-slate-900">{value}</dd>
      </div>
    </div>
  );
}

function MiniStat({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string | number }) {
  return (
    <Card className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700" aria-hidden="true">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xl font-semibold text-slate-900 tabular-nums">{value}</p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </Card>
  );
}

type ListUpdate<T> = (update: (latest: T[]) => T[]) => void;

function SkillsCard({ profile, onChange }: { profile: EmployeeProfile; onChange: ListUpdate<EmployeeProfile['skills'][number]> }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();
  const recoverFocus = useFocusRecovery();
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function add(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError('Enter a skill name.');
    if (trimmed.length > 40) return setError('Keep skill names under 40 characters.');
    if (profile.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return setError('You’ve already added this skill.');
    const isNew = (skills: EmployeeProfile['skills']) => !skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase());
    onChange((skills) => (isNew(skills) ? [...skills, { name: trimmed, level: 1 }] : skills));
    setName('');
    setError(undefined);
  }

  return (
    <Card as="section" aria-labelledby="skills-heading" className="min-w-0">
      <CardHeader id="skills-heading" title="Skills" description="Self-assessed proficiency (1–5)" />
      {profile.skills.length === 0 ? (
        <p className="mb-4 rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">Add skills to track your development over time.</p>
      ) : (
        <ul ref={listRef} className="mb-4 space-y-3">
          {profile.skills.map((skill, index) => (
            <li key={skill.name} className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 text-sm font-medium break-words text-slate-900">{skill.name}</p>
                  <p className="shrink-0 text-xs text-slate-500">{SKILL_LABELS[skill.level]}</p>
                </div>
                <div className="mt-1.5 flex gap-1" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((l) => (
                    <span key={l} className={cn('h-1.5 flex-1 rounded-full', l <= skill.level ? 'bg-navy-600' : 'bg-slate-200')} />
                  ))}
                </div>
              </div>
              <label className="sr-only" htmlFor={`skill-level-${index}`}>
                Level for {skill.name}
              </label>
              <select
                id={`skill-level-${index}`}
                value={skill.level}
                onChange={(e) =>
                  onChange((skills) => skills.map((s) => (s.name === skill.name ? { ...s, level: Number(e.target.value) as SkillLevel } : s)))
                }
                className="h-8 rounded-md border border-slate-300 bg-white px-1.5 text-sm"
              >
                {[1, 2, 3, 4, 5].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <button
                type="button"
                data-action="remove-skill"
                onClick={() => {
                  recoverFocus(() => neighbourOrFallback(listRef.current, 'remove-skill', index, inputRef.current));
                  onChange((skills) => skills.filter((s) => s.name !== skill.name));
                }}
                className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                aria-label={`Remove skill ${skill.name}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} noValidate className="flex items-start gap-2 border-t border-slate-100 pt-4">
        <TextField
          ref={inputRef}
          label="New skill"
          hideLabel
          placeholder="Add a skill, e.g. Coaching"
          value={name}
          error={error}
          onChange={(e) => {
            setName(e.target.value);
            setError(undefined);
          }}
          wrapperClassName="min-w-0 flex-1"
        />
        <Button type="submit" variant="secondary">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add
        </Button>
      </form>
    </Card>
  );
}

function GoalsCard({
  profile,
  onChange,
  onCompleted,
}: {
  profile: EmployeeProfile;
  onChange: ListUpdate<EmployeeProfile['goals'][number]>;
  onCompleted: (text: string) => void;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const recoverFocus = useFocusRecovery();
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const done = profile.goals.filter((g) => g.done).length;

  function add(event: FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < 3) return setError('Describe your goal in a few words.');
    if (trimmed.length > 120) return setError('Keep goals under 120 characters.');
    const goal = { id: createId('goal'), text: trimmed, done: false };
    onChange((goals) => [...goals, goal]);
    setText('');
    setError(undefined);
  }

  return (
    <Card as="section" aria-labelledby="goals-heading" className="min-w-0">
      <CardHeader
        id="goals-heading"
        title="Development goals"
        description={profile.goals.length ? `${done} of ${profile.goals.length} achieved` : 'Set goals to focus your learning'}
      />
      {profile.goals.length === 0 ? (
        <p className="mb-4 rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">No goals yet. Add your first one below.</p>
      ) : (
        <ul ref={listRef} className="mb-4 space-y-2">
          {profile.goals.map((goal, index) => (
            <li key={goal.id} className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
              <input
                id={goal.id}
                type="checkbox"
                checked={goal.done}
                onChange={() => {
                  const done = !goal.done;
                  onChange((goals) => goals.map((g) => (g.id === goal.id ? { ...g, done } : g)));
                  if (!goal.done) onCompleted(goal.text);
                }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
              />
              <label htmlFor={goal.id} className={cn('flex-1 text-sm', goal.done ? 'text-slate-500 line-through' : 'text-slate-800')}>
                {goal.text}
              </label>
              <button
                type="button"
                data-action="delete-goal"
                onClick={() => {
                  recoverFocus(() => neighbourOrFallback(listRef.current, 'delete-goal', index, inputRef.current));
                  onChange((goals) => goals.filter((g) => g.id !== goal.id));
                }}
                className="-my-1.5 rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                aria-label={`Delete goal: ${goal.text}`}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} noValidate className="flex items-start gap-2 border-t border-slate-100 pt-4">
        <TextField
          ref={inputRef}
          label="New goal"
          hideLabel
          placeholder="Add a development goal"
          value={text}
          error={error}
          onChange={(e) => {
            setText(e.target.value);
            setError(undefined);
          }}
          wrapperClassName="min-w-0 flex-1"
        />
        <Button type="submit" variant="secondary">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add
        </Button>
      </form>
    </Card>
  );
}

type EditableFields = Pick<EmployeeProfile, 'firstName' | 'lastName' | 'jobTitle' | 'department' | 'location' | 'bio' | 'weeklyGoalMinutes'>;

function EditProfileModal({
  open,
  profile,
  onClose,
  onSave,
}: {
  open: boolean;
  profile: EmployeeProfile;
  onClose: () => void;
  onSave: (patch: EditableFields) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Edit profile" description="Update your demo profile details. Email and employee ID are managed centrally." size="lg">
      {/* Keyed form resets its draft every time the modal opens. */}
      {open && <EditProfileForm profile={profile} onCancel={onClose} onSave={onSave} />}
    </Modal>
  );
}

function EditProfileForm({ profile, onCancel, onSave }: { profile: EmployeeProfile; onCancel: () => void; onSave: (patch: EditableFields) => void }) {
  const [draft, setDraft] = useState<EditableFields>({
    firstName: profile.firstName,
    lastName: profile.lastName,
    jobTitle: profile.jobTitle,
    department: profile.department,
    location: profile.location,
    bio: profile.bio,
    weeklyGoalMinutes: profile.weeklyGoalMinutes,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof EditableFields, string>>>({});

  const set = <K extends keyof EditableFields>(key: K, value: EditableFields[K]) => setDraft((d) => ({ ...d, [key]: value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const next: typeof errors = {};
    (['firstName', 'lastName', 'jobTitle', 'department', 'location'] as const).forEach((key) => {
      if (!draft[key].trim()) next[key] = 'This field is required.';
      else if (draft[key].length > 60) next[key] = 'Keep this under 60 characters.';
    });
    if (draft.bio.length > 280) next.bio = 'Bio must be 280 characters or fewer.';
    if (!Number.isFinite(draft.weeklyGoalMinutes) || draft.weeklyGoalMinutes < 15 || draft.weeklyGoalMinutes > 1200) {
      next.weeklyGoalMinutes = 'Choose a goal between 15 and 1200 minutes.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSave({
      ...draft,
      firstName: draft.firstName.trim(),
      lastName: draft.lastName.trim(),
      jobTitle: draft.jobTitle.trim(),
      department: draft.department.trim(),
      location: draft.location.trim(),
      bio: draft.bio.trim(),
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="First name" required value={draft.firstName} error={errors.firstName} onChange={(e) => set('firstName', e.target.value)} autoComplete="off" data-autofocus />
        <TextField label="Last name" required value={draft.lastName} error={errors.lastName} onChange={(e) => set('lastName', e.target.value)} autoComplete="off" />
        <TextField label="Job title" required value={draft.jobTitle} error={errors.jobTitle} onChange={(e) => set('jobTitle', e.target.value)} />
        <TextField label="Department" required value={draft.department} error={errors.department} onChange={(e) => set('department', e.target.value)} />
        <TextField label="Location" required value={draft.location} error={errors.location} onChange={(e) => set('location', e.target.value)} />
        <SelectField
          label="Weekly learning goal"
          value={String(draft.weeklyGoalMinutes)}
          error={errors.weeklyGoalMinutes}
          onChange={(e) => set('weeklyGoalMinutes', Number(e.target.value))}
        >
          {[30, 60, 90, 120, 180, 240, 300].map((m) => (
            <option key={m} value={m}>
              {formatDuration(m)} per week
            </option>
          ))}
          {![30, 60, 90, 120, 180, 240, 300].includes(draft.weeklyGoalMinutes) && (
            <option value={draft.weeklyGoalMinutes}>{formatDuration(draft.weeklyGoalMinutes)} per week</option>
          )}
        </SelectField>
      </div>
      <TextAreaField
        label="Bio"
        value={draft.bio}
        error={errors.bio}
        hint={`${draft.bio.length}/280 characters`}
        maxLength={280}
        onChange={(e) => set('bio', e.target.value)}
        rows={3}
      />
      <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
        This is a demo profile. Please don’t enter real personal information — changes are stored only in this browser.
      </p>
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save changes</Button>
      </div>
    </form>
  );
}
