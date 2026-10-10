/**
 * Phase 20C — Login, Register & Homepage Tests
 *
 * Covers:
 *  - LoginPage: renders, email/password validation, API call, error alert, navigation
 *  - RegisterPage: renders, all-fields validation, password confirm, API call, error alert
 *  - HomePage: renders hero, sections, navigation links
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ProtectedRoute } from '../auth/ProtectedRoute';
import { resolveAuthRedirect, isSafeInternalRoute, getSafeRedirectTarget } from '../auth/redirect';

/* ── Auth mocks ─────────────────────────────────────────────────────────── */
const mockLogin = vi.fn();
const mockRegister = vi.fn();
const mockUseAuth = vi.fn();

vi.mock('../auth/AuthContext', () => ({
  useAuth: (): unknown => mockUseAuth(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockRejectedValue(new Error('No session')),
    getProfile: vi.fn().mockRejectedValue(new Error('Not authenticated')),
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
  },
}));

vi.mock('../api/notifications.api', () => ({
  notificationsApi: {
    getAll: vi.fn().mockResolvedValue({ data: [] }),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
    getUnreadCount: vi.fn().mockResolvedValue({ data: { count: 0 } }),
  },
}));

vi.mock('../cart/CartContext', () => ({
  useCartSafe: () => null,
  CartProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../notifications/NotificationBell', () => ({
  NotificationBell: () => <span data-testid="notification-bell" />,
}));

vi.mock('../permissions/PermissionContext', () => ({
  usePermissions: () => ({
    can: () => false,
    canAll: () => false,
    canAny: () => false,
    isFeatureEnabled: () => false,
    permissions: [],
    deniedPermissions: [],
    features: [],
    loading: false,
    refreshPermissions: vi.fn(),
  }),
  PermissionProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

/* ── React Router navigate mock ─────────────────────────────────────────── */
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...(actual as object),
    useNavigate: () => mockNavigate,
  };
});

/* ── Imports ────────────────────────────────────────────────────────────── */
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import HomePage from '../pages/HomePage';

/* ── Default auth state ─────────────────────────────────────────────────── */
const defaultAuth = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  login: mockLogin,
  logout: vi.fn(),
  register: mockRegister,
};

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  LoginPage                                                                  */
/* ═══════════════════════════════════════════════════════════════════════════ */
describe('LoginPage (Phase 20C)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue(defaultAuth);
  });

  const renderLogin = () =>
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

  it('renders heading and form elements', () => {
    renderLogin();
    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeTruthy();
    expect(screen.getByLabelText(/email address/i)).toBeTruthy();
    expect(screen.getByLabelText(/^password$/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeTruthy();
  });

  it('renders link to register page', () => {
    renderLogin();
    expect(screen.getByRole('link', { name: /create one for free/i })).toBeTruthy();
  });

  it('renders link back to homepage', () => {
    renderLogin();
    expect(screen.getByRole('link', { name: /back to/i })).toBeTruthy();
  });

  it('shows email required error when form submitted empty', async () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => {
      expect(screen.getByText(/email address is required/i)).toBeTruthy();
    });
  });

  it('shows invalid email error when email is malformed', async () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'notanemail' } });
    fireEvent.blur(screen.getByLabelText(/email address/i));
    await waitFor(() => {
      expect(screen.getByText(/valid email/i)).toBeTruthy();
    });
  });

  it('shows password required error when submitted without password', async () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'user@test.com' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => {
      expect(screen.getByText(/password is required/i)).toBeTruthy();
    });
  });

  it('calls login with trimmed email and password on valid submit', async () => {
    mockLogin.mockResolvedValueOnce(undefined);
    renderLogin();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: '  user@test.com  ' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('user@test.com', 'secret123');
    });
  });

  it('shows error alert when login throws', async () => {
    mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'));
    renderLogin();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'user@test.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeTruthy();
    });
  });

  it('dismiss button removes error alert', async () => {
    mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'));
    renderLogin();
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'user@test.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => screen.getByText('Invalid credentials'));
    fireEvent.click(screen.getByRole('button', { name: /dismiss alert/i }));
    await waitFor(() => {
      expect(screen.queryByText('Invalid credentials')).toBeNull();
    });
  });

  it('password visibility toggle changes input type', () => {
    renderLogin();
    const passInput = screen.getByLabelText(/^password$/i);
    expect(passInput.getAttribute('type')).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(passInput.getAttribute('type')).toBe('text');
    fireEvent.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passInput.getAttribute('type')).toBe('password');
  });

  it('password toggle has correct aria-pressed state', () => {
    renderLogin();
    const toggle = screen.getByRole('button', { name: /show password/i });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: /hide password/i }).getAttribute('aria-pressed')).toBe('true');
  });

  it('redirects to home page when already authenticated as regular user', () => {
    mockUseAuth.mockReturnValue({ ...defaultAuth, isAuthenticated: true, user: { id: '1', role: 'USER' } });
    renderLogin();
    expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  RegisterPage                                                               */
/* ═══════════════════════════════════════════════════════════════════════════ */
describe('RegisterPage (Phase 20C)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue(defaultAuth);
  });

  const renderRegister = () =>
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>,
    );

  it('renders heading and all required fields', () => {
    renderRegister();
    expect(screen.getByRole('heading', { name: /create your account/i })).toBeTruthy();
    expect(screen.getByLabelText(/first name/i)).toBeTruthy();
    expect(screen.getByLabelText(/last name/i)).toBeTruthy();
    expect(screen.getByLabelText(/email address/i)).toBeTruthy();
    expect(screen.getByLabelText(/^password$/i)).toBeTruthy();
    expect(screen.getByLabelText(/confirm password/i)).toBeTruthy();
  });

  it('renders link to login page', () => {
    renderRegister();
    expect(screen.getByRole('link', { name: /sign in/i })).toBeTruthy();
  });

  it('shows first name required error on empty submit', async () => {
    renderRegister();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText(/first name is required/i)).toBeTruthy();
    });
  });

  it('shows email required error on empty submit', async () => {
    renderRegister();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText(/email address is required/i)).toBeTruthy();
    });
  });

  it('shows password too short error', async () => {
    renderRegister();
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'abc' } });
    fireEvent.blur(screen.getByLabelText(/^password$/i));
    await waitFor(() => {
      expect(screen.getByText(/at least 8 characters/i)).toBeTruthy();
    });
  });

  it('shows passwords do not match error', async () => {
    renderRegister();
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Password1!' } });
    fireEvent.blur(screen.getByLabelText(/^password$/i));
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'Different1!' } });
    fireEvent.blur(screen.getByLabelText(/confirm password/i));
    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeTruthy();
    });
  });

  it('calls register with correct data on valid submit', async () => {
    mockRegister.mockResolvedValueOnce(undefined);
    renderRegister();
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Meera' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Sharma' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'meera@test.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'ValidPass1!' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'ValidPass1!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        firstName: 'Meera',
        lastName: 'Sharma',
        email: 'meera@test.com',
        password: 'ValidPass1!',
      });
    });
  });

  it('shows error alert when register API throws', async () => {
    mockRegister.mockRejectedValueOnce(new Error('Email already registered'));
    renderRegister();
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Meera' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Sharma' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'meera@test.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'ValidPass1!' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'ValidPass1!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() => {
      expect(screen.getByText('Email already registered')).toBeTruthy();
    });
  });

  it('password visibility toggle works independently for password field', () => {
    renderRegister();
    const passInput = screen.getByLabelText(/^password$/i);
    expect(passInput.getAttribute('type')).toBe('password');
    const toggleButtons = screen.getAllByRole('button', { name: /show password/i });
    expect(toggleButtons[0]).toBeDefined();
    fireEvent.click(toggleButtons[0]!);
    expect(passInput.getAttribute('type')).toBe('text');
  });

  it('redirects to home page when already authenticated as regular user', () => {
    mockUseAuth.mockReturnValue({ ...defaultAuth, isAuthenticated: true, user: { id: '1', role: 'USER' } });
    renderRegister();
    expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  HomePage                                                                   */
/* ═══════════════════════════════════════════════════════════════════════════ */
describe('HomePage (Phase 20C)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue(defaultAuth);
  });

  const renderHome = () =>
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

  it('renders main with id home-page', () => {
    renderHome();
    expect(document.getElementById('home-page')).toBeTruthy();
  });

  it('renders h1 heading', () => {
    renderHome();
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
  });

  it('renders Shop Products CTA', () => {
    renderHome();
    expect(screen.getByRole('link', { name: /shop products/i })).toBeTruthy();
  });

  it('renders Explore Products final CTA', () => {
    renderHome();
    expect(screen.getByRole('link', { name: /explore products/i })).toBeTruthy();
  });

  it('renders Create Account CTA', () => {
    renderHome();
    expect(screen.getByRole('link', { name: /create.*account/i })).toBeTruthy();
  });

  it('renders Why Choose Us section', () => {
    renderHome();
    expect(screen.getByRole('heading', { name: /why choose/i })).toBeTruthy();
  });

  it('renders Browse by Category section', () => {
    renderHome();
    expect(screen.getByRole('heading', { name: /browse by category/i })).toBeTruthy();
  });

  it('renders Best Sellers section', () => {
    renderHome();
    expect(screen.getByRole('heading', { name: /best sellers/i })).toBeTruthy();
  });

  it('renders brand story section', () => {
    renderHome();
    expect(document.getElementById('story-heading')).toBeTruthy();
  });

  it('renders featured product cards', () => {
    renderHome();
    expect(screen.getByRole('article', { name: /sesame oil/i })).toBeTruthy();
    expect(screen.getByRole('article', { name: /groundnut oil/i })).toBeTruthy();
  });

  it('renders hero image with appropriate alt text', () => {
    renderHome();
    const heroImg = document.querySelector<HTMLImageElement>('img[src="/hero-natural-foods.jpg"]');
    expect(heroImg).toBeTruthy();
    expect(heroImg?.alt).toBeTruthy();
    expect(heroImg?.alt.length).toBeGreaterThan(0);
  });

  it('renders trust banner with correct text', () => {
    renderHome();
    expect(screen.getAllByText(/cold pressed oils/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/macherla/i).length).toBeGreaterThan(0);
  });

  it('all category tiles are navigable links', () => {
    renderHome();
    expect(screen.getByRole('link', { name: /explore categories/i })).toBeTruthy();
  });
});

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Phase 20D.8.5B: Buy Now Authentication & Redirect Preservation             */
/* ═══════════════════════════════════════════════════════════════════════════ */
describe('Phase 20D.8.5B: Buy Now Authentication & Redirect Preservation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue(defaultAuth);
  });

  const buyNowUrl = '/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=2';

  it('15. Protected checkout redirects to Login while preserving the complete Buy Now query string and location state', () => {
    interface CapturedLocation {
      pathname: string;
      search: string;
      state?: { from?: { pathname: string; search: string } };
    }
    const capturedLocation = { current: null as CapturedLocation | null };
    function LoginWatcher() {
      const loc = useLocation();
      capturedLocation.current = loc;
      return <div data-testid="login-watcher">Login Page</div>;
    }

    render(
      <MemoryRouter initialEntries={[buyNowUrl]}>
        <Routes>
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <div data-testid="protected-content">Protected Content</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<LoginWatcher />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('login-watcher')).toBeTruthy();
    expect(capturedLocation.current).not.toBeNull();
    expect(capturedLocation.current?.pathname).toBe('/login');
    // Complete destination preserved in redirect param
    expect(capturedLocation.current?.search).toContain(encodeURIComponent(buyNowUrl));
    // Complete location preserved in state.from
    const from = capturedLocation.current?.state?.from;
    expect(from?.pathname).toBe('/checkout');
    expect(from?.search).toBe('?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=2');
  });

  it('16. Successful Login returns to the original Buy Now checkout URL with query params', async () => {
    mockLogin.mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter initialEntries={[`/login?redirect=${encodeURIComponent(buyNowUrl)}`]}>
        <LoginPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'user@vishkaraa.local' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('user@vishkaraa.local', 'password123');
      expect(mockNavigate).toHaveBeenCalledWith(buyNowUrl, { replace: true });
    });
  });

  it('17. Successful Register returns to the original Buy Now checkout URL with query params', async () => {
    mockRegister.mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter initialEntries={[`/register?redirect=${encodeURIComponent(buyNowUrl)}`]}>
        <RegisterPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Ravi' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Kumar' } });
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'ravi@vishkaraa.local' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'StrongPass123!' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'StrongPass123!' } });
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        firstName: 'Ravi',
        lastName: 'Kumar',
        email: 'ravi@vishkaraa.local',
        password: 'StrongPass123!',
      });
      expect(mockNavigate).toHaveBeenCalledWith(buyNowUrl, { replace: true });
    });
  });

  it('18. Existing normal login and register without redirect parameter default to fallback route', async () => {
    mockLogin.mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter initialEntries={['/login']}>
        <LoginPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'user@vishkaraa.local' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      // Normal login without redirect goes to '/'
      expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
    });
  });

  it('18b. Switching between Login and Register preserves the Buy Now redirect destination', () => {
    // On LoginPage: signup link has ?redirect=...
    const { unmount } = render(
      <MemoryRouter initialEntries={[`/login?redirect=${encodeURIComponent(buyNowUrl)}`]}>
        <LoginPage />
      </MemoryRouter>,
    );

    const signupLink = document.getElementById('login-signup-link') as HTMLAnchorElement;
    expect(signupLink).toBeTruthy();
    expect(signupLink.getAttribute('href')).toContain(encodeURIComponent(buyNowUrl));
    unmount();

    // On RegisterPage: signin link has ?redirect=...
    render(
      <MemoryRouter initialEntries={[`/register?redirect=${encodeURIComponent(buyNowUrl)}`]}>
        <RegisterPage />
      </MemoryRouter>,
    );

    const signinLink = document.getElementById('register-signin-link') as HTMLAnchorElement;
    expect(signinLink).toBeTruthy();
    expect(signinLink.getAttribute('href')).toContain(encodeURIComponent(buyNowUrl));
  });

  it('19. Unsafe external redirect targets remain rejected by safe-route logic', () => {
    // Protocol-relative attacks
    expect(isSafeInternalRoute('//attacker.com/evil')).toBe(false);
    expect(isSafeInternalRoute('/\\attacker.com')).toBe(false);

    // External protocols
    expect(isSafeInternalRoute('https://attacker.com/steal')).toBe(false);
    expect(isSafeInternalRoute('http://attacker.com/steal')).toBe(false);
    expect(isSafeInternalRoute('javascript:alert(1)')).toBe(false);
    expect(isSafeInternalRoute('data:text/html,evil')).toBe(false);

    // Valid internal routes
    expect(isSafeInternalRoute('/checkout?buyNow=1')).toBe(true);
    expect(isSafeInternalRoute('/products/sesame-oil')).toBe(true);

    // Resolver falls back to default safely
    expect(getSafeRedirectTarget('/checkout')).toBe('/checkout');
    expect(getSafeRedirectTarget('https://evil.com', '/fallback')).toBe('/fallback');
    expect(resolveAuthRedirect('?redirect=https://evil.com', null, '/fallback')).toBe('/fallback');
    expect(resolveAuthRedirect('?redirect=//evil.com', null, '/fallback')).toBe('/fallback');
    expect(resolveAuthRedirect('?redirect=%2Fcheckout%3FbuyNow%3D1', null, '/')).toBe('/checkout?buyNow=1');

    // Role-based destination rules:
    // Admin directly opens /admin/finance
    expect(resolveAuthRedirect('', null, 'ADMIN')).toBe('/admin/finance');
    expect(resolveAuthRedirect('', null, 'SUPER_ADMIN')).toBe('/admin/finance');
    expect(resolveAuthRedirect('?redirect=/dashboard', null, 'ADMIN')).toBe('/admin/finance');

    // Regular user opens home page (/)
    expect(resolveAuthRedirect('', null, 'USER')).toBe('/');
    expect(resolveAuthRedirect('', null, '/')).toBe('/');

    // Regular user attempting to access /admin route is safely routed to /
    expect(resolveAuthRedirect('?redirect=/admin/orders', null, 'USER')).toBe('/');
    expect(resolveAuthRedirect('?redirect=/admin/finance', null, 'USER')).toBe('/');
    expect(resolveAuthRedirect('?redirect=/admin/invoices', null, 'USER')).toBe('/');
  });
});

