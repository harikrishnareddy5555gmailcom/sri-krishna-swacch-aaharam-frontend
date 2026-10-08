import React from 'react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
  icon?: React.ReactNode;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
  separator?: React.ReactNode;
}

/**
 * Accessible Breadcrumb navigation following WAI-ARIA breadcrumb pattern.
 * Uses `<nav aria-label="Breadcrumb">` with an `<ol>` ordered list.
 */
export function Breadcrumbs({
  items,
  className = '',
  separator = '›',
}: BreadcrumbsProps): React.ReactElement | null {
  if (!items || items.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={`breadcrumbs ${className}`.trim()}
      style={{
        display: 'flex',
        alignItems: 'center',
        fontSize: 'var(--font-size-sm)',
        color: 'var(--color-text-subtle)',
        marginBottom: '1rem',
      }}
    >
      <ol
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.375rem',
          listStyle: 'none',
          padding: 0,
          margin: 0,
        }}
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li
              key={index}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375rem',
              }}
            >
              {index > 0 && (
                <span
                  aria-hidden="true"
                  style={{
                    color: 'var(--color-border-strong)',
                    fontSize: '0.85em',
                    userSelect: 'none',
                  }}
                >
                  {separator}
                </span>
              )}

              {isLast || !item.to ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  style={{
                    fontWeight: isLast ? 'var(--font-weight-semibold)' : 'var(--font-weight-normal)',
                    color: isLast ? 'var(--color-text)' : 'inherit',
                  }}
                >
                  {item.icon && <span style={{ marginRight: '0.25rem' }}>{item.icon}</span>}
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.to}
                  style={{
                    color: 'var(--color-primary-600)',
                    textDecoration: 'none',
                    transition: 'color var(--transition-fast)',
                  }}
                >
                  {item.icon && <span style={{ marginRight: '0.25rem' }}>{item.icon}</span>}
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface BackLinkProps {
  to: string;
  label: string;
  className?: string;
}

/**
 * Accessible back navigation link with arrow icon and consistent typography.
 */
export function BackLink({
  to,
  label,
  className = '',
}: BackLinkProps): React.ReactElement {
  return (
    <Link
      to={to}
      className={`back-link ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.375rem',
        fontSize: 'var(--font-size-sm)',
        fontWeight: 'var(--font-weight-medium)',
        color: 'var(--color-primary-600)',
        textDecoration: 'none',
        marginBottom: '1rem',
        transition: 'color var(--transition-fast)',
      }}
    >
      <span aria-hidden="true">←</span>
      <span>{label}</span>
    </Link>
  );
}
