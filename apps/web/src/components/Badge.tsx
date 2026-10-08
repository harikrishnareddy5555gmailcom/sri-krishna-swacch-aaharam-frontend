import React from 'react';

export type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'accent';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  children: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, { bg: string; color: string; border?: string }> = {
  success: {
    bg: 'var(--color-success-50)',
    color: 'var(--color-success-600)',
    border: '1px solid var(--color-success-200)',
  },
  warning: {
    bg: 'var(--color-warning-50)',
    color: 'var(--color-warning-600)',
    border: '1px solid var(--color-warning-200)',
  },
  error: {
    bg: 'var(--color-error-50)',
    color: 'var(--color-error-600)',
    border: '1px solid var(--color-error-200)',
  },
  info: {
    bg: 'var(--color-info-50)',
    color: 'var(--color-info-600)',
    border: '1px solid var(--color-info-200)',
  },
  neutral: {
    bg: 'var(--color-neutral-100)',
    color: 'var(--color-neutral-700)',
    border: '1px solid var(--color-neutral-200)',
  },
  accent: {
    bg: 'var(--color-accent-50)',
    color: 'var(--color-accent-700)',
    border: '1px solid var(--color-accent-200)',
  },
};

export function Badge({
  variant = 'neutral',
  size = 'md',
  className = '',
  style,
  children,
  ...props
}: BadgeProps): React.ReactElement {
  const styles = variantStyles[variant];

  return (
    <span
      className={`badge badge--${variant} ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.25rem',
        padding: size === 'sm' ? '0.125rem 0.375rem' : '0.25rem 0.625rem',
        fontSize: size === 'sm' ? 'var(--font-size-2xs)' : 'var(--font-size-xs)',
        fontWeight: 'var(--font-weight-semibold)',
        lineHeight: 1,
        borderRadius: 'var(--radius-full)',
        backgroundColor: styles.bg,
        color: styles.color,
        border: styles.border,
        whiteSpace: 'nowrap',
        ...style,
      }}
      {...props}
    >
      {children}
    </span>
  );
}
