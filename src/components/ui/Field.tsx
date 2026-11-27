import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';
import { fieldClasses } from './styles';

interface FieldWrapperProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  hideLabel?: boolean;
  children: (props: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
  className?: string;
}

export function FieldWrapper({ label, hint, error, required, hideLabel, children, className }: FieldWrapperProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className={cn('mb-1.5 block text-sm font-medium text-slate-800', hideLabel && 'sr-only')}>
        {label}
        {required && (
          <span className="text-red-600" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

type BaseFieldProps = { label: string; hint?: string; error?: string; hideLabel?: boolean; wrapperClassName?: string };

export const TextField = forwardRef<HTMLInputElement, BaseFieldProps & InputHTMLAttributes<HTMLInputElement>>(
  function TextField({ label, hint, error, hideLabel, wrapperClassName, className, required, ...rest }, ref) {
    return (
      <FieldWrapper label={label} hint={hint} error={error} required={required} hideLabel={hideLabel} className={wrapperClassName}>
        {({ id, describedBy, invalid }) => (
          <input
            ref={ref}
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            required={required}
            className={cn(fieldClasses, 'h-10', className)}
            {...rest}
          />
        )}
      </FieldWrapper>
    );
  },
);

export const TextAreaField = forwardRef<HTMLTextAreaElement, BaseFieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function TextAreaField({ label, hint, error, hideLabel, wrapperClassName, className, required, ...rest }, ref) {
    return (
      <FieldWrapper label={label} hint={hint} error={error} required={required} hideLabel={hideLabel} className={wrapperClassName}>
        {({ id, describedBy, invalid }) => (
          <textarea
            ref={ref}
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            required={required}
            className={cn(fieldClasses, 'min-h-24 py-2', className)}
            {...rest}
          />
        )}
      </FieldWrapper>
    );
  },
);

export const SelectField = forwardRef<HTMLSelectElement, BaseFieldProps & SelectHTMLAttributes<HTMLSelectElement>>(
  function SelectField({ label, hint, error, hideLabel, wrapperClassName, className, required, children, ...rest }, ref) {
    return (
      <FieldWrapper label={label} hint={hint} error={error} required={required} hideLabel={hideLabel} className={wrapperClassName}>
        {({ id, describedBy, invalid }) => (
          <div className="relative">
            <select
              ref={ref}
              id={id}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              required={required}
              className={cn(fieldClasses, 'h-10 appearance-none pr-9', className)}
              {...rest}
            >
              {children}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
          </div>
        )}
      </FieldWrapper>
    );
  },
);
