import React, { useState, useCallback, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth, resolveAuthRedirect } from '../auth/index.js';
import { Input } from '../components/Input.js';
import { Button } from '../components/Button.js';
import { Alert } from '../components/Alert.js';
import { settingsApi } from '../api/settings.js';

import { BrandLogo } from '../components/BrandLogo.js';
import {
  ArtisanalFoliageCorner,
  ArtisanalSidebarLeafWatermark,
  ArtisanalTileIcon,
  ArtisanalScrollsIcon,
  ArtisanalBottlesIcon,
  ArtisanalLedgerIcon,
  ArtisanalShieldIcon,
} from '../components/ArtisanalIcons.js';

/* ─── Password visibility icon ───────────────────────────────────────────── */
function EyeIcon({ visible }: { visible: boolean }): React.ReactElement {
  if (visible) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" stroke="currentColor" strokeWidth="1.5"/>
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5"/>
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19M1 1l22 22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

/* ─── Google SVG icon ────────────────────────────────────────────────────── */
function GoogleIcon(): React.ReactElement {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </svg>
  );
}

/* ─── Password strength indicator ────────────────────────────────────────── */
function PasswordStrength({ password }: { password: string }): React.ReactElement | null {
  if (!password) return null;

  let strength = 0;
  if (password.length >= 8) strength++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
  if (/\d/.test(password)) strength++;
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength++;

  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['', 'var(--color-error-500)', 'var(--color-warning-500)', 'hsl(38,80%,45%)', 'var(--color-primary-600)'];

  return (
    <div style={{ marginTop: '0.375rem' }} aria-live="polite" aria-atomic="true">
      <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: '3px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: i <= strength ? colors[strength] : 'var(--color-border)',
              transition: 'background-color var(--transition-fast)',
            }}
          />
        ))}
      </div>
      <span
        style={{
          fontSize: 'var(--font-size-xs)',
          color: strength <= 1 ? 'var(--color-error-600)' : strength === 2 ? 'var(--color-warning-600)' : 'var(--color-primary-600)',
        }}
      >
        Password strength: {labels[strength]}
      </span>
    </div>
  );
}

/* ─── Field IDs ──────────────────────────────────────────────────────────── */
const FIELD_FIRST = 'register-first-name';
const FIELD_LAST = 'register-last-name';
const FIELD_EMAIL = 'register-email';
const FIELD_PASS = 'register-password';
const FIELD_CONFIRM = 'register-confirm-password';

/* ─── RegisterPage ───────────────────────────────────────────────────────── */
export default function RegisterPage(): React.ReactElement {
  const { register, loginWithGoogle, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTarget = resolveAuthRedirect(location.search, location.state, '/dashboard');

  // Feature flags
  const [featureFlags, setFeatureFlags] = useState({
    enablePhoneOtp: true,
    enableGoogleAuth: true,
  });

  useEffect(() => {
    let isMounted = true;
    settingsApi
      .getPublicFeatureFlags()
      .then((flags) => {
        if (isMounted) {
          setFeatureFlags({
            enablePhoneOtp: flags.enablePhoneOtp,
            enableGoogleAuth: flags.enableGoogleAuth,
          });
        }
      })
      .catch(() => {
        // Fallback gracefully
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // Redirect authenticated users
  React.useEffect(() => {
    if (isAuthenticated) {
      void navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTarget]);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Touched states for field-level validation
  const [touched, setTouched] = useState({
    firstName: false,
    lastName: false,
    email: false,
    password: false,
    confirmPassword: false,
  });

  const markTouched = (field: keyof typeof touched): void =>
    setTouched((t) => ({ ...t, [field]: true }));

  /* ── Validation ─────────────────────────────────────────────────────── */
  const emailError =
    touched.email && !email.trim()
      ? 'Email address is required.'
      : touched.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ? 'Please enter a valid email address.'
        : undefined;

  const firstNameError = touched.firstName && !firstName.trim() ? 'First name is required.' : undefined;
  const lastNameError = touched.lastName && !lastName.trim() ? 'Last name is required.' : undefined;

  const passwordError =
    touched.password && !password
      ? 'Password is required.'
      : touched.password && password.length < 8
        ? 'Password must be at least 8 characters.'
        : undefined;

  const confirmError =
    touched.confirmPassword && !confirmPassword
      ? 'Please confirm your password.'
      : touched.confirmPassword && confirmPassword !== password
        ? 'Passwords do not match.'
        : undefined;

  /* ── Submit ─────────────────────────────────────────────────────────── */
  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      if (isSubmitting) return;
      setTouched({ firstName: true, lastName: true, email: true, password: true, confirmPassword: true });
      setError(null);

      const emailTrimmed = email.trim();
      const firstTrimmed = firstName.trim();
      const lastTrimmed = lastName.trim();

      if (
        !firstTrimmed ||
        !lastTrimmed ||
        !emailTrimmed ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed) ||
        password.length < 8 ||
        password !== confirmPassword
      ) {
        return;
      }

      setIsSubmitting(true);
      try {
        await register({ email: emailTrimmed, password, firstName: firstTrimmed, lastName: lastTrimmed });
        void navigate(redirectTarget, { replace: true });
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Registration failed. Please try again or use a different email address.';
        setError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [email, firstName, lastName, password, confirmPassword, isSubmitting, register, redirectTarget, navigate],
  );

  /* ── Google Social Sign In ─────────────────────────────────────────── */
  const handleGoogleSignIn = async (): Promise<void> => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await loginWithGoogle('mock_google_customer');
      void navigate(redirectTarget, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── Render ─────────────────────────────────────────────────────────── */
  return (
    <div
      id="register-page"
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        fontFamily: 'var(--font-family-sans)',
      }}
    >
      {/* ── Left: Brand panel ──────────────────────────────────────────── */}
      <div
        id="register-brand-panel"
        aria-hidden="true"
        style={{
          position: 'sticky',
          top: 0,
          height: '100vh',
          maxHeight: '100vh',
          overflow: 'hidden',
          background: 'linear-gradient(180deg, #073327 0%, #0F4D3A 100%)',
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1.5px solid rgba(196, 139, 40, 0.35)',
          boxShadow: '4px 0 24px rgba(7, 51, 39, 0.15)',
        }}
      >
        {/* Subtle Botanical Leaf Vein Watermark Overlay */}
        <div
          style={{
            position: 'absolute',
            bottom: '-20px',
            right: '-10px',
            width: '280px',
            height: '480px',
            pointerEvents: 'none',
            opacity: 0.28,
            zIndex: 0,
          }}
          aria-hidden="true"
        >
          <ArtisanalSidebarLeafWatermark style={{ width: '100%', height: '100%' }} />
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            height: '100%',
            padding: '2.5rem 3rem',
            boxSizing: 'border-box',
          }}
        >
          <Link
            to="/"
            id="register-brand-logo"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              textDecoration: 'none',
              alignSelf: 'flex-start',
              flexShrink: 0,
            }}
          >
            <BrandLogo size={46} inverted={true} showText={true} />
          </Link>

          <div style={{ margin: 'auto 0', flexShrink: 0, maxWidth: '420px' }}>
            {/* Heritage Artisanal Badges Preview */}
            <div
              style={{
                display: 'flex',
                gap: '0.75rem',
                marginBottom: '1.75rem',
              }}
            >
              <ArtisanalTileIcon size={44} tilePadding={4}>
                <ArtisanalShieldIcon size={28} />
              </ArtisanalTileIcon>
              <ArtisanalTileIcon size={44} tilePadding={4}>
                <ArtisanalBottlesIcon size={28} />
              </ArtisanalTileIcon>
              <ArtisanalTileIcon size={44} tilePadding={4}>
                <ArtisanalScrollsIcon size={28} />
              </ArtisanalTileIcon>
              <ArtisanalTileIcon size={44} tilePadding={4}>
                <ArtisanalLedgerIcon size={28} />
              </ArtisanalTileIcon>
            </div>

            <blockquote
              style={{
                margin: '0 0 1.75rem 0',
                padding: 0,
                borderLeft: '3px solid #C48B28',
                paddingLeft: '1.25rem',
              }}
            >
              <p
                style={{
                  fontFamily: 'serif',
                  fontSize: 'clamp(1.25rem, 2.2vw, 1.75rem)',
                  fontWeight: 600,
                  color: '#FFFDF9',
                  lineHeight: 1.35,
                  letterSpacing: '-0.01em',
                  margin: '0 0 0.5rem 0',
                }}
              >
                Join the circle of conscious wellness.
              </p>
              <footer
                style={{
                  fontSize: '0.85rem',
                  color: '#C48B28',
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                }}
              >
                — Sri Krishna Swacch Aaharam
              </footer>
            </blockquote>

            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.875rem',
              }}
            >
              {[
                'Track cold-pressed orders and invoices',
                'Priority access to artisanal fresh batches',
                'Seamless 1-click repeat replenishment',
                'Certified farm-to-bottle purity reports',
              ].map((benefit) => (
                <li
                  key={benefit}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    fontSize: '0.9rem',
                    color: '#E8DFD1',
                  }}
                >
                  <span
                    style={{
                      width: '22px',
                      height: '22px',
                      borderRadius: '50%',
                      background: 'rgba(196, 139, 40, 0.2)',
                      border: '1.5px solid #C48B28',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M2 5l2 2 4-4" stroke="#E3B34C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── Right: Form panel ──────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '3rem 2rem',
          background: '#FAF8F4',
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '480px',
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            border: '1.5px solid #E8DFD1',
            borderRadius: '24px',
            boxShadow: '0 12px 36px rgba(7, 51, 39, 0.08)',
            padding: '2.5rem 2.25rem',
            boxSizing: 'border-box',
          }}
        >
          {/* Foliage Corner Decoration */}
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

          {/* Mobile brand logo */}
          <div
            className="auth-mobile-logo"
            style={{ display: 'none', marginBottom: '1.75rem', justifyContent: 'center' }}
          >
            <Link to="/" id="register-mobile-brand" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <BrandLogo size={44} showText={true} />
            </Link>
          </div>

          <h1
            id="register-heading"
            style={{
              fontFamily: 'serif',
              fontSize: 'clamp(1.75rem, 2.5vw, 2.2rem)',
              fontWeight: 700,
              color: '#073327',
              letterSpacing: '-0.02em',
              margin: '0 0 0.5rem 0',
            }}
          >
            Create your account
          </h1>
          <p
            style={{
              fontSize: '0.9rem',
              color: '#5C5549',
              margin: '0 0 2rem 0',
              lineHeight: 1.5,
            }}
          >
            Start your journey with pure, authentic natural foods.
          </p>

          {/* Error alert */}
          {error && (
            <div style={{ marginBottom: '1.5rem' }}>
              <Alert
                variant="error"
                id="register-error-alert"
                onDismiss={() => setError(null)}
              >
                {error}
              </Alert>
            </div>
          )}

          {/* Form */}
          <form
            id="register-form"
            onSubmit={(e) => { void handleSubmit(e); }}
            noValidate
            aria-label="Create account form"
          >
            {/* Name row */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1rem',
              }}
            >
              <Input
                id={FIELD_FIRST}
                label="First name"
                type="text"
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                onBlur={() => markTouched('firstName')}
                error={firstNameError}
                isRequired
                placeholder="Meera"
                disabled={isSubmitting}
              />
              <Input
                id={FIELD_LAST}
                label="Last name"
                type="text"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                onBlur={() => markTouched('lastName')}
                error={lastNameError}
                isRequired
                placeholder="Sharma"
                disabled={isSubmitting}
              />
            </div>

            <Input
              id={FIELD_EMAIL}
              label="Email address"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => markTouched('email')}
              error={emailError}
              isRequired
              placeholder="you@example.com"
              disabled={isSubmitting}
            />

            <Input
              id={FIELD_PASS}
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => markTouched('password')}
              error={passwordError}
              isRequired
              placeholder="Minimum 8 characters"
              disabled={isSubmitting}
              helperText={!passwordError ? undefined : undefined}
              rightIcon={
                <button
                  type="button"
                  id="register-password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                    color: 'var(--color-text-subtle)',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <EyeIcon visible={showPassword} />
                </button>
              }
            />
            {/* Password strength — rendered below Input's own form-group */}
            {touched.password && <PasswordStrength password={password} />}

            <div style={{ marginTop: touched.password && password ? '0.75rem' : '0' }}>
              <Input
                id={FIELD_CONFIRM}
                label="Confirm password"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onBlur={() => markTouched('confirmPassword')}
                error={confirmError}
                isRequired
                placeholder="Repeat your password"
                disabled={isSubmitting}
                rightIcon={
                  <button
                    type="button"
                    id="register-confirm-toggle"
                    aria-label={showConfirm ? 'Hide confirmed password' : 'Show confirmed password'}
                    aria-pressed={showConfirm}
                    onClick={() => setShowConfirm((v) => !v)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      color: 'var(--color-text-subtle)',
                      display: 'inline-flex',
                      alignItems: 'center',
                    }}
                  >
                    <EyeIcon visible={showConfirm} />
                  </button>
                }
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              id="register-submit-btn"
              isLoading={isSubmitting}
              disabled={isSubmitting}
              style={{
                width: '100%',
                marginTop: '1rem',
                minHeight: '44px',
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                color: '#FFFDF9',
                fontWeight: 600,
                boxShadow: '0 4px 14px rgba(7, 51, 39, 0.2)',
                border: '1px solid rgba(196, 139, 40, 0.3)',
              }}
            >
              {isSubmitting ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          {/* Social Auth: Google 1-Tap */}
          {featureFlags.enableGoogleAuth && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  margin: '1.5rem 0',
                }}
                aria-hidden="true"
              >
                <div style={{ flex: 1, height: '1px', backgroundColor: '#E8DFD1' }} />
                <span style={{ fontSize: '0.8rem', color: '#8A8275' }}>or sign up with</span>
                <div style={{ flex: 1, height: '1px', backgroundColor: '#E8DFD1' }} />
              </div>

              <button
                type="button"
                id="register-google-btn"
                onClick={() => { void handleGoogleSignIn(); }}
                disabled={isSubmitting}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  minHeight: '44px',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  color: '#1C1917',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  transition: 'all 0.2s ease',
                }}
              >
                <GoogleIcon />
                <span>Sign up with Google</span>
              </button>
            </>
          )}

          {/* Quick Phone OTP Login link if enabled */}
          {featureFlags.enablePhoneOtp && (
            <div
              style={{
                marginTop: '1.25rem',
                padding: '0.85rem 1.15rem',
                background: '#F4F8F5',
                border: '1.5px solid #D1E5DA',
                borderRadius: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <span style={{ fontSize: '0.825rem', color: '#073327', fontWeight: 500 }}>
                Prefer passwordless login with your mobile phone?
              </span>
              <Link
                to={redirectTarget !== '/dashboard' ? `/login?redirect=${encodeURIComponent(redirectTarget)}` : '/login'}
                style={{
                  fontSize: '0.825rem',
                  fontWeight: 700,
                  color: '#0A4A38',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Use Phone OTP →
              </Link>
            </div>
          )}

          {/* Divider if no Google auth */}
          {!featureFlags.enableGoogleAuth && (
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '1.75rem 0' }}
              aria-hidden="true"
            >
              <div style={{ flex: 1, height: '1px', backgroundColor: '#E8DFD1' }} />
              <span style={{ fontSize: '0.8rem', color: '#8A8275' }}>or</span>
              <div style={{ flex: 1, height: '1px', backgroundColor: '#E8DFD1' }} />
            </div>
          )}

          {/* Sign in link */}
          <p
            style={{ textAlign: 'center', fontSize: '0.875rem', color: '#5C5549', margin: '1.5rem 0 0 0' }}
          >
            Already have an account?{' '}
            <Link
              to={redirectTarget !== '/dashboard' ? `/login?redirect=${encodeURIComponent(redirectTarget)}` : '/login'}
              state={location.state as Record<string, unknown> | null}
              id="register-signin-link"
              style={{
                color: '#073327',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Sign in
            </Link>
          </p>

          <p
            style={{ textAlign: 'center', fontSize: '0.8rem', color: '#8A8275', marginTop: '1.25rem' }}
          >
            <Link to="/" id="register-back-home" style={{ color: '#8A8275', textDecoration: 'none' }}>
              ← Back to Sri Krishna Swacch Aaharam
            </Link>
          </p>
        </div>
      </div>

      {/* ── Responsive ──────────────────────────────────────────────────── */}
      <style>{`
        @media (max-width: 767px) {
          #register-page {
            grid-template-columns: 1fr !important;
          }
          #register-page > div:first-child {
            display: none !important;
          }
          .auth-mobile-logo {
            display: flex !important;
          }
          #register-page > div:last-child {
            padding: 2rem 1rem !important;
          }
          #register-page > div:last-child > div {
            padding: 2rem 1.25rem !important;
            border-radius: 20px !important;
          }
          #register-page > div:last-child > div form > div:first-of-type {
            grid-template-columns: 1fr !important;
          }
        }

        /* ── Dark Mode Overrides for Register Page ── */
        [data-theme='dark'] #register-page {
          background-color: var(--color-bg, #07150E) !important;
        }

        [data-theme='dark'] #register-page > div:last-child {
          background: #07150E !important;
        }

        [data-theme='dark'] #register-page > div:last-child > div {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45) !important;
        }

        [data-theme='dark'] #register-heading {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #register-page p {
          color: #A3B899 !important;
        }

        [data-theme='dark'] #register-google-btn {
          background-color: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #register-google-btn:hover {
          background-color: #143525 !important;
          border-color: #C48B28 !important;
        }

        [data-theme='dark'] #register-login-link {
          color: #F3C55C !important;
        }

        [data-theme='dark'] #register-back-home {
          color: #CAD6CF !important;
        }
      `}</style>
    </div>
  );
}
