import React from 'react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  id?: string;
}

export function EmptyState({
  icon = '📦',
  title,
  description,
  action,
  id,
}: EmptyStateProps): React.ReactElement {
  return (
    <div
      id={id}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '3rem 1.5rem',
        borderRadius: 'var(--radius-xl)',
        backgroundColor: 'var(--color-bg-subtle)',
        border: '1px dashed var(--color-border-strong)',
      }}
    >
      <div style={{ fontSize: '2.5rem', marginBottom: '1rem', lineHeight: 1 }} aria-hidden="true">
        {icon}
      </div>
      <h3
        style={{
          fontSize: 'var(--font-size-lg)',
          fontWeight: 'var(--font-weight-semibold)',
          color: 'var(--color-text)',
          margin: '0 0 0.5rem 0',
        }}
      >
        {title}
      </h3>
      {description && (
        <p
          style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-text-subtle)',
            maxWidth: '420px',
            margin: '0 0 1.5rem 0',
            lineHeight: 'var(--line-height-relaxed)',
          }}
        >
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
}
