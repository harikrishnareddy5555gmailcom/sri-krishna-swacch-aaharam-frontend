import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth, resolveAuthRedirect } from '../auth/index.js';
import { Input } from '../components/Input.js';
import { Button } from '../components/Button.js';
import { Alert } from '../components/Alert.js';
import { authApi } from '../api/auth.api.js';
import { settingsApi } from '../api/settings.js';

import { BrandLogo } from '../components/BrandLogo.js';
import {
  ArtisanalLedgerIcon,
  ArtisanalBottlesIcon,
  ArtisanalScrollsIcon,
  ArtisanalGearsIcon,
  ArtisanalShieldIcon,
  ArtisanalFoliageCorner,
  ArtisanalSidebarLeafWatermark,
  ArtisanalTileIcon,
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

/* ─── Form field ids ─────────────────────────────────────────────────────── */
const FIELD_EMAIL = 'login-email';
const FIELD_PASS = 'login-password';
const FIELD_PHONE = 'login-phone';
const FIELD_OTP = 'login-otp';

/* ─── LoginPage ──────────────────────────────────────────────────────────── */
export default function LoginPage(): React.ReactElement {
  const { login, loginWithPhoneOtp, loginWithGoogle, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || new URLSearchParams(location.search).get('redirect') || '/dashboard';

  // Feature flags
  const [featureFlags, setFeatureFlags] = useState({
    enablePhoneOtp: true,
    enableGoogleAuth: true,
  });

  // Auth Mode: 'password' or 'phone'
  const [authMode, setAuthMode] = useState<'password' | 'phone'>('password');

  // Email/Password state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  // Phone OTP state
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpStep, setOtpStep] = useState<'request' | 'verify'>('request');
  const [countdown, setCountdown] = useState(0);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [otpTouched, setOtpTouched] = useState(false);

  // General state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const otpRef = useRef<HTMLInputElement>(null);

  // Fetch Public Feature Flags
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
          if (!flags.enablePhoneOtp && authMode === 'phone') {
            setAuthMode('password');
          }
        }
      })
      .catch(() => {
        // Fallback gracefully to default
      });
    return () => {
      isMounted = false;
    };
  }, [authMode]);

  // Resend Countdown Timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      const target = resolveAuthRedirect(location.search, location.state, user.role);
      void navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate, location.search, location.state]);

  const handleQuickFill = (roleEmail: string, rolePass: string): void => {
    setEmail(roleEmail);
    setPassword(rolePass);
    setEmailTouched(true);
    setPasswordTouched(true);
    setAuthMode('password');
    setError(null);
    setInfoNotice(`Selected credentials for ${roleEmail}. Click "Sign in" to authenticate.`);
  };

  /* ── Validation ─────────────────────────────────────────────────────── */
  const emailError =
    emailTouched && !email.trim()
      ? 'Email address is required.'
      : emailTouched && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ? 'Please enter a valid email address.'
        : undefined;

  const passwordError =
    passwordTouched && !password ? 'Password is required.' : undefined;

  const cleanPhone = phone.replace(/\D/g, '');
  const phoneError =
    phoneTouched && !cleanPhone
      ? 'Phone number is required.'
      : phoneTouched && (cleanPhone.length !== 10 || !/^[6-9]/.test(cleanPhone))
        ? 'Please enter a valid 10-digit Indian mobile number.'
        : undefined;

  const otpError =
    otpTouched && (!otpCode.trim() || otpCode.trim().length !== 6)
      ? 'Enter the 6-digit OTP received.'
      : undefined;

  /* ── Password Submit ────────────────────────────────────────────────── */
  const handlePasswordSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      if (isSubmitting) return;
      setEmailTouched(true);
      setPasswordTouched(true);
      setError(null);
      setInfoNotice(null);

      const emailTrimmed = email.trim();
      if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
        emailRef.current?.focus();
        return;
      }
      if (!password) {
        passwordRef.current?.focus();
        return;
      }

      setIsSubmitting(true);
      try {
        const loggedInUser = await login(emailTrimmed, password);
        const role = loggedInUser?.role || user?.role;
        const target = resolveAuthRedirect(location.search, location.state, role);
        void navigate(target, { replace: true });
      } catch (err: unknown) {
        const raw = err instanceof Error ? err.message : '';
        const message =
          raw.includes('ThrottlerException') || raw.toLowerCase().includes('too many requests')
            ? 'Too many sign-in attempts. Please wait a moment and try again.'
            : raw || 'Login failed. Please check your credentials and try again.';
        setError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [email, password, isSubmitting, login, location.search, location.state, navigate, user],
  );

  /* ── Phone OTP: Request OTP ─────────────────────────────────────────── */
  const handleRequestOtp = async (e?: React.FormEvent): Promise<void> => {
    if (e) e.preventDefault();
    if (isSubmitting) return;
    setPhoneTouched(true);
    setError(null);
    setInfoNotice(null);

    if (cleanPhone.length !== 10 || !/^[6-9]/.test(cleanPhone)) {
      phoneRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authApi.requestPhoneOtp(cleanPhone);
      setOtpStep('verify');
      setCountdown(res.data.expiresInSeconds || 60);
      setInfoNotice(
        `OTP sent to +91 ${cleanPhone}. (Dev fallback: use master code 123456 or check console)`
      );
      setTimeout(() => otpRef.current?.focus(), 100);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send verification OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── Phone OTP: Verify & Sign In ────────────────────────────────────── */
  const handleVerifyOtp = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (isSubmitting) return;
    setOtpTouched(true);
    setError(null);

    if (otpCode.trim().length !== 6) {
      otpRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const loggedInUser = await loginWithPhoneOtp({
        phone: cleanPhone,
        otp: otpCode.trim(),
      });
      const role = loggedInUser?.role || user?.role;
      const target = resolveAuthRedirect(location.search, location.state, role);
      void navigate(target, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid or expired OTP code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── Google Social Sign In ─────────────────────────────────────────── */
  const handleGoogleSignIn = async (): Promise<void> => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    setInfoNotice(null);
    try {
      // In zero-cost development, authenticate with Google test profile
      const loggedInUser = await loginWithGoogle('mock_google_customer');
      const role = loggedInUser?.role || user?.role;
      const target = resolveAuthRedirect(location.search, location.state, role);
      void navigate(target, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="login-page"
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        backgroundColor: '#FAF8F4',
        fontFamily: 'var(--font-family-sans)',
        overflowX: 'hidden',
      }}
    >
      {/* ── Left: Brand panel ──────────────────────────────────────────── */}
      <div
        id="login-brand-panel"
        aria-hidden="true"
        style={{
          position: 'sticky',
          top: 0,
          height: '100vh',
          minHeight: '100vh',
          maxHeight: '100vh',
          overflowY: 'auto',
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
            justifyContent: 'center',
            alignItems: 'center',
            height: '100%',
            minHeight: '100vh',
            padding: '2.5rem 2.5rem',
            boxSizing: 'border-box',
            textAlign: 'center',
          }}
        >
          {/* Centered Large Brand Logo & Crest */}
          <Link
            to="/"
            id="auth-brand-logo"
            aria-label="Sri Krishna Swacch Aaharam Home"
            style={{
              textDecoration: 'none',
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginBottom: '1.5rem',
              transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.06)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
          >
            <div
              style={{
                position: 'relative',
                padding: '8px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(244, 211, 137, 0.45) 0%, rgba(196, 139, 40, 0.25) 50%, rgba(7, 51, 39, 0.4) 100%)',
                boxShadow: '0 12px 36px rgba(0, 0, 0, 0.4), 0 0 24px rgba(196, 139, 40, 0.35)',
                border: '2.5px solid rgba(244, 211, 137, 0.75)',
              }}
            >
              <img
                src="/logo-clean.jpg"
                alt="Sri Krishna Swacch Aaharam"
                style={{
                  width: '120px',
                  height: '120px',
                  borderRadius: '50%',
                  objectFit: 'contain',
                  display: 'block',
                  backgroundColor: '#073327',
                  boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.3)',
                }}
              />
            </div>
          </Link>

          {/* Large Centered Brand Name */}
          <h1
            style={{
              fontFamily: 'serif',
              fontSize: 'clamp(1.85rem, 2.8vw, 2.5rem)',
              fontWeight: 800,
              color: '#FFFDF9',
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
              margin: '0 0 0.5rem 0',
              textAlign: 'center',
              textShadow: '0 2px 10px rgba(0, 0, 0, 0.4)',
            }}
          >
            Sri Krishna Swacch Aaharam
          </h1>

          {/* Elegant Tagline in Gold */}
          <p
            style={{
              fontSize: 'clamp(0.95rem, 1.25vw, 1.15rem)',
              fontWeight: 600,
              color: '#F4D389',
              letterSpacing: '0.05em',
              margin: '0 0 1.75rem 0',
              textAlign: 'center',
              textTransform: 'uppercase',
            }}
          >
            Cold Pressed Oils &amp; Natural Foods
          </p>

          {/* Heritage Quote Box */}
          <div
            style={{
              maxWidth: '380px',
              width: '100%',
              background: 'rgba(255, 255, 255, 0.06)',
              backdropFilter: 'blur(10px)',
              border: '1.5px solid rgba(196, 139, 40, 0.35)',
              borderRadius: '20px',
              padding: '1.35rem 1.75rem',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
              margin: '0 auto 2rem auto',
            }}
          >
            <p
              style={{
                fontFamily: 'serif',
                fontSize: '1.1rem',
                fontStyle: 'italic',
                color: '#FAF6ED',
                lineHeight: 1.5,
                margin: '0 0 0.75rem 0',
              }}
            >
              "Traditional Marachekku Wood-Pressed Oils, single-origin natural harvest, delivered pure to your home."
            </p>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.74rem',
                fontWeight: 700,
                color: '#F4D389',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              <span>✦</span> 100% Pure • Traditional Chekku <span>✦</span>
            </div>
          </div>

          {/* Footer promise */}
          <div
            style={{
              fontSize: '0.8rem',
              color: 'rgba(218, 235, 226, 0.7)',
              letterSpacing: '0.03em',
              textAlign: 'center',
              flexShrink: 0,
            }}
          >
            Traditional Marachekku Methods • Zero Additives • 100% Pure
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
          padding: '1.5rem',
          background: 'radial-gradient(ellipse at 80% 20%, rgba(196, 139, 40, 0.05) 0%, #FAF8F4 70%)',
          minHeight: '100vh',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '430px',
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            border: '1.5px solid #E8DFD1',
            borderRadius: '20px',
            boxShadow: '0 16px 44px -10px rgba(7, 51, 39, 0.1), 0 2px 6px rgba(0,0,0,0.03)',
            padding: '1.75rem 2rem',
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
            <ArtisanalFoliageCorner size={60} color="#073327" goldColor="#C48B28" />
          </div>

          {/* Mobile brand logo */}
          <div
            className="auth-mobile-logo"
            style={{ display: 'none', marginBottom: '1.25rem', textAlign: 'center' }}
          >
            <Link to="/" id="auth-mobile-brand" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <BrandLogo size={40} showText={true} />
            </Link>
          </div>

          {/* Heading */}
          <h1
            id="login-heading"
            style={{
              fontFamily: 'serif',
              fontSize: '1.65rem',
              fontWeight: 700,
              color: '#073327',
              letterSpacing: '-0.02em',
              margin: '0 0 0.25rem 0',
            }}
          >
            Welcome back
          </h1>
          <p
            style={{
              fontSize: '0.8rem',
              color: '#5C6E66',
              margin: '0 0 1rem 0',
              lineHeight: 1.45,
            }}
          >
            Sign in to manage orders, catalog, and governance.
          </p>

          {/* ── Admin & Staff Quick Access Bar (Compact 1-row) ── */}
          <div
            style={{
              background: 'rgba(245, 239, 230, 0.5)',
              border: '1px solid #E8DFD1',
              borderRadius: '12px',
              padding: '0.45rem 0.75rem',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#C48B28', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', whiteSpace: 'nowrap' }}>
              <ArtisanalShieldIcon size={14} /> 1-Click Fill
            </span>
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleQuickFill('superadmin@vishkaraa.local', 'Vishkaraa@Dev123')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.3rem 0.65rem',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  borderRadius: '9999px',
                  border: '1px solid rgba(196, 139, 40, 0.4)',
                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                  color: '#FFFDF9',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <span>🛡️</span> Super Admin
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('admin@vishkaraa.local', 'Vishkaraa@Dev123')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  padding: '0.3rem 0.65rem',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  borderRadius: '9999px',
                  border: '1px solid #C48B28',
                  background: 'linear-gradient(135deg, #C48B28 0%, #A67118 100%)',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <span>⚙️</span> Admin
              </button>
            </div>
          </div>

          {/* Mode Tabs (if phone OTP feature flag is enabled) */}
          {featureFlags.enablePhoneOtp && (
            <div
              style={{
                display: 'flex',
                backgroundColor: '#F3EFE6',
                borderRadius: '9999px',
                padding: '0.25rem',
                marginBottom: '1rem',
                gap: '0.25rem',
              }}
            >
              <button
                type="button"
                id="login-tab-password"
                onClick={() => {
                  setAuthMode('password');
                  setError(null);
                  setInfoNotice(null);
                }}
                style={{
                  flex: 1,
                  padding: '0.45rem 0.65rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  borderRadius: '9999px',
                  border: 'none',
                  cursor: 'pointer',
                  background: authMode === 'password' ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)' : 'transparent',
                  color: authMode === 'password' ? '#FFFDF9' : '#5C6E66',
                  boxShadow: authMode === 'password' ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                  transition: 'all 0.15s ease',
                  minHeight: '34px',
                }}
              >
                ✉️ Email &amp; Password
              </button>
              <button
                type="button"
                id="login-tab-phone"
                onClick={() => {
                  setAuthMode('phone');
                  setError(null);
                  setInfoNotice(null);
                }}
                style={{
                  flex: 1,
                  padding: '0.45rem 0.65rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  borderRadius: '9999px',
                  border: 'none',
                  cursor: 'pointer',
                  background: authMode === 'phone' ? 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)' : 'transparent',
                  color: authMode === 'phone' ? '#FFFDF9' : '#5C6E66',
                  boxShadow: authMode === 'phone' ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                  transition: 'all 0.15s ease',
                  minHeight: '34px',
                }}
              >
                📱 Mobile OTP
              </button>
            </div>
          )}
          {/* Alerts */}
          {error && (
            <div style={{ marginBottom: '1.25rem' }}>
              <Alert variant="error" id="login-error-alert" onDismiss={() => setError(null)}>
                {error}
              </Alert>
            </div>
          )}

          {infoNotice && (
            <div
              role="status"
              style={{
                marginBottom: '1.25rem',
                backgroundColor: '#ecfdf5',
                border: '1px solid #a7f3d0',
                borderRadius: '0.5rem',
                padding: '0.75rem 1rem',
                color: '#065f46',
                fontSize: '0.825rem',
                lineHeight: 1.4,
              }}
            >
              ✓ {infoNotice}
            </div>
          )}

          {/* Mode 1: Email & Password */}
          {authMode === 'password' ? (
            <form
              id="login-form"
              onSubmit={(e) => { void handlePasswordSubmit(e); }}
              noValidate
              aria-label="Login form"
            >
              <Input
                ref={emailRef}
                id={FIELD_EMAIL}
                label="Email address"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setEmailTouched(true)}
                error={emailError}
                isRequired
                placeholder="you@example.com"
                disabled={isSubmitting}
              />

              <div style={{ position: 'relative' }}>
                <Input
                  ref={passwordRef}
                  id={FIELD_PASS}
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setPasswordTouched(true)}
                  error={passwordError}
                  isRequired
                  placeholder="Enter your password"
                  disabled={isSubmitting}
                  rightIcon={
                    <button
                      type="button"
                      id="login-password-toggle"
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
                      tabIndex={0}
                    >
                      <EyeIcon visible={showPassword} />
                    </button>
                  }
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                id="login-submit-btn"
                isLoading={isSubmitting}
                disabled={isSubmitting}
                style={{ width: '100%', marginTop: '0.5rem' }}
              >
                {isSubmitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          ) : (
            /* Mode 2: Phone OTP Authentication */
            <div>
              {otpStep === 'request' ? (
                <form
                  id="phone-otp-request-form"
                  onSubmit={(e) => { void handleRequestOtp(e); }}
                  noValidate
                >
                  <div style={{ position: 'relative' }}>
                    <Input
                      ref={phoneRef}
                      id={FIELD_PHONE}
                      label="Mobile Phone Number"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      onBlur={() => setPhoneTouched(true)}
                      error={phoneError}
                      isRequired
                      placeholder="e.g. 9876543210"
                      disabled={isSubmitting}
                      helperText="Enter 10-digit Indian mobile number (+91)"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    id="phone-request-otp-btn"
                    isLoading={isSubmitting}
                    disabled={isSubmitting}
                    style={{ width: '100%', marginTop: '0.75rem' }}
                  >
                    {isSubmitting ? 'Sending OTP…' : 'Send Verification OTP'}
                  </Button>
                </form>
              ) : (
                <form
                  id="phone-otp-verify-form"
                  onSubmit={(e) => { void handleVerifyOtp(e); }}
                  noValidate
                >
                  <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', color: '#4b5563' }}>
                      Sent to: <strong>+91 {cleanPhone}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep('request');
                        setOtpCode('');
                        setError(null);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-primary-600)',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      Change Number
                    </button>
                  </div>

                  <Input
                    ref={otpRef}
                    id={FIELD_OTP}
                    label="6-Digit Verification Code"
                    type="text"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    onBlur={() => setOtpTouched(true)}
                    error={otpError}
                    isRequired
                    placeholder="123456"
                    disabled={isSubmitting}
                  />

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem', marginBottom: '1rem' }}>
                    <button
                      type="button"
                      disabled={countdown > 0 || isSubmitting}
                      onClick={() => { void handleRequestOtp(); }}
                      style={{
                        background: 'none',
                        border: 'none',
                        fontSize: '0.8rem',
                        color: countdown > 0 ? '#9ca3af' : 'var(--color-primary-600)',
                        cursor: countdown > 0 ? 'not-allowed' : 'pointer',
                        fontWeight: 600,
                        padding: 0,
                      }}
                    >
                      {countdown > 0 ? `Resend OTP in ${countdown}s` : 'Resend OTP'}
                    </button>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    id="phone-verify-otp-btn"
                    isLoading={isSubmitting}
                    disabled={isSubmitting}
                    style={{ width: '100%' }}
                  >
                    {isSubmitting ? 'Verifying…' : 'Verify & Sign In'}
                  </Button>
                </form>
              )}
            </div>
          )}

          {/* Social Auth: Google 1-Tap */}
          {featureFlags.enableGoogleAuth && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  margin: '1rem 0',
                }}
                aria-hidden="true"
              >
                <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--color-border)' }} />
                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>or continue with</span>
                <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--color-border)' }} />
              </div>

              <button
                type="button"
                id="login-google-btn"
                onClick={() => { void handleGoogleSignIn(); }}
                disabled={isSubmitting}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.65rem',
                  padding: '0.55rem 1.25rem',
                  borderRadius: '9999px',
                  border: '1.5px solid #E8DFD1',
                  backgroundColor: '#FFFFFF',
                  color: '#073327',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
                  minHeight: '40px',
                  transition: 'all 0.15s ease',
                }}
              >
                <GoogleIcon />
                <span>Continue with Google</span>
              </button>
            </>
          )}

          {/* Divider if no Google auth */}
          {!featureFlags.enableGoogleAuth && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                margin: '1.25rem 0',
              }}
              aria-hidden="true"
            >
              <div style={{ flex: 1, height: '1.5px', backgroundColor: '#E8DFD1' }} />
              <span style={{ fontSize: '0.8rem', color: '#7A8C82' }}>or</span>
              <div style={{ flex: 1, height: '1.5px', backgroundColor: '#E8DFD1' }} />
            </div>
          )}

          {/* Sign up link */}
          <p
            style={{
              textAlign: 'center',
              fontSize: '0.825rem',
              color: '#5C6E66',
              marginTop: '1.15rem',
              marginBottom: 0,
            }}
          >
            Don't have an account?{' '}
            <Link
              to={from !== '/dashboard' ? `/register?redirect=${encodeURIComponent(from)}` : '/register'}
              state={location.state as Record<string, unknown> | null}
              id="login-signup-link"
              style={{
                color: '#073327',
                fontWeight: 700,
                textDecoration: 'none',
                borderBottom: '1.5px solid #C48B28',
                paddingBottom: '1px',
              }}
            >
              Create one for free
            </Link>
          </p>

          {/* Back to home */}
          <p
            style={{
              textAlign: 'center',
              fontSize: '0.78rem',
              color: '#7A8C82',
              marginTop: '0.85rem',
              marginBottom: 0,
            }}
          >
            <Link
              to="/"
              id="login-back-home"
              style={{ color: '#7A8C82', textDecoration: 'none', fontWeight: 500 }}
            >
              ← Back to Sri Krishna Swacch Aaharam
            </Link>
          </p>
        </div>
      </div>

      {/* ── Responsive: single column on mobile ─────────────────────────── */}
      <style>{`
        @media (max-width: 992px) {
          #login-page {
            grid-template-columns: 1fr !important;
          }
          #login-page > div:first-child {
            display: none !important;
          }
          .auth-mobile-logo {
            display: flex !important;
            justify-content: center;
          }
        }

        /* ── Rich Hover & Interactive Micro-Interactions ── */
        #login-submit-btn {
          transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease, filter 0.2s ease !important;
        }
        #login-submit-btn:hover:not(:disabled) {
          transform: translateY(-2px) !important;
          box-shadow: 0 8px 24px rgba(7, 51, 39, 0.35) !important;
          filter: brightness(1.05) !important;
        }
        #login-submit-btn:active:not(:disabled) {
          transform: translateY(0) scale(0.98) !important;
        }

        #login-google-btn {
          transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s ease, border-color 0.2s ease !important;
        }
        #login-google-btn:hover:not(:disabled) {
          transform: translateY(-2px) !important;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08) !important;
          border-color: #C48B28 !important;
        }

        #login-signup-link {
          transition: color 0.18s ease, border-color 0.18s ease;
        }
        #login-signup-link:hover {
          color: #C48B28 !important;
          border-bottom-color: #073327 !important;
        }

        #login-back-home {
          transition: color 0.18s ease, transform 0.18s ease;
          display: inline-block;
        }
        #login-back-home:hover {
          color: #073327 !important;
          transform: translateX(-3px);
        }

        /* ── Dark Mode Overrides for Login Page ── */
        [data-theme='dark'] #login-page {
          background-color: var(--color-bg, #07150E) !important;
        }

        [data-theme='dark'] #login-page > div:last-child {
          background: #07150E !important;
        }

        [data-theme='dark'] #login-page > div:last-child > div {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45) !important;
        }

        [data-theme='dark'] #login-heading {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #login-page p {
          color: #A3B899 !important;
        }

        [data-theme='dark'] #login-page div[style*="background: '#FFFDF9'"],
        [data-theme='dark'] #login-page div[style*="background: #FFFDF9"] {
          background: #07150E !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] #login-google-btn {
          background-color: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] #login-google-btn:hover {
          background-color: #143525 !important;
          border-color: #C48B28 !important;
        }

        [data-theme='dark'] #login-signup-link {
          color: #F3C55C !important;
        }

        [data-theme='dark'] #login-back-home {
          color: #CAD6CF !important;
        }
      `}</style>
    </div>
  );
}
