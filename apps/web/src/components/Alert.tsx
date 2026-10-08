import React from 'react';

export type AlertVariant = 'error' | 'warning' | 'success' | 'info' | 'information';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
  onDismiss?: () => void;
  children: React.ReactNode;
}

interface AlertStyleConfig {
  bg: string;
  border: string;
  color: string;
  icon: string;
}

const alertStyles: Record<'error' | 'warning' | 'success' | 'info', AlertStyleConfig> = {
  error: {
    bg: 'var(--color-error-50)',
    border: '1px solid var(--color-error-200)',
    color: 'var(--color-error-600)',
    icon: '⚠️',
  },
  warning: {
    bg: 'var(--color-warning-50)',
    border: '1px solid var(--color-warning-200)',
    color: 'var(--color-warning-600)',
    icon: '⚠️',
  },
  success: {
    bg: 'var(--color-success-50)',
    border: '1px solid var(--color-success-200)',
    color: 'var(--color-success-600)',
    icon: '✅',
  },
  info: {
    bg: 'var(--color-info-50)',
    border: '1px solid var(--color-info-200)',
    color: 'var(--color-info-600)',
    icon: 'ℹ️',
  },
};

export function Alert({
  variant = 'info',
  title,
  onDismiss,
  className = '',
  style,
  children,
  ...props
}: AlertProps): React.ReactElement {
  const normalizedVariant = variant === 'information' ? 'info' : variant;
  const styles = alertStyles[normalizedVariant] ?? alertStyles.info;

  return (
    <div
      role="alert"
      className={`alert alert--${normalizedVariant} ${className}`.trim()}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.75rem',
        padding: '0.875rem 1rem',
        borderRadius: 'var(--radius-lg)',
        backgroundColor: styles.bg,
        border: styles.border,
        color: styles.color,
        fontSize: 'var(--font-size-sm)',
        lineHeight: 'var(--line-height-normal)',
        ...style,
      }}
      {...props}
    >
      <span style={{ fontSize: '1.1em', flexShrink: 0, marginTop: '1px' }} aria-hidden="true">
        {styles.icon}
      </span>
      <div style={{ flex: 1 }}>
        {title && <div style={{ fontWeight: 'var(--font-weight-semibold)', marginBottom: '0.25rem' }}>{title}</div>}
        <div>{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '0.25rem',
            color: 'inherit',
            opacity: 0.75,
            fontSize: '1rem',
            lineHeight: 1,
            borderRadius: 'var(--radius-sm)',
          }}
        >
          ✕
        </button>
      )}
    </div>
  );
}
