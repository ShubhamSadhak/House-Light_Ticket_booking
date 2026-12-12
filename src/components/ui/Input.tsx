import React, { useId } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
  prefixNode?: React.ReactNode;
  suffixNode?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, helperText, error, prefixNode, suffixNode, id, className = '', ...rest }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const msgId = `${inputId}-desc`;
    const hasMessage = Boolean(error || helperText);

    return (
      <div className="flex flex-col gap-1.5 w-full">
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-[var(--text)] select-none"
        >
          {label}
        </label>
        <div
          className={`flex items-center rounded-lg border bg-[var(--surface-2)] transition-colors duration-150 focus-within:ring-2 focus-within:ring-[var(--primary)] focus-within:border-[var(--primary)] ${
            error ? 'border-[var(--danger)]' : 'border-[var(--border)]'
          }`}
        >
          {prefixNode && (
            <span className="pl-3.5 text-sm font-medium text-[var(--text-muted)] select-none shrink-0">
              {prefixNode}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={hasMessage ? msgId : undefined}
            className={`w-full min-h-[44px] bg-transparent px-3.5 py-2 text-base text-[var(--text)] placeholder:text-[var(--text-muted)]/70 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${
              prefixNode ? 'pl-2' : ''
            } ${suffixNode ? 'pr-2' : ''} ${className}`}
            {...rest}
          />
          {suffixNode && <div className="pr-2 flex items-center shrink-0">{suffixNode}</div>}
        </div>
        {error ? (
          <p id={msgId} role="alert" className="text-xs font-medium text-[var(--danger)]">
            {error}
          </p>
        ) : helperText ? (
          <p id={msgId} className="text-xs text-[var(--text-muted)]">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = 'Input';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  helperText?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, helperText, error, options, id, className = '', ...rest }, ref) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const msgId = `${selectId}-desc`;
    const hasMessage = Boolean(error || helperText);

    return (
      <div className="flex flex-col gap-1.5 w-full">
        <label htmlFor={selectId} className="text-sm font-medium text-[var(--text)] select-none">
          {label}
        </label>
        <select
          ref={ref}
          id={selectId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={hasMessage ? msgId : undefined}
          className={`w-full min-h-[44px] rounded-lg border bg-[var(--surface-2)] px-3.5 py-2 text-base text-[var(--text)] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)] disabled:opacity-50 ${
            error ? 'border-[var(--danger)]' : 'border-[var(--border)]'
          } ${className}`}
          {...rest}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[var(--surface)] text-[var(--text)]">
              {opt.label}
            </option>
          ))}
        </select>
        {error ? (
          <p id={msgId} role="alert" className="text-xs font-medium text-[var(--danger)]">
            {error}
          </p>
        ) : helperText ? (
          <p id={msgId} className="text-xs text-[var(--text-muted)]">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);
Select.displayName = 'Select';
