import { render, screen, fireEvent, waitFor, configure } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CheckoutPage from '../pages/CheckoutPage';
import { AuthProvider } from '../auth/AuthContext';

configure({ asyncUtilTimeout: 5000 });
import {
  CheckoutStatus,
  CheckoutIssueCode,
  PaymentStatus,
  type CheckoutSessionDto,
  type PaymentAttemptDto,
} from '@vishkaraa/types';
import { checkoutApi } from '../api/checkout';
import { paymentApi } from '../api/payment.api.js';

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

// Mock Payment API
vi.mock('../api/payment.api.js', () => ({
  paymentApi: {
    createPaymentAttempt: vi.fn(),
    verifyPayment: vi.fn(),
    getPaymentAttempt: vi.fn(),
  },
}));

// Mock Users API
vi.mock('../api/users.js', () => ({
  usersApi: {
    getAddresses: vi.fn().mockResolvedValue({
      success: true,
      data: [],
    }),
  },
}));

// Mock auth API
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
        email: 'user@vishkaraa.local',
        firstName: 'Organic',
        lastName: 'Buyer',
        role: 'USER',
        permissions: ['checkout:create'],
      },
    }),
  },
}));

describe('CheckoutPage Component & Interactions', () => {
  const mockValidSession: CheckoutSessionDto = {
    id: 'chk-session-123',
    userId: 'user-1',
    cartId: 'cart-1',
    status: CheckoutStatus.ACTIVE,
    currency: 'INR',
    subtotal: 53000, // ₹530.00
    totalItems: 2,
    isValid: true,
    issues: [],
    expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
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
      {
        id: 'chk-item-2',
        checkoutSessionId: 'chk-session-123',
        productId: 'prod-2',
        productVariantId: 'var-2',
        productName: 'Wild Forest Honey',
        variantName: '500g',
        productSku: 'HONEY-500G',
        quantity: 1,
        unitPrice: 18000,
        lineTotal: 18000,
        currency: 'INR',
        primaryImageUrl: null,
        createdAt: new Date().toISOString(),
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderCheckout = () => {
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
  };

  it('renders loading state initially while initializing checkout session', async () => {
    vi.spyOn(checkoutApi, 'initializeCheckout').mockReturnValue(
      new Promise(() => {}),
    );
    renderCheckout();
    await waitFor(() => {
      expect(document.getElementById('checkout-loading')).toBeTruthy();
      expect(
        screen.getByText('Revalidating cart and catalog pricing with server...'),
      ).toBeTruthy();
    });
  });

  it('renders checkout summary with line items, authoritative subtotal, and review status', async () => {
    vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(
      mockValidSession,
    );

    renderCheckout();

    await waitFor(() => {
      expect(document.getElementById('checkout-items-table')).toBeTruthy();
    });

    expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    expect(screen.getByText('Wild Forest Honey')).toBeTruthy();
    expect(screen.getByText('SESAME-1L')).toBeTruthy();
    expect(screen.getByText('HONEY-500G')).toBeTruthy();
    // Subtotal: ₹530.00
    const subtotalEl = document.getElementById('checkout-subtotal');
    expect(subtotalEl?.textContent).toContain('530.00');
    // Proceed to Payment button exists
    expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
  });

  it('displays price change warnings when catalog price differs from cart', async () => {
    const sessionWithPriceChange: CheckoutSessionDto = {
      ...mockValidSession,
      isValid: false,
      issues: [
        {
          code: CheckoutIssueCode.PRICE_CHANGED,
          message: 'Price updated in catalog from ₹300.00 to ₹350.00',
          productId: 'prod-1',
          productVariantId: 'var-1',
          previousPrice: 30000,
          currentPrice: 35000,
        },
      ],
    };

    vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(
      sessionWithPriceChange,
    );

    renderCheckout();

    await waitFor(() => {
      expect(document.getElementById('checkout-validation-alert')).toBeTruthy();
    });

    expect(
      screen.getByText('Price updated in catalog from ₹300.00 to ₹350.00'),
    ).toBeTruthy();
  });

  it('displays unavailable item warning when variant is inactive or discontinued', async () => {
    const sessionWithUnavailableItem: CheckoutSessionDto = {
      ...mockValidSession,
      isValid: false,
      issues: [
        {
          code: CheckoutIssueCode.VARIANT_UNAVAILABLE,
          message: 'Variant is currently inactive or discontinued',
          productId: 'prod-2',
          productVariantId: 'var-2',
        },
      ],
    };

    vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(
      sessionWithUnavailableItem,
    );

    renderCheckout();

    await waitFor(() => {
      expect(document.getElementById('checkout-validation-alert')).toBeTruthy();
    });

    expect(
      screen.getByText('Variant is currently inactive or discontinued'),
    ).toBeTruthy();
    // Return to cart button exists to fix unavailable items
    expect(document.getElementById('btn-return-cart')).toBeTruthy();
  });

  it('displays expired session banner when checkout session expires', async () => {
    const expiredSession: CheckoutSessionDto = {
      ...mockValidSession,
      status: CheckoutStatus.EXPIRED,
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    };

    vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(
      expiredSession,
    );

    renderCheckout();

    await waitFor(() => {
      expect(document.getElementById('checkout-expired-alert')).toBeTruthy();
    });

    expect(
      screen.getByText(/This checkout session has expired to protect price authority/i),
    ).toBeTruthy();
  });

  it('revalidates checkout session when Revalidate button is clicked', async () => {
    vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(
      mockValidSession,
    );
    const revalidateSpy = vi.spyOn(checkoutApi, 'revalidateCheckout').mockResolvedValue({
      session: {
        ...mockValidSession,
        subtotal: 55000,
      },
      isValid: true,
      issues: [],
    });

    renderCheckout();

    await waitFor(() => {
      expect(document.getElementById('btn-revalidate-checkout')).toBeTruthy();
    });

    const revalidateBtn = document.getElementById('btn-revalidate-checkout');
    fireEvent.click(revalidateBtn!);

    await waitFor(() => {
      expect(revalidateSpy).toHaveBeenCalledWith(
        'chk-session-123',
      );
      const subtotalEl = document.getElementById('checkout-subtotal');
      expect(subtotalEl?.textContent).toContain('550.00');
    });
  });

  it('displays authoritative payable total matching backend session subtotal without unsupported fee', async () => {
    vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(
      mockValidSession,
    );

    renderCheckout();

    await waitFor(() => {
      expect(document.getElementById('checkout-subtotal')).toBeTruthy();
    });

    const subtotalEl = document.getElementById('checkout-subtotal');
    const deliveryFeeEl = document.getElementById('checkout-delivery-fee');
    const totalEl = document.getElementById('checkout-total');

    expect(subtotalEl?.textContent).toContain('530.00');
    expect(deliveryFeeEl?.textContent).toContain('Delivery information is provided with your order.');
    expect(deliveryFeeEl?.textContent).not.toContain('Included in subtotal');
    expect(deliveryFeeEl?.textContent).not.toContain('Standard delivery timeline applies');
    // Crucial: Must match 530.00, NOT 580.00 (the old +₹50.00 fee)
    expect(totalEl?.textContent).toContain('530.00');
    expect(totalEl?.textContent).not.toContain('580.00');

    // Legacy roadmap badge and contradictory notices must be absent
    expect(screen.queryByText('Next: Phase 07 Payment & Orders')).toBeNull();
    expect(screen.queryByText('Taxes & Delivery will be calculated in Payment Phase')).toBeNull();
  });

  describe('Authoritative Cart Synchronization (Phase 20D.8.1)', () => {
    it('triggers authoritative cart synchronization upon successful payment verification', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue({
        ...mockValidSession,
        shippingAddress: {
          name: 'Organic Buyer',
          phone: '9876543210',
          line1: '123 Natural Way',
          city: 'Chennai',
          state: 'Tamil Nadu',
          postalCode: '600001',
          country: 'IN',
        },
      });

      const mockAttemptResult: PaymentAttemptDto = {
        id: 'attempt-123',
        userId: 'user-1',
        checkoutSessionId: 'chk-session-123',
        amount: 53000,
        currency: 'INR',
        status: PaymentStatus.CREATED,
        provider: 'MOCK',
        providerOrderId: 'order_mock_123',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      vi.spyOn(paymentApi, 'createPaymentAttempt').mockResolvedValue(mockAttemptResult);

      vi.spyOn(paymentApi, 'verifyPayment').mockResolvedValue({
        payment: mockAttemptResult,
        order: {
          id: 'ord-123',
          orderNumber: 'VN-202610-12345678',
        },
      });

      renderCheckout();

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      const proceedBtn = document.getElementById('btn-proceed-payment');
      fireEvent.click(proceedBtn!);

      await waitFor(() => {
        expect(paymentApi.createPaymentAttempt).toHaveBeenCalled();
        expect(paymentApi.verifyPayment).toHaveBeenCalled();
        expect(mockRefreshCart).toHaveBeenCalled();
        expect(screen.getByText(/Order placed and confirmed successfully/i)).toBeTruthy();
      });
    });

    it('does not trigger cart synchronization when payment fails', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue({
        ...mockValidSession,
        shippingAddress: {
          name: 'Organic Buyer',
          phone: '9876543210',
          line1: '123 Natural Way',
          city: 'Chennai',
          state: 'Tamil Nadu',
          postalCode: '600001',
          country: 'IN',
        },
      });

      vi.spyOn(paymentApi, 'createPaymentAttempt').mockRejectedValue(
        new Error('Payment gateway unavailable'),
      );

      renderCheckout();

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      const proceedBtn = document.getElementById('btn-proceed-payment');
      fireEvent.click(proceedBtn!);

      await waitFor(() => {
        expect(screen.getByText('Payment gateway unavailable')).toBeTruthy();
        expect(mockRefreshCart).not.toHaveBeenCalled();
      });
    });

    it('gracefully handles cart refresh failure without breaking order confirmation', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue({
        ...mockValidSession,
        shippingAddress: {
          name: 'Organic Buyer',
          phone: '9876543210',
          line1: '123 Natural Way',
          city: 'Chennai',
          state: 'Tamil Nadu',
          postalCode: '600001',
          country: 'IN',
        },
      });

      const mockAttemptResult: PaymentAttemptDto = {
        id: 'attempt-123',
        userId: 'user-1',
        checkoutSessionId: 'chk-session-123',
        amount: 53000,
        currency: 'INR',
        status: PaymentStatus.CREATED,
        provider: 'MOCK',
        providerOrderId: 'order_mock_123',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      vi.spyOn(paymentApi, 'createPaymentAttempt').mockResolvedValue(mockAttemptResult);

      vi.spyOn(paymentApi, 'verifyPayment').mockResolvedValue({
        payment: mockAttemptResult,
        order: {
          id: 'ord-123',
          orderNumber: 'VN-202610-12345678',
        },
      });

      mockRefreshCart.mockRejectedValueOnce(new Error('Network glitch during cart sync'));

      renderCheckout();

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      const proceedBtn = document.getElementById('btn-proceed-payment');
      fireEvent.click(proceedBtn!);

      await waitFor(() => {
        expect(mockRefreshCart).toHaveBeenCalled();
        expect(screen.getByText(/Order placed and confirmed successfully/i)).toBeTruthy();
      });
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  Phase 20D.8.5B: Buy Now Checkout Integration                                */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Phase 20D.8.5B: Buy Now Checkout Integration', () => {
    const mockBuyNowSession: CheckoutSessionDto = {
      id: 'chk-session-buynow-999',
      userId: 'user-1',
      cartId: null, // Buy Now session is independent of customer's persistent cart
      status: CheckoutStatus.ACTIVE,
      currency: 'INR',
      subtotal: 35000, // ₹350.00
      totalItems: 1,
      isValid: true,
      issues: [],
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [
        {
          id: 'chk-item-buynow-1',
          checkoutSessionId: 'chk-session-buynow-999',
          productId: 'prod-sesame-1',
          productVariantId: 'var-1000ml',
          productName: 'Cold Pressed Sesame Oil',
          variantName: '1 L',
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

    const renderCheckoutWithRoute = (initialRoute = '/checkout') => {
      return render(
        <AuthProvider>
          <MemoryRouter initialEntries={[initialRoute]}>
            <Routes>
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/cart" element={<div data-testid="cart-page">Cart Page</div>} />
              <Route path="/products/:id" element={<div data-testid="product-page">Product Page</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );
    };

    it('7. Buy Now query parameters create the correct buyNowItem API request', async () => {
      const initSpy = vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockBuyNowSession);

      renderCheckoutWithRoute(
        '/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=2',
      );

      await waitFor(() => {
        expect(initSpy).toHaveBeenCalledWith({
          buyNowItem: {
            productId: 'prod-sesame-1',
            productVariantId: 'var-1000ml',
            quantity: 2,
          },
        });
      });
    });

    it('8. Buy Now checkout displays only the returned single-item session and correct subtotal', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockBuyNowSession);

      renderCheckoutWithRoute(
        '/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=1',
      );

      await waitFor(() => {
        expect(screen.getByText('Order Items (1)')).toBeTruthy();
        expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
        expect(screen.getByText('SESAME-1L')).toBeTruthy();
        expect(screen.queryByText('Wild Forest Honey')).toBeNull();
      });
    });

    it('9. Buy Now does not use cart items as its checkout contents', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockBuyNowSession);

      renderCheckoutWithRoute(
        '/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=1',
      );

      await waitFor(() => {
        // Mock cart context has itemCount: 2, but checkout session only renders the 1 Buy Now item
        expect(screen.getByText('Order Items (1)')).toBeTruthy();
        expect(screen.queryByText('Wild Forest Honey')).toBeNull();
      });
    });

    it('10. Malformed or incomplete query parameters do not fall back to normal cart checkout', async () => {
      const initSpy = vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockValidSession);

      // Incomplete query: has buyNow=1 but missing variantId
      renderCheckoutWithRoute('/checkout?buyNow=1&productId=prod-sesame-1');

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeTruthy();
        expect(screen.getByText(/Incomplete Buy Now parameters/i)).toBeTruthy();
        expect(screen.getByRole('link', { name: /return to product/i })).toBeTruthy();
      });

      // API must NOT be called with normal cart fallback
      expect(initSpy).not.toHaveBeenCalled();
    });

    it('11. Re-render/Strict Mode does not create duplicate checkout sessions', async () => {
      const initSpy = vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockBuyNowSession);

      const { rerender } = render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=1']}>
            <Routes>
              <Route path="/checkout" element={<CheckoutPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );

      await waitFor(() => {
        expect(initSpy).toHaveBeenCalledTimes(1);
      });

      // Simulate React re-render with identical search
      rerender(
        <AuthProvider>
          <MemoryRouter initialEntries={['/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=1']}>
            <Routes>
              <Route path="/checkout" element={<CheckoutPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );

      // Should still be exactly 1 call
      expect(initSpy).toHaveBeenCalledTimes(1);
    });

    it('12. Normal cart checkout without Buy Now parameters remains unchanged', async () => {
      const initSpy = vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockValidSession);

      renderCheckoutWithRoute('/checkout');

      await waitFor(() => {
        // Called without buyNowItem
        expect(initSpy).toHaveBeenCalledWith();
        expect(screen.getByText('Order Items (2)')).toBeTruthy();
      });
    });

    it('13. Saved address selection and payment flow remain connected to the returned Buy Now session', async () => {
      const sessionWithAddress: CheckoutSessionDto = {
        ...mockBuyNowSession,
        shippingAddress: {
          name: 'Organic Buyer',
          phone: '9876543210',
          line1: '123 Farm Lane',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560001',
          country: 'IN',
        },
      };

      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(sessionWithAddress);

      const mockAttempt: PaymentAttemptDto = {
        id: 'attempt-buynow-1',
        userId: 'user-1',
        checkoutSessionId: 'chk-session-buynow-999',
        amount: 35000,
        currency: 'INR',
        status: PaymentStatus.CREATED,
        provider: 'MOCK',
        providerOrderId: 'order_mock_bn_1',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const createAttemptSpy = vi.spyOn(paymentApi, 'createPaymentAttempt').mockResolvedValue(mockAttempt);
      const verifyPaymentSpy = vi.spyOn(paymentApi, 'verifyPayment').mockResolvedValue({
        payment: mockAttempt,
        order: { id: 'ord-bn-1', orderNumber: 'VN-202610-BUYNOW1' },
      });

      renderCheckoutWithRoute('/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=1');

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      fireEvent.click(document.getElementById('btn-proceed-payment')!);

      await waitFor(() => {
        expect(createAttemptSpy).toHaveBeenCalledWith({
          checkoutSessionId: 'chk-session-buynow-999',
          idempotencyKey: 'pay_chk-session-buynow-999',
          resetActive: false,
        });
        expect(verifyPaymentSpy).toHaveBeenCalled();
        expect(screen.getByText(/Order placed and confirmed successfully/i)).toBeTruthy();
      });
    });

    it('14. Buy Now order confirmation calls refreshCart without clearing regular cart items', async () => {
      const sessionWithAddress: CheckoutSessionDto = {
        ...mockBuyNowSession,
        shippingAddress: {
          name: 'Organic Buyer',
          phone: '9876543210',
          line1: '123 Farm Lane',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560001',
          country: 'IN',
        },
      };

      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(sessionWithAddress);

      const mockAttempt: PaymentAttemptDto = {
        id: 'attempt-buynow-1',
        userId: 'user-1',
        checkoutSessionId: 'chk-session-buynow-999',
        amount: 35000,
        currency: 'INR',
        status: PaymentStatus.CREATED,
        provider: 'MOCK',
        providerOrderId: 'order_mock_bn_1',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      vi.spyOn(paymentApi, 'createPaymentAttempt').mockResolvedValue(mockAttempt);
      vi.spyOn(paymentApi, 'verifyPayment').mockResolvedValue({
        payment: mockAttempt,
        order: { id: 'ord-bn-1', orderNumber: 'VN-202610-BUYNOW1' },
      });

      renderCheckoutWithRoute('/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=1');

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      fireEvent.click(document.getElementById('btn-proceed-payment')!);

      await waitFor(() => {
        expect(mockRefreshCart).toHaveBeenCalled();
        expect(screen.getByText('VN-202610-BUYNOW1')).toBeTruthy();
      });
    });

    it('15. Malformed quantity query parameter stops checkout and displays error alert', async () => {
      const initSpy = vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockBuyNowSession);

      renderCheckoutWithRoute('/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=1.5');

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeTruthy();
        expect(screen.getByText(/Invalid quantity specified for Buy Now/i)).toBeTruthy();
        expect(screen.getByRole('link', { name: /return to product/i })).toBeTruthy();
      });

      expect(initSpy).not.toHaveBeenCalled();
    });

    it('16. Buy Now session with validation issues renders issues alert and prevents payment', async () => {
      const issueSession: CheckoutSessionDto = {
        ...mockBuyNowSession,
        shippingAddress: {
          name: 'Organic Buyer',
          phone: '9876543210',
          line1: '123 Farm Lane',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560001',
          country: 'IN',
        },
        isValid: false,
        status: CheckoutStatus.CANCELLED,
        issues: [
          {
            code: CheckoutIssueCode.VARIANT_UNAVAILABLE,
            message: 'Selected variant is no longer available.',
            productId: 'prod-sesame-1',
            productVariantId: 'var-1000ml',
            productName: 'Cold Pressed Sesame Oil',
          },
        ],
      };

      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(issueSession);

      renderCheckoutWithRoute('/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=1');

      await waitFor(() => {
        expect(screen.getByText('Action Required:')).toBeTruthy();
        expect(screen.getByText('Selected variant is no longer available.')).toBeTruthy();
        expect(screen.getByRole('link', { name: /return to product/i })).toBeTruthy();
      });

      // Proceed to payment button must be disabled when session has invalid issues
      const payBtn = document.getElementById('btn-proceed-payment') as HTMLButtonElement;
      expect(payBtn).toBeTruthy();
      expect(payBtn.disabled).toBe(true);
      expect(payBtn.title).toContain('Resolve validation issues before payment');
    });

    it('17. Buy Now session with PRICE_CHANGED renders price notice and return link', async () => {
      const priceChangeSession: CheckoutSessionDto = {
        ...mockBuyNowSession,
        isValid: false,
        status: CheckoutStatus.CANCELLED,
        issues: [
          {
            code: CheckoutIssueCode.PRICE_CHANGED,
            message: 'Price for Cold Pressed Sesame Oil has changed from ₹350.00 to ₹380.00.',
            productId: 'prod-sesame-1',
            productVariantId: 'var-1000ml',
            productName: 'Cold Pressed Sesame Oil',
            sku: 'SESAME-1L',
            previousPrice: 35000,
            currentPrice: 38000,
          },
        ],
      };

      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(priceChangeSession);

      renderCheckoutWithRoute('/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=1');

      await waitFor(() => {
        expect(screen.getByText('Price Update:')).toBeTruthy();
        expect(screen.getByText(/Price for Cold Pressed Sesame Oil has changed/i)).toBeTruthy();
        expect(screen.getByRole('link', { name: /return to product/i })).toBeTruthy();
      });
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  Phase 20E.3: Price Alignment, Form Accessibility & Payment Safety           */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Phase 20E.3: Price Alignment, Form Accessibility & Payment Safety', () => {
    it('Buy Now checkout payable amount strictly matches authoritative session subtotal without fee addition', async () => {
      const mockBuyNowSession: CheckoutSessionDto = {
        id: 'chk-session-buynow-350',
        userId: 'user-1',
        cartId: null,
        status: CheckoutStatus.ACTIVE,
        currency: 'INR',
        subtotal: 35000, // ₹350.00
        totalItems: 1,
        isValid: true,
        issues: [],
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        items: [
          {
            id: 'chk-item-buynow-1',
            checkoutSessionId: 'chk-session-buynow-350',
            productId: 'prod-sesame-1',
            productVariantId: 'var-1000ml',
            productName: 'Cold Pressed Sesame Oil',
            variantName: '1 L',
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

      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockBuyNowSession);

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/checkout?buyNow=1&productId=prod-sesame-1&variantId=var-1000ml&quantity=1']}>
            <Routes>
              <Route path="/checkout" element={<CheckoutPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );

      await waitFor(() => {
        expect(document.getElementById('checkout-subtotal')).toBeTruthy();
      });

      const subtotalEl = document.getElementById('checkout-subtotal');
      const deliveryFeeEl = document.getElementById('checkout-delivery-fee');
      const totalEl = document.getElementById('checkout-total');

      expect(subtotalEl?.textContent).toContain('350.00');
      expect(deliveryFeeEl?.textContent).toContain('Delivery information is provided with your order.');
      expect(deliveryFeeEl?.textContent).not.toContain('Included in subtotal');
      // Payable amount must match backend session subtotal ₹350.00, NOT ₹400.00
      expect(totalEl?.textContent).toContain('350.00');
      expect(totalEl?.textContent).not.toContain('400.00');
    });

    it('address form validation associates input fields with error spans via aria-describedby and role=alert', async () => {
      // Mock session without shipping address and empty saved addresses to show manual entry form
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue({
        ...mockValidSession,
        shippingAddress: null,
      });

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/checkout']}>
            <Routes>
              <Route path="/checkout" element={<CheckoutPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );

      await waitFor(() => {
        expect(document.getElementById('btn-save-address')).toBeTruthy();
      });

      const nameInput = document.getElementById('address-name') as HTMLInputElement;
      expect(nameInput).toBeTruthy();
      fireEvent.change(nameInput, { target: { value: '' } });

      // Submit the form with empty fields
      const saveBtn = document.getElementById('btn-save-address');
      fireEvent.click(saveBtn!);

      await waitFor(() => {
        expect(screen.getByText('Full name is required')).toBeTruthy();
      });

      // Validate aria-invalid, aria-describedby, and role="alert"
      expect(nameInput.getAttribute('aria-invalid')).toBe('true');
      expect(nameInput.getAttribute('aria-describedby')).toBe('address-name-error');
      const nameError = document.getElementById('address-name-error');
      expect(nameError?.getAttribute('role')).toBe('alert');

      const phoneInput = document.getElementById('address-phone') as HTMLInputElement;
      expect(phoneInput.getAttribute('aria-invalid')).toBe('true');
      expect(phoneInput.getAttribute('aria-describedby')).toBe('address-phone-error');
      const phoneError = document.getElementById('address-phone-error');
      expect(phoneError?.getAttribute('role')).toBe('alert');

      const line1Input = document.getElementById('address-line1') as HTMLInputElement;
      expect(line1Input.getAttribute('aria-invalid')).toBe('true');
      expect(line1Input.getAttribute('aria-describedby')).toBe('address-line1-error');
      const line1Error = document.getElementById('address-line1-error');
      expect(line1Error?.getAttribute('role')).toBe('alert');

      const cityInput = document.getElementById('address-city') as HTMLInputElement;
      expect(cityInput.getAttribute('aria-invalid')).toBe('true');
      expect(cityInput.getAttribute('aria-describedby')).toBe('address-city-error');
      const cityError = document.getElementById('address-city-error');
      expect(cityError?.getAttribute('role')).toBe('alert');

      const stateInput = document.getElementById('address-state') as HTMLInputElement;
      expect(stateInput.getAttribute('aria-invalid')).toBe('true');
      expect(stateInput.getAttribute('aria-describedby')).toBe('address-state-error');
      const stateError = document.getElementById('address-state-error');
      expect(stateError?.getAttribute('role')).toBe('alert');

      const pincodeInput = document.getElementById('address-pincode') as HTMLInputElement;
      expect(pincodeInput.getAttribute('aria-invalid')).toBe('true');
      expect(pincodeInput.getAttribute('aria-describedby')).toBe('address-postal-code-error');
      const pincodeError = document.getElementById('address-postal-code-error');
      expect(pincodeError?.getAttribute('role')).toBe('alert');
    });

    it('prevents duplicate payment attempt and displays processing status indicator when in progress', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue({
        ...mockValidSession,
        shippingAddress: {
          name: 'Organic Buyer',
          phone: '9876543210',
          line1: '123 Natural Way',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560001',
          country: 'IN',
        },
      });

      // Hanging createPaymentAttempt promise to simulate active processing
      const createAttemptSpy = vi.spyOn(paymentApi, 'createPaymentAttempt').mockReturnValue(
        new Promise(() => {}),
      );

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/checkout']}>
            <Routes>
              <Route path="/checkout" element={<CheckoutPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      const proceedBtn = document.getElementById('btn-proceed-payment') as HTMLButtonElement;
      expect(proceedBtn.disabled).toBe(false);

      // First click: triggers createPaymentAttempt
      fireEvent.click(proceedBtn);

      await waitFor(() => {
        expect(createAttemptSpy).toHaveBeenCalledTimes(1);
        expect(proceedBtn.disabled).toBe(true);
        expect(document.getElementById('checkout-payment-processing-alert')).toBeTruthy();
      });

      expect(screen.getByText(/Connecting with secure payment gateway/i)).toBeTruthy();

      // Subsequent click while isProcessingPayment is true: must NOT create duplicate attempt
      fireEvent.click(proceedBtn);
      expect(createAttemptSpy).toHaveBeenCalledTimes(1);
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  Phase 20E.4: Premium Payment Result & Order Confirmation UX                 */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Phase 20E.4: Premium Payment Result & Order Confirmation UX', () => {
    const mockReadySession: CheckoutSessionDto = {
      ...mockValidSession,
      shippingAddress: {
        name: 'Senthil Nathan',
        phone: '9876543210',
        line1: '45 Green Garden Avenue',
        line2: 'Near Botanical Nursery',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        postalCode: '641001',
        country: 'IN',
      },
    };

    it('1. Confirmed Order Success: renders premium experience with backend order number, verified status, and actions', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockReadySession);

      const mockAttempt: PaymentAttemptDto = {
        id: 'attempt-conf-777',
        userId: 'user-1',
        checkoutSessionId: 'chk-session-123',
        amount: 53000,
        currency: 'INR',
        status: PaymentStatus.CAPTURED,
        provider: 'MOCK',
        providerOrderId: 'order_mock_conf_777',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      vi.spyOn(paymentApi, 'createPaymentAttempt').mockResolvedValue(mockAttempt);
      vi.spyOn(paymentApi, 'verifyPayment').mockResolvedValue({
        payment: mockAttempt,
        order: {
          id: 'ord-conf-777',
          orderNumber: 'VN-202610-CONF777',
          totalPaise: 53000,
          status: 'CONFIRMED',
          shippingAddressSnapshot: mockReadySession.shippingAddress,
        },
      });

      renderCheckout();

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      fireEvent.click(document.getElementById('btn-proceed-payment')!);

      await waitFor(() => {
        expect(document.getElementById('order-confirmed-experience')).toBeTruthy();
      });

      // Clear heading: “Your order is placed!”
      const heading = document.getElementById('confirmed-order-heading');
      expect(heading?.textContent).toContain('Your order is placed!');

      // Confirmed order number from backend
      const orderNumEl = document.getElementById('confirmed-order-number');
      expect(orderNumEl?.textContent).toBe('VN-202610-CONF777');

      // Verified payment status
      const statusEl = document.getElementById('confirmed-payment-status');
      expect(statusEl?.textContent).toBe('CAPTURED');

      // Payment attempt reference
      const refEl = document.getElementById('confirmed-payment-reference');
      expect(refEl?.textContent).toBe('attempt-conf-777');

      // Order Amount
      const amtEl = document.getElementById('confirmed-order-amount');
      expect(amtEl?.textContent).toContain('530.00');

      // What happens next explanation
      const nextStepsEl = document.getElementById('confirmed-next-steps');
      expect(nextStepsEl?.textContent).toContain('What happens next?');
      expect(nextStepsEl?.textContent).toContain('authoritative order system');
      expect(nextStepsEl?.textContent).toContain('Delivery information is provided with your order.');

      // Navigation actions
      const viewOrderBtn = document.getElementById('btn-view-confirmed-order');
      expect(viewOrderBtn).toBeTruthy();
      expect(viewOrderBtn?.getAttribute('href')).toBe('/orders/VN-202610-CONF777');

      const allOrdersBtn = document.getElementById('btn-all-orders');
      expect(allOrdersBtn).toBeTruthy();
      expect(allOrdersBtn?.getAttribute('href')).toBe('/orders');
      expect(allOrdersBtn?.textContent).toContain('All orders');

      const continueBtn = document.getElementById('btn-continue-shopping');
      expect(continueBtn).toBeTruthy();
      expect(continueBtn?.getAttribute('href')).toBe('/');
    });

    it('2. Pending verification: does not show false success and prevents duplicate payments', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockReadySession);

      const mockAttempt: PaymentAttemptDto = {
        id: 'attempt-pend-111',
        userId: 'user-1',
        checkoutSessionId: 'chk-session-123',
        amount: 53000,
        currency: 'INR',
        status: PaymentStatus.PENDING,
        provider: 'MOCK',
        providerOrderId: 'order_mock_pend_111',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      vi.spyOn(paymentApi, 'createPaymentAttempt').mockResolvedValue(mockAttempt);
      // Simulate verification still in progress or incomplete (no order returned yet)
      vi.spyOn(paymentApi, 'verifyPayment').mockResolvedValue({
        payment: mockAttempt,
        order: null,
      });

      renderCheckout();

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      fireEvent.click(document.getElementById('btn-proceed-payment')!);

      await waitFor(() => {
        expect(document.getElementById('payment-pending-banner')).toBeTruthy();
      });

      // Crucial: Must NEVER show order confirmation when order is not confirmed
      expect(document.getElementById('order-confirmed-experience')).toBeNull();
      expect(screen.queryByText(/Your order is placed!/i)).toBeNull();

      // Duplicate payment prevented: proceed button disabled
      const proceedBtn = document.getElementById('btn-proceed-payment') as HTMLButtonElement;
      expect(proceedBtn.disabled).toBe(true);

      // Safe re-check action is provided
      const recheckBtn = document.getElementById('btn-recheck-status');
      expect(recheckBtn).toBeTruthy();
    });

    it('3. Cancelled payment: handles window closure with safe resume action and no duplicate orders', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockReadySession);

      // Simulate a Razorpay window where modal was dismissed
      let capturedDismissCallback: (() => void) | null = null;
      class MockRazorpay {
        constructor(options: { modal?: { ondismiss?: () => void } }) {
          capturedDismissCallback = options.modal?.ondismiss || null;
        }
        open() {
          if (capturedDismissCallback) {
            capturedDismissCallback();
          }
        }
      }
      (window as unknown as { Razorpay: typeof MockRazorpay }).Razorpay = MockRazorpay;

      // Mock non-test mode environment flag
      const mockEnv = import.meta as unknown as { env: { MODE: string } };
      const originalMode = mockEnv.env?.MODE;
      mockEnv.env = { ...mockEnv.env, MODE: 'development' };
      (import.meta as unknown as { env: Record<string, string> }).env['VITE_RAZORPAY_KEY_ID'] = 'rzp_test_mock';

      const mockAttempt: PaymentAttemptDto = {
        id: 'attempt-canc-222',
        userId: 'user-1',
        checkoutSessionId: 'chk-session-123',
        amount: 53000,
        currency: 'INR',
        status: PaymentStatus.CREATED,
        provider: 'RAZORPAY',
        providerOrderId: 'order_rzp_canc_222',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      vi.spyOn(paymentApi, 'createPaymentAttempt').mockResolvedValue(mockAttempt);

      renderCheckout();

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      fireEvent.click(document.getElementById('btn-proceed-payment')!);

      await waitFor(() => {
        expect(document.getElementById('payment-cancelled-banner')).toBeTruthy();
      });

      expect(screen.getByText(/Payment Window Closed or Cancelled/i)).toBeTruthy();
      expect(document.getElementById('order-confirmed-experience')).toBeNull();

      // Safe resume payment action is available
      const resumeBtn = document.getElementById('btn-resume-payment');
      expect(resumeBtn).toBeTruthy();

      // Cleanup env
      mockEnv.env.MODE = originalMode;
      delete (window as unknown as { Razorpay?: unknown }).Razorpay;
    });

    it('4. Unknown / Delayed status: provides re-check without allowing duplicate immediate payment', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockReadySession);

      // In development mode with Razorpay SDK
      class MockRazorpayError {
        options: Record<string, unknown>;
        constructor(options: Record<string, unknown>) {
          this.options = options;
        }
        open() {
          const handler = this.options['handler'] as ((res: Record<string, string>) => Promise<void>) | undefined;
          if (handler) {
            void handler({
              razorpay_payment_id: 'pay_rzp_unknown_123',
              razorpay_order_id: 'order_rzp_unknown_123',
              razorpay_signature: 'sig_unknown_123',
            });
          }
        }
      }
      (window as unknown as { Razorpay: typeof MockRazorpayError }).Razorpay = MockRazorpayError;
      const mockEnv = import.meta as unknown as { env: { MODE: string } };
      const originalMode = mockEnv.env?.MODE;
      mockEnv.env = { ...mockEnv.env, MODE: 'development' };
      (import.meta as unknown as { env: Record<string, string> }).env['VITE_RAZORPAY_KEY_ID'] = 'rzp_test_mock';

      const mockAttempt: PaymentAttemptDto = {
        id: 'attempt-unk-333',
        userId: 'user-1',
        checkoutSessionId: 'chk-session-123',
        amount: 53000,
        currency: 'INR',
        status: PaymentStatus.PENDING,
        provider: 'RAZORPAY',
        providerOrderId: 'order_rzp_unknown_123',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      vi.spyOn(paymentApi, 'createPaymentAttempt').mockResolvedValue(mockAttempt);
      // Simulate verification timeout or signature verification network blip
      vi.spyOn(paymentApi, 'verifyPayment').mockRejectedValue(
        new Error('Signature verification gateway timeout. Order reconciliation is queued.'),
      );

      renderCheckout();

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      fireEvent.click(document.getElementById('btn-proceed-payment')!);

      await waitFor(() => {
        expect(document.getElementById('payment-unknown-banner')).toBeTruthy();
      });

      // Customer is warned not to pay again to prevent double debit
      expect(screen.getByText(/Payment Verification Delayed/i)).toBeTruthy();
      expect(document.getElementById('unknown-payment-warning')).toBeTruthy();

      const proceedBtn = document.getElementById('btn-proceed-payment') as HTMLButtonElement;
      expect(proceedBtn.disabled).toBe(true);

      // Now customer clicks "Check Payment Status" re-check button
      const getAttemptSpy = vi.spyOn(paymentApi, 'getPaymentAttempt').mockResolvedValue({
        ...mockAttempt,
        status: PaymentStatus.CAPTURED,
      });

      const recheckBtn = document.getElementById('btn-recheck-status');
      expect(recheckBtn).toBeTruthy();
      fireEvent.click(recheckBtn!);

      await waitFor(() => {
        expect(getAttemptSpy).toHaveBeenCalledWith('attempt-unk-333');
        // Once verified as CAPTURED, transitions to confirmed!
        expect(document.getElementById('order-confirmed-experience')).toBeTruthy();
      });

      // Cleanup env
      mockEnv.env.MODE = originalMode;
      delete (window as unknown as { Razorpay?: unknown }).Razorpay;
    });

    it('5. Customer-controlled order navigation without automatic redirect timer', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockReadySession);

      const mockAttempt: PaymentAttemptDto = {
        id: 'attempt-conf-888',
        userId: 'user-1',
        checkoutSessionId: 'chk-session-123',
        amount: 53000,
        currency: 'INR',
        status: PaymentStatus.CAPTURED,
        provider: 'MOCK',
        providerOrderId: 'order_mock_conf_888',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      vi.spyOn(paymentApi, 'createPaymentAttempt').mockResolvedValue(mockAttempt);
      vi.spyOn(paymentApi, 'verifyPayment').mockResolvedValue({
        payment: mockAttempt,
        order: {
          id: 'ord-conf-888',
          orderNumber: 'VN-202610-CONF888',
          totalPaise: 53000,
          status: 'CONFIRMED',
          shippingAddressSnapshot: mockReadySession.shippingAddress,
        },
      });

      renderCheckout();

      await waitFor(() => {
        expect(document.getElementById('btn-proceed-payment')).toBeTruthy();
      });

      fireEvent.click(document.getElementById('btn-proceed-payment')!);

      await waitFor(() => {
        expect(document.getElementById('order-confirmed-experience')).toBeTruthy();
      });

      // No auto-redirect timer or cancel button exists — customer controls navigation
      expect(document.getElementById('btn-cancel-auto-redirect')).toBeNull();
      expect(screen.queryByText(/Redirecting to your order in/i)).toBeNull();

      // Confirmation experience remains rendered without automatic navigation
      expect(document.getElementById('order-confirmed-experience')).toBeTruthy();

      // Customer retains full control via direct navigation links
      const viewOrderBtn = document.getElementById('btn-view-confirmed-order');
      expect(viewOrderBtn).toBeTruthy();
      expect(viewOrderBtn?.getAttribute('href')).toBe('/orders/VN-202610-CONF888');

      const allOrdersBtn = document.getElementById('btn-all-orders');
      expect(allOrdersBtn).toBeTruthy();
      expect(allOrdersBtn?.getAttribute('href')).toBe('/orders');

      const continueBtn = document.getElementById('btn-continue-shopping');
      expect(continueBtn).toBeTruthy();
      expect(continueBtn?.getAttribute('href')).toBe('/');
    });

    it('6. Unverified wording audit: neutral delivery wording and absence of unverified promises', async () => {
      vi.spyOn(checkoutApi, 'initializeCheckout').mockResolvedValue(mockReadySession);

      renderCheckout();

      await waitFor(() => {
        expect(document.getElementById('checkout-delivery-fee')).toBeTruthy();
      });

      const deliveryFeeEl = document.getElementById('checkout-delivery-fee');
      expect(deliveryFeeEl?.textContent).toContain('Delivery information is provided with your order.');

      // Prohibited unverified claims must be absent
      expect(screen.queryByText(/Included in subtotal/i)).toBeNull();
      expect(screen.queryByText(/Standard delivery timeline applies/i)).toBeNull();
      expect(screen.queryByText(/100% Raw & Authentic Wood-Pressed Purity/i)).toBeNull();
      expect(screen.queryByText(/Standard delivery included for this order/i)).toBeNull();
      expect(screen.queryByText(/Free delivery/i)).toBeNull();
    });
  });
});


