/**
 * Phase 20B — Shared Components Tests
 *
 * Covers:
 *  - Alert: all variants, dismiss button, title, information alias
 *  - StatusBadge: known statuses, unknown status fallback, label override
 *  - PageShell: renders main with correct id, skip link, title banner
 *  - Header: aria-expanded toggle, aria-label on mobile button, Escape key handling
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';

/* ──────────────────────────────────────────────────────────────────────────── */
/*  Module-level mocks needed by Header / PageShell                            */
/* ──────────────────────────────────────────────────────────────────────────── */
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

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    login: vi.fn(),
    logout: vi.fn(),
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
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

/* ──────────────────────────────────────────────────────────────────────────── */
/*  Imports under test                                                          */
/* ──────────────────────────────────────────────────────────────────────────── */
import { Alert } from '../components/Alert';
import { StatusBadge } from '../components/StatusBadge';
import { PageShell } from '../components/PageShell';
import { Header } from '../components/Header';

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Alert                                                                      */
/* ═══════════════════════════════════════════════════════════════════════════ */
describe('Alert (Phase 20B)', () => {
  it('renders with role="alert"', () => {
    render(<Alert>Something went wrong</Alert>);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('renders children text', () => {
    render(<Alert>Error message</Alert>);
    expect(screen.getByText('Error message')).toBeTruthy();
  });

  it('renders the optional title', () => {
    render(<Alert title="Oops">Details here</Alert>);
    expect(screen.getByText('Oops')).toBeTruthy();
    expect(screen.getByText('Details here')).toBeTruthy();
  });

  it.each(['error', 'warning', 'success', 'info', 'information'] as const)(
    'renders variant=%s without crashing',
    (variant) => {
      render(<Alert variant={variant}>Test</Alert>);
      expect(screen.getByRole('alert')).toBeTruthy();
    },
  );

  it('renders dismiss button with correct aria-label when onDismiss is provided', () => {
    const onDismiss = vi.fn();
    render(<Alert onDismiss={onDismiss}>Dismissable alert</Alert>);
    const btn = screen.getByRole('button', { name: /dismiss alert/i });
    expect(btn).toBeTruthy();
  });

  it('calls onDismiss when dismiss button is clicked', () => {
    const onDismiss = vi.fn();
    render(<Alert onDismiss={onDismiss}>Dismissable alert</Alert>);
    fireEvent.click(screen.getByRole('button', { name: /dismiss alert/i }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('does not render dismiss button when onDismiss is not provided', () => {
    render(<Alert>No dismiss</Alert>);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('aliases "information" variant to "info" class', () => {
    render(<Alert variant="information">Alias test</Alert>);
    const el = screen.getByRole('alert');
    expect(el.className).toContain('alert--info');
  });

  it('applies extra className', () => {
    render(<Alert className="my-custom-class">Test</Alert>);
    expect(screen.getByRole('alert').className).toContain('my-custom-class');
  });

  it('passes through extra HTML attributes', () => {
    render(<Alert id="test-alert-id">Test</Alert>);
    expect(document.getElementById('test-alert-id')).toBeTruthy();
  });
});

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  StatusBadge                                                                */
/* ═══════════════════════════════════════════════════════════════════════════ */
describe('StatusBadge (Phase 20B)', () => {
  it.each([
    ['CONFIRMED', 'Confirmed'],
    ['PROCESSING', 'Processing'],
    ['SHIPPED', 'Shipped'],
    ['DELIVERED', 'Delivered'],
    ['CANCELLED', 'Cancelled'],
    ['REFUNDED', 'Refunded'],
    ['PARTIALLY_REFUNDED', 'Partially Refunded'],
    ['PENDING_PAYMENT', 'Pending Payment'],
    ['PAYMENT_FAILED', 'Payment Failed'],
    ['DRAFT', 'Draft'],
    ['ISSUED', 'Issued'],
    ['PAID', 'Paid'],
    ['OVERDUE', 'Overdue'],
    ['PENDING', 'Pending'],
    ['APPROVED', 'Approved'],
    ['REJECTED', 'Rejected'],
    ['ACTIVE', 'Active'],
    ['INACTIVE', 'Inactive'],
    ['SUSPENDED', 'Suspended'],
  ])('renders status=%s with label "%s"', (status, expectedLabel) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(expectedLabel)).toBeTruthy();
  });

  it('handles unknown status gracefully with formatted fallback', () => {
    render(<StatusBadge status="SOME_RANDOM_STATUS" />);
    expect(screen.getByText('Some Random Status')).toBeTruthy();
  });

  it('handles empty string status without crashing', () => {
    render(<StatusBadge status="" />);
    expect(screen.getByText('Unknown')).toBeTruthy();
  });

  it('respects custom label override', () => {
    render(<StatusBadge status="CONFIRMED" label="Custom Label" />);
    expect(screen.getByText('Custom Label')).toBeTruthy();
  });

  it('applies status-badge class', () => {
    render(<StatusBadge status="DELIVERED" />);
    expect(screen.getByText('Delivered').className).toContain('status-badge');
  });

  it('accepts sm and md size props', () => {
    const { rerender } = render(<StatusBadge status="DELIVERED" size="sm" />);
    expect(screen.getByText('Delivered')).toBeTruthy();
    rerender(<StatusBadge status="DELIVERED" size="md" />);
    expect(screen.getByText('Delivered')).toBeTruthy();
  });

  it('is case-insensitive for status values', () => {
    render(<StatusBadge status="confirmed" />);
    expect(screen.getByText('Confirmed')).toBeTruthy();
  });
});

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  PageShell                                                                  */
/* ═══════════════════════════════════════════════════════════════════════════ */
describe('PageShell (Phase 20B)', () => {
  it('renders children inside a main element', () => {
    render(
      <MemoryRouter>
        <PageShell>
          <p>Page content</p>
        </PageShell>
      </MemoryRouter>,
    );
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByText('Page content')).toBeTruthy();
  });

  it('uses default id="main-content" on the main element', () => {
    render(
      <MemoryRouter>
        <PageShell>Content</PageShell>
      </MemoryRouter>,
    );
    expect(document.getElementById('main-content')).toBeTruthy();
  });

  it('uses custom mainId when provided', () => {
    render(
      <MemoryRouter>
        <PageShell mainId="custom-main">Content</PageShell>
      </MemoryRouter>,
    );
    expect(document.getElementById('custom-main')).toBeTruthy();
  });

  it('renders page title when provided', () => {
    render(
      <MemoryRouter>
        <PageShell title="My Page Title">Content</PageShell>
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'My Page Title', level: 1 })).toBeTruthy();
  });

  it('renders page description when provided', () => {
    render(
      <MemoryRouter>
        <PageShell title="Title" description="My page description">
          Content
        </PageShell>
      </MemoryRouter>,
    );
    expect(screen.getByText('My page description')).toBeTruthy();
  });

  it('renders skip-to-content link inside Header', () => {
    render(
      <MemoryRouter>
        <PageShell>Content</PageShell>
      </MemoryRouter>,
    );
    const skipLink = document.getElementById('skip-to-content-link');
    expect(skipLink).toBeTruthy();
    expect(skipLink?.getAttribute('href')).toBe('#main-content');
  });

  it('skip link href matches the mainId', () => {
    render(
      <MemoryRouter>
        <PageShell mainId="dashboard-content">Content</PageShell>
      </MemoryRouter>,
    );
    const skipLink = document.getElementById('skip-to-content-link');
    expect(skipLink?.getAttribute('href')).toBe('#dashboard-content');
  });
});

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Header — Accessibility                                                     */
/* ═══════════════════════════════════════════════════════════════════════════ */
describe('Header accessibility (Phase 20B)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderHeader = () =>
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    );

  it('renders mobile menu toggle button with aria-expanded=false initially', () => {
    renderHeader();
    const toggleBtn = screen.getByRole('button', { name: /open navigation menu/i });
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
  });

  it('toggle button aria-expanded becomes true when menu is opened', () => {
    renderHeader();
    const toggleBtn = screen.getByRole('button', { name: /open navigation menu/i });
    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
  });

  it('toggle button aria-label changes after opening', () => {
    renderHeader();
    const toggleBtn = screen.getByRole('button', { name: /open navigation menu/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByRole('button', { name: /close navigation menu/i })).toBeTruthy();
  });

  it('pressing Escape closes the mobile menu and restores aria-expanded=false', () => {
    renderHeader();
    const toggleBtn = screen.getByRole('button', { name: /open navigation menu/i });
    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
  });

  it('mobile drawer is controlled by aria-controls pointing to mobile-drawer id', () => {
    renderHeader();
    const toggleBtn = screen.getByRole('button', { name: /open navigation menu/i });
    expect(toggleBtn.getAttribute('aria-controls')).toBe('mobile-drawer');
    fireEvent.click(toggleBtn);
    expect(document.getElementById('mobile-drawer')).toBeTruthy();
  });

  it('skip-to-content link is present in the DOM', () => {
    renderHeader();
    const skipLink = document.getElementById('skip-to-content-link');
    expect(skipLink).toBeTruthy();
    expect(skipLink?.tagName.toLowerCase()).toBe('a');
  });

  it('skip-to-content link has class skip-to-content-link for CSS visibility', () => {
    renderHeader();
    const skipLink = document.getElementById('skip-to-content-link');
    expect(skipLink?.classList.contains('skip-to-content-link')).toBe(true);
  });

  it('cart link has descriptive aria-label', () => {
    renderHeader();
    const cartLink = screen.getByRole('link', { name: /view cart with/i });
    expect(cartLink).toBeTruthy();
  });

  /* ──────────────────────────────────────────────────────────────────────────
   * Phase 20F.3: Header Navigation Destinations (Desktop & Mobile)
   * ────────────────────────────────────────────────────────────────────────── */

  it('renders universal brand logo linking to / as universal home navigation', () => {
    renderHeader();
    const logoLink = document.getElementById('nav-brand-logo');
    expect(logoLink).toBeTruthy();
    expect(logoLink?.getAttribute('href')).toBe('/');
  });

  it('renders desktop Shop Products and Our Story navigation links with correct destinations', () => {
    renderHeader();
    const shopProductsLink = document.getElementById('nav-products');
    expect(shopProductsLink).toBeTruthy();
    expect(shopProductsLink?.getAttribute('href')).toBe('/products');

    const storyLink = document.getElementById('nav-story');
    expect(storyLink).toBeTruthy();
    expect(storyLink?.getAttribute('href')).toBe('/#about-story');

    // Confirm Categories & Contact are removed as requested
    expect(document.getElementById('nav-categories')).toBeNull();
    expect(document.getElementById('nav-contact')).toBeNull();
  });

  it('renders mobile drawer Shop Products and Our Story links with correct destinations', () => {
    renderHeader();
    const toggleBtn = screen.getByRole('button', { name: /open navigation menu/i });
    fireEvent.click(toggleBtn);

    const mobileShopProductsLink = document.getElementById('mobile-nav-products');
    expect(mobileShopProductsLink).toBeTruthy();
    expect(mobileShopProductsLink?.getAttribute('href')).toBe('/products');

    const mobileStoryLink = document.getElementById('mobile-nav-story');
    expect(mobileStoryLink).toBeTruthy();
    expect(mobileStoryLink?.getAttribute('href')).toBe('/#about-story');

    // Confirm Categories & Contact are removed as requested
    expect(document.getElementById('mobile-nav-categories')).toBeNull();
    expect(document.getElementById('mobile-nav-contact')).toBeNull();
  });
});

