import React, { Component, type ReactNode } from 'react';
import {
  ArtisanalShieldIcon,
  ArtisanalFoliageCorner,
  ArtisanalBottlesIcon,
} from './ArtisanalIcons.js';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    this.setState({ errorInfo });
    console.error('Unhandled runtime error in UI component tree:', error, errorInfo);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleGoHome = (): void => {
    window.location.href = '/';
  };

  handleGoAdmin = (): void => {
    window.location.href = '/admin/finance';
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      const errorMsg = this.state.error?.message || 'An unexpected application error occurred.';

      return (
        <main
          id="global-error-boundary-page"
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem 1.25rem',
            backgroundColor: '#FAF8F4',
            fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '560px',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              border: '1.5px solid #E8DFD1',
              borderRadius: '24px',
              boxShadow: '0 16px 40px rgba(7, 51, 39, 0.09)',
              padding: 'clamp(2rem, 5vw, 3rem) clamp(1.25rem, 4vw, 2.5rem)',
              textAlign: 'center',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Foliage corner accent */}
            <div
              style={{
                position: 'absolute',
                top: '-4px',
                right: '-4px',
                opacity: 0.85,
                pointerEvents: 'none',
              }}
              aria-hidden="true"
            >
              <ArtisanalFoliageCorner size={64} color="#073327" goldColor="#C48B28" />
            </div>

            {/* Error badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.35rem 0.85rem',
                  borderRadius: '9999px',
                  backgroundColor: '#FEF2F2',
                  border: '1.2px solid #FECACA',
                  color: '#991B1B',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                }}
              >
                <ArtisanalShieldIcon size={16} />
                Application Issue · పునఃప్రయత్నించండి
              </span>
            </div>

            <h1
              id="error-boundary-heading"
              style={{
                fontFamily: 'serif',
                fontSize: 'clamp(1.6rem, 3.5vw, 2.1rem)',
                fontWeight: 700,
                color: '#073327',
                margin: '0 0 0.75rem 0',
                letterSpacing: '-0.02em',
              }}
            >
              Something Unexpected Occurred
            </h1>

            {/* Error explanation box */}
            <div
              style={{
                textAlign: 'left',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E8DFD1',
                borderRadius: '16px',
                padding: '1.15rem 1.25rem',
                margin: '1.25rem 0 1.5rem 0',
                fontSize: '0.875rem',
                lineHeight: 1.6,
                color: '#4A4337',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
              }}
            >
              <div style={{ fontSize: '0.8rem', color: '#78716C', fontWeight: 600, marginBottom: '0.35rem' }}>
                Reason for Error:
              </div>
              <div style={{ fontWeight: 600, color: '#991B1B', wordBreak: 'break-word', marginBottom: '0.5rem' }}>
                {errorMsg}
              </div>
              <p style={{ margin: 0, color: '#57534E', fontSize: '0.825rem' }}>
                We apologize for the inconvenience. Your data remains secure. You can reload this view or navigate back to the main page.
              </p>

              {/* Technical details accordion */}
              <button
                type="button"
                onClick={() => this.setState((prev) => ({ showDetails: !prev.showDetails }))}
                style={{
                  marginTop: '0.75rem',
                  background: 'none',
                  border: 'none',
                  color: '#073327',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: 0,
                  textDecoration: 'underline',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
              >
                {this.state.showDetails ? 'Hide Diagnostic Details ▲' : 'Show Diagnostic Details ▼'}
              </button>

              {this.state.showDetails && (
                <pre
                  style={{
                    marginTop: '0.5rem',
                    padding: '0.75rem',
                    backgroundColor: '#F5F2EB',
                    borderRadius: '8px',
                    fontSize: '0.72rem',
                    color: '#292524',
                    overflowX: 'auto',
                    whiteSpace: 'pre-wrap',
                    maxHeight: '140px',
                    overflowY: 'auto',
                  }}
                >
                  {this.state.error?.stack || String(this.state.error)}
                </pre>
              )}
            </div>

            {/* Action buttons */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                alignItems: 'stretch',
              }}
            >
              <button
                type="button"
                id="error-boundary-reload-btn"
                onClick={this.handleReload}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.5rem',
                  minHeight: '46px',
                  borderRadius: '9999px',
                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                  color: '#FFFDF9',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  border: '1px solid rgba(196, 139, 40, 0.4)',
                  boxShadow: '0 4px 14px rgba(7, 51, 39, 0.2)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <span>🔄</span>
                <span>Reload Page / మళ్లీ లోడ్ చేయండి</span>
              </button>

              <button
                type="button"
                id="error-boundary-home-btn"
                onClick={this.handleGoHome}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.7rem 1.5rem',
                  minHeight: '44px',
                  borderRadius: '9999px',
                  background: '#FFFFFF',
                  color: '#073327',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  border: '1.5px solid #D1E5DA',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                ← Return to Home Page
              </button>

              {/* Quick shortcut if this was an admin page */}
              {window.location.pathname.startsWith('/admin') && (
                <button
                  type="button"
                  id="error-boundary-finance-btn"
                  onClick={this.handleGoAdmin}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem',
                    padding: '0.6rem 1.25rem',
                    minHeight: '40px',
                    borderRadius: '9999px',
                    background: 'rgba(196, 139, 40, 0.1)',
                    color: '#78350F',
                    fontWeight: 600,
                    fontSize: '0.825rem',
                    border: '1px solid rgba(196, 139, 40, 0.3)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <span>📊</span>
                  <span>Go to Admin Finance</span>
                </button>
              )}
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
