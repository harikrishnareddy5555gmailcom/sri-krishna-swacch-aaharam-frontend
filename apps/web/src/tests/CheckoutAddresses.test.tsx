import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CheckoutPage from '../pages/CheckoutPage';
import { AuthProvider } from '../auth/AuthContext';
import {
  CheckoutStatus,
  AddressLabel,
  type CheckoutSessionDto,
} from '@vishkaraa/types';
import { checkoutApi } from '../api/checkout';
import { usersApi, type UserAddress } from '../api/users.js';

// Mock Cart Context
const mockRefreshCart = vi.fn().mockResolvedValue(undefined);
const mockCartContext = {
  cart: {
    id: 'cart-1',
    status: 'ACTIVE',
    currency: 'INR',
    items: [],
    totalItems: 0,
    subtotal: 0,
  },
  itemCount: 2,
  refreshCart: mockRefreshCart,
};

vi.mock('../cart/CartContext.js', () => ({
  useCartSafe: () => mockCartContext,
  CartProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../api/payment.api.js', () => ({
  paymentApi: {
    createPaymentAttempt: vi.fn(),
    verifyPayment: vi.fn(),
    getPaymentAttempt: vi.fn(),
  },
}));

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: {
        accessToken: 'mock-jwt-token',
        expiresIn: 3600,
      },
    }),
    getProfile: vi.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'user-1',
        email: 'customer@vishkaraa.local',
        firstName: 'Priya',
        lastName: 'Sharma',
        role: 'USER',
        permissions: ['checkout:create'],
      },
    }),
  },
}));

vi.mock('../api/notifications', () => ({
  notificationsApi: {
    getUnreadCount: vi.fn().mockResolvedValue({ success: true, data: { count: 0 } }),
  },
}));

vi.mock('../api/users', () => ({
  AddressLabel: {
    HOME: 'HOME',
    WORK: 'WORK',
    OTHER: 'OTHER',
  },
  usersApi: {
    getProfile: vi.fn(),
    getAddresses: vi.fn(),
    createAddress: vi.fn(),
    updateAddress: vi.fn(),
    deleteAddress: vi.fn(),
    setDefaultAddress: vi.fn(),
  },
}));

const mockAddress1: UserAddress = {
  id: 'addr-1',
  userId: 'user-1',
  label: AddressLabel.HOME,
  recipientName: 'Priya Sharma',
  phone: '9876543210',
  line1: '123 Lotus Blvd',
  line2: 'Apt 4B',
  landmark: 'Near Lake View',
  city: 'Bengaluru',
  state: 'Karnataka',
  postalCode: '560001',
  country: 'IN',
  isDefault: true,
  createdAt: new Date('2026-10-01T00:00:00.000Z'),
  updatedAt: new Date('2026-10-01T00:00:00.000Z'),
};

const mockAddress2: UserAddress = {
  id: 'addr-2',
  userId: 'user-1',
  label: AddressLabel.WORK,
  recipientName: 'Priya Work',
  phone: '9876543210',
  line1: '456 IT Expressway',
  line2: 'Tower B, 5th Floor',
  landmark: null,
  city: 'Bengaluru',
  state: 'Karnataka',
  postalCode: '560100',
  country: 'IN',
  isDefault: false,
  createdAt: new Date('2026-10-02T00:00:00.000Z'),
  updatedAt: new Date('2026-10-02T00:00:00.000Z'),
};

const mockSessionWithDefaultAddress: CheckoutSessionDto = {
  id: 'chk-session-123',
  userId: 'user-1',
  cartId: 'cart-1',
  status: CheckoutStatus.ACTIVE,
  currency: 'INR',
  subtotal: 53000,
  totalItems: 2,
  isValid: true,
  issues: [],
  expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  shippingAddress: {
    name: 'Priya Sharma',
    phone: '9876543210',
    line1: '123 Lotus Blvd',
    line2: 'Apt 4B',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560001',
    country: 'IN',
  },
  items: [
    {
      id: 'chk-item-1',
      checkoutSessionId: 'chk-session-123',
      productId: 'prod-1',
      productVariantId: 'var-1',
      productName: 'Cold Pressed Sesame Oil',
      variantName: '1L',
      productSku: 'SESAME-1L',
      quantity: 1,
      unitPrice: 35000,
      lineTotal: 35000,
      currency: 'INR',
      primaryImageUrl: null,
      createdAt: new Date().toISOString(),
    },
  ],
};

const mockFreshSession: CheckoutSessionDto = {
  ...mockSessionWithDefaultAddress,
  shippingAddress: null,
};

function renderCheckout() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/checkout']}>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/cart" element={<div data-testid="cart-page">Cart Page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('Phase 20D.8.2B: Checkout Saved Address Selection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockFreshSession);
    vi.mocked(usersApi.getAddresses).mockResolvedValue({
      success: true,
      data: [mockAddress1, mockAddress2],
    });
  });

  it('renders selectable saved address cards for authenticated customer and preselects matching address', async () => {
    renderCheckout();

    await waitFor(() => {
      expect(screen.getByTestId('checkout-saved-addresses-container')).toBeInTheDocument();
    });

    expect(screen.getByTestId('address-card-addr-1')).toBeInTheDocument();
    expect(screen.getByTestId('address-card-addr-2')).toBeInTheDocument();

    // Default card addr-1 should be selected
    const card1 = screen.getByTestId('address-card-addr-1');
    expect(card1).toHaveAttribute('aria-checked', 'true');

    // Addr-2 should not be selected
    const card2 = screen.getByTestId('address-card-addr-2');
    expect(card2).toHaveAttribute('aria-checked', 'false');
  });

  it('allows selecting a different saved address and maps fields into updateShippingAddress API', async () => {
    const updatedSession: CheckoutSessionDto = {
      ...mockSessionWithDefaultAddress,
      shippingAddress: {
        name: 'Priya Work',
        phone: '9876543210',
        line1: '456 IT Expressway',
        line2: 'Tower B, 5th Floor',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560100',
        country: 'IN',
      },
    };

    const updateSpy = vi.spyOn(checkoutApi, 'updateShippingAddress').mockResolvedValue(updatedSession);

    renderCheckout();

    await waitFor(() => {
      expect(screen.getByTestId('address-card-addr-2')).toBeInTheDocument();
    });

    // Click on address card 2
    fireEvent.click(screen.getByTestId('address-card-addr-2'));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('chk-session-123', {
        name: 'Priya Work',
        phone: '9876543210',
        line1: '456 IT Expressway',
        line2: 'Tower B, 5th Floor',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560100',
        country: 'IN',
      });
    });

    expect(screen.getByText(/Delivery address set to Priya Work/i)).toBeInTheDocument();
  });

  it('supports keyboard interaction (Enter / Space) to select an address card', async () => {
    const updatedSession: CheckoutSessionDto = {
      ...mockSessionWithDefaultAddress,
      shippingAddress: {
        name: 'Priya Work',
        phone: '9876543210',
        line1: '456 IT Expressway',
        line2: 'Tower B, 5th Floor',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560100',
        country: 'IN',
      },
    };

    const updateSpy = vi.spyOn(checkoutApi, 'updateShippingAddress').mockResolvedValue(updatedSession);

    renderCheckout();

    await waitFor(() => {
      expect(screen.getByTestId('address-card-addr-2')).toBeInTheDocument();
    });

    const card2 = screen.getByTestId('address-card-addr-2');
    fireEvent.keyDown(card2, { key: 'Enter', code: 'Enter' });

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('chk-session-123', expect.objectContaining({
        name: 'Priya Work',
      }));
    });
  });

  it('allows toggling between saved addresses and manual address entry form', async () => {
    renderCheckout();

    await waitFor(() => {
      expect(screen.getByTestId('btn-manual-address-toggle')).toBeInTheDocument();
    });

    // Click to enter manual address
    fireEvent.click(screen.getByTestId('btn-manual-address-toggle'));

    // Manual form should now be visible
    expect(screen.getByLabelText(/recipient full name/i)).toBeInTheDocument();
    expect(screen.getByTestId('btn-back-to-saved-addresses')).toBeInTheDocument();

    // Click to go back to saved addresses
    fireEvent.click(screen.getByTestId('btn-back-to-saved-addresses'));

    expect(screen.getByTestId('checkout-saved-addresses-container')).toBeInTheDocument();
  });

  it('allows adding a new address via modal during checkout and immediately selecting it', async () => {
    const newAddr: UserAddress = {
      id: 'addr-3',
      userId: 'user-1',
      label: AddressLabel.HOME,
      recipientName: 'Kavita Patel',
      phone: '9123456780',
      line1: '789 Heritage Road',
      line2: 'Flat 12',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      country: 'IN',
      isDefault: false,
      createdAt: new Date('2026-10-03T00:00:00.000Z'),
      updatedAt: new Date('2026-10-03T00:00:00.000Z'),
    };

    vi.mocked(usersApi.createAddress).mockResolvedValueOnce({
      success: true,
      data: newAddr,
    });

    const sessionWithNewAddr: CheckoutSessionDto = {
      ...mockSessionWithDefaultAddress,
      shippingAddress: {
        name: 'Kavita Patel',
        phone: '9123456780',
        line1: '789 Heritage Road',
        line2: 'Flat 12',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411001',
        country: 'IN',
      },
    };

    const updateSpy = vi.spyOn(checkoutApi, 'updateShippingAddress').mockResolvedValue(sessionWithNewAddr);

    renderCheckout();

    await waitFor(() => {
      expect(screen.getByTestId('btn-checkout-add-address')).toBeInTheDocument();
    });

    // Open add address modal
    fireEvent.click(screen.getByTestId('btn-checkout-add-address'));

    expect(screen.getByText('Add New Delivery Address')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('input-recipient-name'), { target: { value: 'Kavita Patel' } });
    fireEvent.change(screen.getByTestId('input-phone'), { target: { value: '9123456780' } });
    fireEvent.change(screen.getByTestId('input-line1'), { target: { value: '789 Heritage Road' } });
    fireEvent.change(screen.getByTestId('input-line2'), { target: { value: 'Flat 12' } });
    fireEvent.change(screen.getByTestId('input-city'), { target: { value: 'Pune' } });
    fireEvent.change(screen.getByTestId('input-state'), { target: { value: 'Maharashtra' } });
    fireEvent.change(screen.getByTestId('input-postal-code'), { target: { value: '411001' } });

    fireEvent.click(screen.getByTestId('btn-submit-address'));

    await waitFor(() => {
      expect(usersApi.createAddress).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        'chk-session-123',
        expect.objectContaining({
          name: 'Kavita Patel',
          line1: '789 Heritage Road',
          city: 'Pune',
        }),
      );
    });
  });

  it('authenticated customer with no saved addresses displays manual entry form', async () => {
    vi.mocked(usersApi.getAddresses).mockResolvedValueOnce({
      success: true,
      data: [],
    });

    const sessionWithoutAddress: CheckoutSessionDto = {
      ...mockSessionWithDefaultAddress,
      shippingAddress: null,
    };
    vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(sessionWithoutAddress);

    renderCheckout();

    await waitFor(() => {
      expect(screen.getByLabelText(/recipient full name/i)).toBeInTheDocument();
    });

    expect(screen.queryByTestId('checkout-saved-addresses-container')).not.toBeInTheDocument();
  });

  it('saved address fetch failure does not break checkout; falls back to manual entry', async () => {
    vi.mocked(usersApi.getAddresses).mockRejectedValueOnce(new Error('Network error loading addresses'));

    renderCheckout();

    await waitFor(() => {
      // Checkout still loads and user can enter delivery address manually
      expect(screen.getByRole('heading', { name: /Delivery Address/i })).toBeInTheDocument();
    });
  });

  it('redirects unauthenticated visitors to login preserving checkout destination', async () => {
    // Return empty/no session for auth
    const authApiModule = await import('../api/auth.api');
    vi.spyOn(authApiModule.authApi, 'refreshToken').mockRejectedValueOnce(new Error('No session'));
    vi.spyOn(authApiModule.authApi, 'getProfile').mockRejectedValueOnce(new Error('No session'));

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/checkout']}>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/login" element={<div data-testid="login-redirect-target">Login Page</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('login-redirect-target')).toBeInTheDocument();
    });
  });
});
