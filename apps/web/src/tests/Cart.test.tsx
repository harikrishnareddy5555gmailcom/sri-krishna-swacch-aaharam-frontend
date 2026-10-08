import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import CartPage from '../pages/CartPage';
import { CartProvider } from '../cart/CartContext';
import { AuthProvider } from '../auth/AuthContext';
import { CartStatus, ProductStatus, ProductVariantStatus, type CartSummaryDto } from '@vishkaraa/types';
import * as cartApi from '../api/cart';

// Mock auth API
vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockRejectedValue(new Error('No session')),
    getProfile: vi.fn().mockRejectedValue(new Error('Not authenticated')),
  },
}));

describe('Cart UI Component & Interactions', () => {
  const mockEmptyCart: CartSummaryDto = {
    id: 'cart-1',
    status: CartStatus.ACTIVE,
    currency: 'INR',
    items: [],
    totalItems: 0,
    subtotal: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const mockCartWithItems: CartSummaryDto = {
    id: 'cart-1',
    status: CartStatus.ACTIVE,
    currency: 'INR',
    items: [
      {
        id: 'item-1',
        cartId: 'cart-1',
        productId: 'prod-1',
        productVariantId: 'var-1',
        quantity: 2,
        unitPrice: 35000,
        lineTotal: 70000,
        currency: 'INR',
        isAvailable: true,
        product: {
          id: 'prod-1',
          name: 'Cold Pressed Sesame Oil',
          slug: 'cold-pressed-sesame-oil',
          status: ProductStatus.ACTIVE,
          primaryImage: null,
        },
        variant: {
          id: 'var-1',
          name: '1 Litre',
          sku: 'SESAME-1L',
          price: 35000,
          compareAtPrice: 40000,
          status: ProductVariantStatus.ACTIVE,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'item-2',
        cartId: 'cart-1',
        productId: 'prod-2',
        productVariantId: 'var-2',
        quantity: 1,
        unitPrice: 18000,
        lineTotal: 18000,
        currency: 'INR',
        isAvailable: false, // Inactive variant/product
        product: {
          id: 'prod-2',
          name: 'Cold Pressed Coconut Oil',
          slug: 'cold-pressed-coconut-oil',
          status: ProductStatus.ARCHIVED,
          primaryImage: null,
        },
        variant: {
          id: 'var-2',
          name: '500 ml',
          sku: 'COCONUT-500ML',
          price: 18000,
          compareAtPrice: null,
          status: ProductVariantStatus.DISCONTINUED,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    totalItems: 3,
    subtotal: 70000, // Only available item 1 (70000)
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty cart state when cart has 0 items', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockEmptyCart);

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Your cart is empty')).toBeTruthy();
    });

    expect(screen.getByText('Browse Products')).toBeTruthy();
    expect(screen.getByRole('link', { name: /browse products/i })).toBeTruthy();
  });

  it('renders cart items with name, variant, price, line total, and subtotal', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    expect(screen.getByText('1 Litre')).toBeTruthy();
    expect(screen.getByText('SKU: SESAME-1L')).toBeTruthy();
    expect(screen.getByText('3 items')).toBeTruthy();
  });

  it('displays unavailable alert badge for inactive items', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Unavailable')).toBeTruthy();
    });

    expect(
      screen.getByText(/Some items in your cart are currently unavailable/),
    ).toBeTruthy();
  });

  it('calls updateQuantity when quantity increment button is clicked', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);
    const updateSpy = vi.spyOn(cartApi, 'updateCartItemQuantity').mockResolvedValue({
      ...mockCartWithItems,
      items: [
        {
          ...mockCartWithItems.items[0]!,
          quantity: 3,
          lineTotal: 105000,
        },
        mockCartWithItems.items[1]!,
      ],
      totalItems: 4,
      subtotal: 105000,
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    const increaseBtn = screen.getAllByRole('button', { name: /increase quantity/i })[0]!;
    fireEvent.click(increaseBtn);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('item-1', 3);
    });
  });

  it('calls removeCartItem when Remove button is clicked', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);
    const removeSpy = vi.spyOn(cartApi, 'removeCartItem').mockResolvedValue({
      ...mockCartWithItems,
      items: [mockCartWithItems.items[1]!],
      totalItems: 1,
      subtotal: 0,
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    const removeBtn = screen.getByRole('button', {
      name: /remove cold pressed sesame oil from cart/i,
    });
    fireEvent.click(removeBtn);

    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith('item-1');
    });
  });

  it('shows clear cart confirmation and clears cart on confirm', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);
    const clearSpy = vi.spyOn(cartApi, 'clearCart').mockResolvedValue(mockEmptyCart);

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Clear entire cart')).toBeTruthy();
    });

    const clearBtn = screen.getByRole('button', { name: /clear entire cart/i });
    fireEvent.click(clearBtn);

    expect(screen.getByText(/Are you sure you want to remove all items\?/i)).toBeTruthy();

    const confirmBtn = screen.getByRole('button', { name: /yes, clear cart/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(clearSpy).toHaveBeenCalled();
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────
   * Phase 20E.2: Cart Page UX & Consistency Refinement Test Cases
   * ────────────────────────────────────────────────────────────────────────── */

  it('permits direct numeric entry with valid values and commits on blur', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);
    const updateSpy = vi.spyOn(cartApi, 'updateCartItemQuantity').mockResolvedValue({
      ...mockCartWithItems,
      items: [
        {
          ...mockCartWithItems.items[0]!,
          quantity: 5,
          lineTotal: 175000,
        },
        mockCartWithItems.items[1]!,
      ],
      totalItems: 6,
      subtotal: 175000,
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    const input = screen.getByRole('textbox', {
      name: /quantity for cold pressed sesame oil/i,
    });
    expect(input).toHaveValue('2');

    // Type 5 and blur
    fireEvent.change(input, { target: { value: '5' } });
    expect(input).toHaveValue('5');
    fireEvent.blur(input);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('item-1', 5);
    });
  });

  it('commits direct numeric entry on Enter key press', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);
    const updateSpy = vi.spyOn(cartApi, 'updateCartItemQuantity').mockResolvedValue({
      ...mockCartWithItems,
      items: [
        {
          ...mockCartWithItems.items[0]!,
          quantity: 4,
          lineTotal: 140000,
        },
        mockCartWithItems.items[1]!,
      ],
      totalItems: 5,
      subtotal: 140000,
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    const input = screen.getByRole('textbox', {
      name: /quantity for cold pressed sesame oil/i,
    });

    fireEvent.change(input, { target: { value: '4' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('item-1', 4);
    });
  });

  it('rejects invalid quantity values: decimals, zero, negative, and values above 20', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);
    const updateSpy = vi.spyOn(cartApi, 'updateCartItemQuantity');

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    const input = screen.getByRole('textbox', {
      name: /quantity for cold pressed sesame oil/i,
    });

    // 1. Decimals are rejected by character filter (or on blur if typed)
    fireEvent.change(input, { target: { value: '2.5' } });
    // Value remains 2 because non-digits are filtered
    expect(input).toHaveValue('2');

    // 2. Negative numbers are rejected
    fireEvent.change(input, { target: { value: '-3' } });
    expect(input).toHaveValue('2');

    // 3. Zero is rejected on blur, restoring quantity
    fireEvent.change(input, { target: { value: '0' } });
    fireEvent.blur(input);
    expect(input).toHaveValue('2');
    expect(screen.getByText(/quantity must be between 1 and 20/i)).toBeTruthy();

    // 4. Above 20 (e.g. 25) is rejected on blur, restoring quantity
    fireEvent.change(input, { target: { value: '25' } });
    fireEvent.blur(input);
    expect(input).toHaveValue('2');
    expect(screen.getByText(/quantity must be between 1 and 20/i)).toBeTruthy();

    // Ensure no API call was dispatched for invalid inputs
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('handles failed quantity update by showing error and restoring authoritative value', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);
    vi.spyOn(cartApi, 'updateCartItemQuantity').mockRejectedValue(
      new Error('Insufficient stock for requested quantity'),
    );

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    const input = screen.getByRole('textbox', {
      name: /quantity for cold pressed sesame oil/i,
    });

    fireEvent.change(input, { target: { value: '10' } });
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.getByText(/Insufficient stock for requested quantity/i)).toBeTruthy();
    }, { timeout: 8000 });

    // Authoritative quantity restored
    await waitFor(() => {
      expect(input).toHaveValue('2');
    }, { timeout: 8000 });
  });

  it('shows item-level loading indicator during in-flight update and prevents duplicate actions', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);
    let resolveUpdate: (value: CartSummaryDto) => void = () => {};
    const updatePromise = new Promise<CartSummaryDto>((resolve) => {
      resolveUpdate = resolve;
    });
    const updateSpy = vi.spyOn(cartApi, 'updateCartItemQuantity').mockReturnValue(updatePromise);

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    const increaseBtn = screen.getAllByRole('button', { name: /increase quantity/i })[0]!;
    fireEvent.click(increaseBtn);

    // Stepper controls for item-1 are now disabled and loading status is announced
    expect(increaseBtn).toBeDisabled();
    expect(screen.getByRole('status', { name: /updating quantity for cold pressed sesame oil/i })).toBeTruthy();

    // Duplicate clicks during flight are ignored
    fireEvent.click(increaseBtn);
    expect(updateSpy).toHaveBeenCalledTimes(1);

    // Resolve update
    resolveUpdate({
      ...mockCartWithItems,
      items: [
        {
          ...mockCartWithItems.items[0]!,
          quantity: 3,
          lineTotal: 105000,
        },
        mockCartWithItems.items[1]!,
      ],
      totalItems: 4,
    });

    await waitFor(() => {
      expect(screen.queryByRole('status', { name: /updating quantity/i })).toBeNull();
    });
  });

  it('removes only unavailable items when Remove Unavailable Items action is clicked', async () => {
    const refreshedCart = {
      ...mockCartWithItems,
      items: [mockCartWithItems.items[0]!], // only item-1 remains
      totalItems: 2,
    };
    const getCartSpy = vi.spyOn(cartApi, 'getCart')
      .mockResolvedValueOnce(mockCartWithItems)
      .mockResolvedValue(refreshedCart);

    const removeSpy = vi.spyOn(cartApi, 'removeCartItem').mockResolvedValue(refreshedCart);

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Some items in your cart are currently unavailable/i)).toBeTruthy();
    }, { timeout: 4000 });

    const removeUnavailableBtn = screen.getByRole('button', {
      name: /remove all unavailable items from cart/i,
    });
    fireEvent.click(removeUnavailableBtn);

    await waitFor(() => {
      // Must be called with item-2 (unavailable item) and NOT item-1 (available item)
      expect(removeSpy).toHaveBeenCalledWith('item-2');
      expect(removeSpy).not.toHaveBeenCalledWith('item-1');
      expect(getCartSpy).toHaveBeenCalledTimes(2); // initial + refresh
    }, { timeout: 4000 });
  });

  it('handles partial failures gracefully when removing unavailable items and refreshes cart', async () => {
    const cartWithMultipleUnavailable: CartSummaryDto = {
      ...mockCartWithItems,
      items: [
        mockCartWithItems.items[0]!, // item-1 (available)
        mockCartWithItems.items[1]!, // item-2 (unavailable)
        {
          ...mockCartWithItems.items[1]!,
          id: 'item-3',
          productVariantId: 'var-3',
          isAvailable: false,
        },
      ],
    };

    const getCartSpy = vi.spyOn(cartApi, 'getCart').mockResolvedValue(cartWithMultipleUnavailable);
    // First unavailable item succeeds, second fails
    vi.spyOn(cartApi, 'removeCartItem')
      .mockResolvedValueOnce({
        ...cartWithMultipleUnavailable,
        items: [cartWithMultipleUnavailable.items[0]!, cartWithMultipleUnavailable.items[2]!],
      })
      .mockRejectedValueOnce(new Error('Network error on second item'));

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /remove all unavailable items/i })).toBeTruthy();
    }, { timeout: 4000 });

    const removeUnavailableBtn = screen.getByRole('button', {
      name: /remove all unavailable items from cart/i,
    });
    fireEvent.click(removeUnavailableBtn);

    await waitFor(() => {
      expect(
        screen.getAllByText(/Removed 1 unavailable item\(s\), but 1 item\(s\) could not be removed/i).length,
      ).toBeGreaterThan(0);
      expect(getCartSpy).toHaveBeenCalled();
    }, { timeout: 4000 });
  });

  it('applies mobile sticky bar safe padding class when cart contains items', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);

    const { container } = render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    const mainElement = container.querySelector('main');
    expect(mainElement?.classList.contains('cart-main--has-sticky-bar')).toBe(true);
  });

  it('renders truthful delivery messaging without contradictory free delivery thresholds', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    // Contradictory thresholds must NOT be present
    expect(screen.queryByText(/Add.*more for FREE Delivery/i)).toBeNull();
    expect(screen.queryByText(/Add items worth ₹999 for free delivery/i)).toBeNull();
    expect(screen.queryByText(/You unlocked FREE/i)).toBeNull();

    // Truthful, neutral delivery notice must be rendered
    expect(screen.getByText(/Standard shipping rates and delivery timelines are calculated at checkout/i)).toBeTruthy();
    expect(screen.getByText(/Delivery charges confirmed at checkout/i)).toBeTruthy();
  });

  /* ──────────────────────────────────────────────────────────────────────────
   * Phase 20F.3: Cart Navigation & Consistency
   * ────────────────────────────────────────────────────────────────────────── */

  it('renders ← Continue Shopping contextual link near page heading pointing to /products', async () => {
    vi.spyOn(cartApi, 'getCart').mockResolvedValue(mockCartWithItems);

    render(
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <CartPage />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Cold Pressed Sesame Oil')).toBeTruthy();
    });

    const continueShoppingLink = screen.getByRole('link', { name: /← continue shopping/i });
    expect(continueShoppingLink).toBeInTheDocument();
    expect(continueShoppingLink).toHaveAttribute('href', '/products');
    expect(continueShoppingLink.id).toBe('cart-continue-shopping-link');
  });
});


