import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Clock, HelpCircle, Mail, ShieldAlert, UserCheck } from 'lucide-react';
import type { AccessRequest } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useFocusRecovery } from '../hooks/useFocusRecovery';
import { formatDate } from '../lib/date';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { SelectField, TextAreaField } from '../components/ui/Field';

const RESOURCE = 'Team Reports';
const CONFIRMATION_HEADING_ID = 'access-request-confirmation-heading';
const ROLES = ['Team lead (view my team)', 'Area manager (view multiple teams)', 'L&D administrator'];

/**
 * Frontend-only simulation of an access-restricted area.
 * Replaces a bare "Unauthorized — enter Site ID" message with a clear explanation,
 * a guided request flow, a confirmation state and next steps. No real access
 * control system is contacted and no real identifiers are requested.
 */
export default function AccessRestrictedPage() {
  useDocumentTitle('Access required');
  const { state, addAccessRequest } = useAppState();
  const existing = state.accessRequests.find((r) => r.resource === RESOURCE);
  const [justRequested, setJustRequested] = useState<AccessRequest | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const request = justRequested ?? existing ?? null;
  const recoverFocus = useFocusRecovery();
  const requestButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="mx-auto max-w-3xl">
      <Card className="p-6 sm:p-8">
        {request ? (
          <RequestConfirmation request={request} fresh={Boolean(justRequested)} />
        ) : (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700" aria-hidden="true">
                <ShieldAlert className="h-6 w-6" />
              </span>
              <div>
                <Badge tone="warning">Access required</Badge>
                <h1 className="mt-2 text-xl font-semibold text-slate-900 sm:text-2xl">You don’t have access to Team Reports yet</h1>
                <p className="mt-2 text-slate-700">
                  Team Reports shows training completion and compliance status for the people you manage. Because it contains
                  information about other employees, access is limited to people with a people-management or L&amp;D role.
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h2 className="text-sm font-semibold text-slate-900">Why am I seeing this?</h2>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                <li className="flex gap-2">
                  <span aria-hidden="true">•</span> Your current role ({state.profile.jobTitle}) doesn’t include team reporting permissions.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true">•</span> Nothing is wrong with your account — your own learning is unaffected.
                </li>
              </ul>
            </div>

            {formOpen ? (
              <AccessRequestForm
                onCancel={() => {
                  recoverFocus(() => requestButtonRef.current);
                  setFormOpen(false);
                }}
                onSubmit={async (input) => {
                  await new Promise((r) => setTimeout(r, 600));
                  // The form is replaced by the confirmation; move focus to its heading.
                  recoverFocus(() => document.getElementById(CONFIRMATION_HEADING_ID));
                  setJustRequested(addAccessRequest({ resource: RESOURCE, ...input }));
                }}
              />
            ) : (
              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <Button ref={requestButtonRef} size="lg" onClick={() => setFormOpen(true)}>
                  <UserCheck className="h-5 w-5" aria-hidden="true" /> Request access
                </Button>
                <ButtonLink to="/dashboard" variant="secondary" size="lg">
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" /> Return to dashboard
                </ButtonLink>
              </div>
            )}

            <div className="mt-8 border-t border-slate-100 pt-6">
              <h2 className="text-sm font-semibold text-slate-900">Other options</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                <li className="flex gap-3 rounded-lg border border-slate-200 p-3 text-sm">
                  <HelpCircle className="h-5 w-5 shrink-0 text-navy-600" aria-hidden="true" />
                  <span className="text-slate-700">
                    <span className="block font-medium text-slate-900">Ask your manager</span>
                    {state.profile.manager} can share a team report with you directly.
                  </span>
                </li>
                <li className="flex gap-3 rounded-lg border border-slate-200 p-3 text-sm">
                  <Mail className="h-5 w-5 shrink-0 text-navy-600" aria-hidden="true" />
                  <span className="text-slate-700">
                    <span className="block font-medium text-slate-900">Contact the L&amp;D team</span>
                    For questions about reporting permissions (demo contact only).
                  </span>
                </li>
              </ul>
            </div>
          </>
        )}
      </Card>
      <p className="mt-4 text-center text-xs text-slate-500">
        This is a frontend simulation. No access-control system is contacted and no real identifiers are requested.
      </p>
    </div>
  );
}

function AccessRequestForm({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (input: { role: string; justification: string }) => Promise<void>;
}) {
  const [role, setRole] = useState('');
  const [justification, setJustification] = useState('');
  const [errors, setErrors] = useState<{ role?: string; justification?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const roleRef = useRef<HTMLSelectElement>(null);

  // The form only appears after "Request access" is activated, which removes that button: start in the first field.
  useEffect(() => {
    roleRef.current?.focus();
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!role) next.role = 'Choose the level of access you need.';
    if (justification.trim().length < 15) next.justification = 'Briefly explain why you need access (at least 15 characters).';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSubmitting(true);
    await onSubmit({ role, justification: justification.trim() });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4 rounded-lg border border-navy-200 bg-navy-50/40 p-4 sm:p-5" aria-labelledby="request-form-heading">
      <h2 id="request-form-heading" className="text-base font-semibold text-slate-900">
        Request access to Team Reports
      </h2>
      <SelectField ref={roleRef} label="Access needed" required value={role} error={errors.role} onChange={(e) => setRole(e.target.value)}>
        <option value="" disabled>
          Choose an access level
        </option>
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </SelectField>
      <TextAreaField
        label="Reason for request"
        required
        value={justification}
        error={errors.justification}
        hint="Your manager will see this when reviewing your request."
        placeholder="e.g. I’m covering team lead duties while my manager is on leave."
        maxLength={500}
        rows={3}
        onChange={(e) => setJustification(e.target.value)}
      />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {submitting ? 'Submitting…' : 'Submit request'}
        </Button>
      </div>
    </form>
  );
}

function RequestConfirmation({ request, fresh }: { request: AccessRequest; fresh: boolean }) {
  return (
    <div role="status">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700" aria-hidden="true">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <div>
          <Badge tone="warning" icon={<Clock className="h-3 w-3" aria-hidden="true" />}>
            Pending review
          </Badge>
          <h1 id={CONFIRMATION_HEADING_ID} tabIndex={-1} className="mt-2 text-xl font-semibold text-slate-900 sm:text-2xl">
            {fresh ? 'Your access request has been submitted' : 'Your access request is being reviewed'}
          </h1>
          <p className="mt-2 text-slate-700">
            We’ve sent your request for <span className="font-medium">{request.resource}</span> to your manager for approval. You don’t need to do
            anything else right now.
          </p>
        </div>
      </div>

      <dl className="mt-6 grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-slate-500">Reference</dt>
          <dd className="font-mono font-medium text-slate-900">{request.reference}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Access level</dt>
          <dd className="font-medium text-slate-900">{request.role}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Submitted</dt>
          <dd className="font-medium text-slate-900">{formatDate(request.requestedAt)}</dd>
        </div>
      </dl>

      <h2 className="mt-6 text-sm font-semibold text-slate-900">What happens next</h2>
      <ol className="mt-3 space-y-3">
        {[
          ['Manager review', 'Your manager reviews the request, usually within 2 working days.'],
          ['Decision notification', 'You’ll get a notification in Learning Hub once a decision is made.'],
          ['Access granted', 'If approved, Team Reports will appear unlocked in the sidebar.'],
        ].map(([title, text], i) => (
          <li key={title} className="flex gap-3 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-100 text-xs font-semibold text-navy-800" aria-hidden="true">
              {i + 1}
            </span>
            <span>
              <span className="block font-medium text-slate-900">{title}</span>
              <span className="text-slate-600">{text}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <ButtonLink to="/dashboard" size="lg">
          <ArrowLeft className="h-5 w-5" aria-hidden="true" /> Return to dashboard
        </ButtonLink>
        <ButtonLink to="/my-learning" variant="secondary" size="lg">
          Continue my learning
        </ButtonLink>
      </div>
    </div>
  );
}
