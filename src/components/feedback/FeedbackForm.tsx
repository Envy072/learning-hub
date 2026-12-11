import { useId, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { FeedbackCategory } from '../../types';
import { FEEDBACK_CATEGORIES } from '../../lib/storage';
import { useAppState } from '../../hooks/useAppState';
import { useFocusRecovery } from '../../hooks/useFocusRecovery';
import { Button } from '../ui/Button';
import { SelectField, TextAreaField } from '../ui/Field';
import { StarRatingInput } from '../ui/StarRating';

interface FeedbackFormProps {
  page?: string;
  onCancel?: () => void;
  onDone?: () => void;
}

const MAX_COMMENT = 1000;

interface Errors {
  rating?: string;
  category?: string;
  comment?: string;
}

export function FeedbackForm({ page, onCancel, onDone }: FeedbackFormProps) {
  const { addFeedback } = useAppState();
  const ratingLabelId = useId();
  const ratingErrorId = useId();
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState<FeedbackCategory | ''>('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  // Submitting swaps the form for a confirmation (and back again), removing the focused button each time.
  const recoverFocus = useFocusRecovery();
  const formRef = useRef<HTMLFormElement>(null);
  const thanksRef = useRef<HTMLHeadingElement>(null);

  function validate(): Errors {
    const next: Errors = {};
    if (rating < 1) next.rating = 'Please choose a rating from 1 to 5 stars.';
    if (!category) next.category = 'Please choose what your feedback is about.';
    if (comment.trim().length < 10) next.comment = 'Please add at least 10 characters so we can act on your feedback.';
    if (comment.length > MAX_COMMENT) next.comment = `Comments are limited to ${MAX_COMMENT} characters.`;
    return next;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0 || !category) return;
    setSubmitting(true);
    // Brief simulated latency so the submitting state is perceivable.
    await new Promise((resolve) => setTimeout(resolve, 400));
    const entry = addFeedback({ rating, category, comment: comment.trim(), page });
    recoverFocus(() => thanksRef.current);
    setSubmitting(false);
    setSubmittedId(entry.id);
  }

  if (submittedId) {
    return (
      <div role="status" className="py-4 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden="true" />
        <h3 ref={thanksRef} tabIndex={-1} className="mt-3 text-lg font-semibold text-slate-900">
          Thanks for your feedback
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600">
          Your response has been saved on this device. In a production system it would be routed to the Learning &amp; Development team.
        </p>
        <p className="mt-2 text-xs text-slate-500">Reference: {submittedId.slice(-8).toUpperCase()}</p>
        <div className="mt-5 flex justify-center gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              recoverFocus(() => formRef.current?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]'));
              setSubmittedId(null);
              setRating(0);
              setCategory('');
              setComment('');
            }}
          >
            Send more feedback
          </Button>
          {onDone && <Button onClick={onDone}>Done</Button>}
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-5" aria-label="Feedback form">
      <div>
        <p id={ratingLabelId} className="mb-1.5 text-sm font-medium text-slate-800">
          How would you rate your experience? <span className="text-red-600" aria-hidden="true">*</span>
        </p>
        <StarRatingInput
          value={rating}
          onChange={(value) => {
            setRating(value);
            // A chosen rating is valid, so drop its error (and the group's link to it) straight away.
            setErrors((current) => ({ ...current, rating: undefined }));
          }}
          labelledBy={ratingLabelId}
          invalid={Boolean(errors.rating)}
          describedBy={errors.rating ? ratingErrorId : undefined}
        />
        {errors.rating && (
          <p id={ratingErrorId} className="mt-1.5 text-xs font-medium text-red-600">
            {errors.rating}
          </p>
        )}
      </div>

      <SelectField
        label="Feedback category"
        required
        value={category}
        error={errors.category}
        onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
      >
        <option value="" disabled>
          Choose a category
        </option>
        {FEEDBACK_CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </SelectField>

      <TextAreaField
        label="Comments"
        required
        value={comment}
        maxLength={MAX_COMMENT}
        error={errors.comment}
        hint={`${comment.length}/${MAX_COMMENT} characters. Please don’t include personal or confidential information.`}
        placeholder="What worked well, and what could be better?"
        onChange={(e) => setComment(e.target.value)}
        rows={4}
      />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting}>
          Submit feedback
        </Button>
      </div>
    </form>
  );
}
