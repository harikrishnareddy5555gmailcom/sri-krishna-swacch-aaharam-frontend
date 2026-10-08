import React from 'react';
import { Header } from './Header.js';
import { Footer } from './Footer.js';

export interface PageShellProps {
  children: React.ReactNode;
  /** Optional page title */
  title?: string;
  /** Optional page description or subtitle */
  description?: string;
  /** Optional action elements to render in the header banner alongside title */
  headerActions?: React.ReactNode;
  /** Include the footer (default: true) */
  footer?: boolean;
  /** Background override — defaults to var(--color-bg-subtle) */
  background?: string;
  /** id forwarded to the <main> element (defaults to 'main-content') */
  mainId?: string;
  /** Additional padding for the main content area (default: '2.5rem 0') */
  mainPadding?: string;
  /** Additional custom class names for the shell wrapper */
  className?: string;
}

/**
 * PageShell — Standard authenticated-page layout.
 *
 * Provides:
 * - Responsive container with consistent horizontal and vertical spacing
 * - Integrated skip-to-content keyboard accessibility
 * - Optional page title & description banner
 * - Header and Footer
 * - Zero route or business logic
 */
export function PageShell({
  children,
  title,
  description,
  headerActions,
  footer = true,
  background = 'var(--color-bg-subtle)',
  mainId = 'main-content',
  mainPadding = '2.5rem 0',
  className = '',
}: PageShellProps): React.ReactElement {
  return (
    <div
      className={`page-shell ${className}`.trim()}
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: background,
        fontFamily: 'var(--font-family-sans)',
      }}
    >
      <Header skipTargetId={mainId} />

      <main
        id={mainId}
        tabIndex={-1}
        style={{
          flex: 1,
          padding: mainPadding,
          outline: 'none',
        }}
      >
        {title && (
          <div className="container" style={{ marginBottom: '1.75rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div>
                <h1
                  style={{
                    fontSize: 'var(--font-size-3xl)',
                    fontWeight: 'var(--font-weight-bold)',
                    color: 'var(--color-text)',
                    margin: 0,
                    lineHeight: 'var(--line-height-tight)',
                  }}
                >
                  {title}
                </h1>
                {description && (
                  <p
                    style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-text-subtle)',
                      marginTop: '0.375rem',
                      marginBottom: 0,
                      lineHeight: 'var(--line-height-relaxed)',
                    }}
                  >
                    {description}
                  </p>
                )}
              </div>
              {headerActions && <div>{headerActions}</div>}
            </div>
          </div>
        )}
        {children}
      </main>

      {footer && <Footer />}
    </div>
  );
}
