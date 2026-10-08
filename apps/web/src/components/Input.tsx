import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string | undefined;
  error?: string | undefined;
  helperText?: string | undefined;
  isRequired?: boolean | undefined;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      isRequired,
      leftIcon,
      rightIcon,
      id,
      className = '',
      style,
      disabled,
      ...props
    },
    ref,
  ) => {
    const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
    const errorId = error && inputId ? `${inputId}-error` : undefined;
    const helperId = helperText && inputId ? `${inputId}-helper` : undefined;

    return (
      <div className="form-group" style={style}>
        {label && (
          <label
            htmlFor={inputId}
            className={`form-label ${isRequired ? 'form-label--required' : ''}`.trim()}
          >
            {label}
          </label>
        )}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          {leftIcon && (
            <span
              style={{
                position: 'absolute',
                left: '0.75rem',
                display: 'inline-flex',
                alignItems: 'center',
                color: 'var(--color-text-subtle)',
                pointerEvents: 'none',
              }}
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={
              [errorId, helperId].filter(Boolean).join(' ') || undefined
            }
            className={`form-input ${error ? 'form-input--error' : ''} ${className}`.trim()}
            style={{
              paddingLeft: leftIcon ? '2.25rem' : '0.875rem',
              paddingRight: rightIcon ? '2.25rem' : '0.875rem',
            }}
            {...props}
          />
          {rightIcon && (
            <span
              style={{
                position: 'absolute',
                right: '0.75rem',
                display: 'inline-flex',
                alignItems: 'center',
                color: 'var(--color-text-subtle)',
              }}
            >
              {rightIcon}
            </span>
          )}
        </div>
        {error && (
          <span id={errorId} className="form-error" role="alert">
            <span aria-hidden="true">⚠️</span>
            <span>{error}</span>
          </span>
        )}
        {!error && helperText && (
          <span id={helperId} className="form-helper">
            {helperText}
          </span>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
