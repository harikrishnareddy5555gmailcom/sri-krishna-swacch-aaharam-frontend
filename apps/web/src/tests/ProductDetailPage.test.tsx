import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import ProductDetailPage from '../pages/ProductDetailPage';
import * as catalogApi from '../api/catalog';
import { ProductStatus, MediaType, ProductVariantStatus } from '@vishkaraa/types';
import type { PublicProductDetailDto } from '@vishkaraa/types';

/* ── Mocks ─────────────────────────────────────────────────────────── */

const mockAddToCart = vi.fn().mockResolvedValue(undefined);

vi.mock('../cart/CartContext', () => ({
  useCart: () => ({
    addToCart: mockAddToCart,
    itemCount: 2,
  }),
  useCartSafe: () => ({
    addToCart: mockAddToCart,
    itemCount: 2,
  }),
  CartProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../wishlist/WishlistContext', () => ({
  useWishlist: () => ({
    isWishlisted: vi.fn().mockReturnValue(false),
    addToWishlist: vi.fn(),
    removeFromWishlist: vi.fn(),
    items: [],
  }),
  WishlistProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../components/Header', () => ({
  Header: () => <header data-testid="mock-header">Header</header>,
}));

vi.mock('../components/Footer', () => ({
  Footer: () => <footer data-testid="mock-footer">Footer</footer>,
}));

const mockProductDetail: PublicProductDetailDto = {
  id: 'prod-sesame-1',
  name: 'Organic Sesame Oil',
  slug: 'organic-sesame-oil',
  brand: 'Vishkaraa Naturals',
  status: ProductStatus.ACTIVE,
  categoryId: 'cat-oils-1',
  currency: 'INR',
  fromPrice: 35000,
  fromCompareAtPrice: 45000,
  isLowStock: false,
  isOutOfStock: false,
  description: 'Pure traditional oil produced through unheated mechanical pressing.',
  metadata: {
    packageSize: '500 ml',
    usesAndFeatures: [
      'Ideal for traditional daily cooking and seasoning',
      'Naturally rich in sesamol and antioxidants',
    ],
  },
  media: [
    {
      id: 'media-1',
      url: 'https://images.unsplash.com/photo-sesame-1',
      altText: 'Organic Sesame Oil 500ml Bottle',
      sortOrder: 0,
      isPrimary: true,
      mediaType: MediaType.IMAGE,
    },
    {
      id: 'media-2',
      url: 'https://images.unsplash.com/photo-sesame-2',
      altText: 'Organic Sesame Oil 1L Bottle',
      sortOrder: 1,
      isPrimary: false,
      mediaType: MediaType.IMAGE,
    },
  ],
  variants: [
    {
      id: 'var-500ml',
      name: '500 ml',
      sku: 'SESAME-500ML',
      price: 35000, // ₹350.00
      compareAtPrice: 45000, // ₹450.00
      currency: 'INR',
      status: ProductVariantStatus.ACTIVE,
      sortOrder: 0,
    },
    {
      id: 'var-1000ml',
      name: '1 L',
      sku: 'SESAME-1L',
      price: 65000, // ₹650.00
      compareAtPrice: 80000, // ₹800.00
      currency: 'INR',
      status: ProductVariantStatus.ACTIVE,
      sortOrder: 1,
    },
  ],
};

function renderPDP(slug = 'organic-sesame-oil') {
  return render(
    <MemoryRouter initialEntries={[`/products/${slug}`]}>
      <Routes>
        <Route path="/products/:slug" element={<ProductDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Phase 20D.8.3: Product Detail Trust & Review Cleanup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(catalogApi, 'getPublicProductBySlug').mockResolvedValue(mockProductDetail);
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  1. Removal of Fabricated Ratings, Reviews and Unverified Claims            */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Removal of Unsupported Social Proof & Claims', () => {
    it('renders truthful empty state when no verified customer reviews exist', async () => {
      renderPDP();

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' }),
      ).toBeInTheDocument();

      const reviewStatusEl = document.getElementById('pdp-reviews-status');
      expect(reviewStatusEl).toBeInTheDocument();
      expect(reviewStatusEl?.textContent).toBe('No customer reviews yet.');
    });

    it('does NOT render fabricated numerical star ratings (e.g. 4.8 or ★)', async () => {
      renderPDP();

      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      expect(screen.queryByText('4.8')).not.toBeInTheDocument();
      expect(screen.queryByText(/4\.[0-9]/)).not.toBeInTheDocument();
      expect(screen.queryByText('★')).not.toBeInTheDocument();
      expect(document.querySelector('.rating-stars')).not.toBeInTheDocument();
    });

    it('does NOT render fabricated review counts (e.g. 1,294 customer reviews)', async () => {
      renderPDP();

      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      expect(screen.queryByText(/1,294 customer reviews/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/\([0-9,]+\s+customer reviews\)/i)).not.toBeInTheDocument();
    });

    it('does NOT render unsupported purity, lab-testing or extraction claims', async () => {
      renderPDP();

      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      // Check absence of ungrounded badges
      expect(screen.queryByText(/Verified Pure/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Zero Solvents/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/40°C Extraction/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Lab-Tested/i)).not.toBeInTheDocument();
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  2. Preservation of Genuine Backend Product Information                     */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Preservation of Genuine Backend Information', () => {
    it('renders authentic product name, description and brand badge', async () => {
      renderPDP();

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' }),
      ).toBeInTheDocument();

      expect(screen.getByText('Vishkaraa Naturals')).toBeInTheDocument();
      expect(
        screen.getByText('Pure traditional oil produced through unheated mechanical pressing.'),
      ).toBeInTheDocument();
    });

    it('renders authentic package size and uses & features from metadata', async () => {
      renderPDP();

      expect(await screen.findByText(/Package Size: 500 ml/i)).toBeInTheDocument();

      expect(screen.getByText('Uses & Features')).toBeInTheDocument();
      expect(
        screen.getByText('Ideal for traditional daily cooking and seasoning'),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Naturally rich in sesamol and antioxidants'),
      ).toBeInTheDocument();
    });

    it('renders authentic stock status and active pricing', async () => {
      renderPDP();

      expect(
        await screen.findByText(/✓ In Stock & Ready to Dispatch/i),
      ).toBeInTheDocument();

      const sellingPriceEl = document.getElementById('pdp-selling-price');
      expect(sellingPriceEl?.textContent).toContain('350');

      const mrpEl = document.getElementById('pdp-mrp');
      expect(mrpEl?.textContent).toContain('450');

      const discountBadge = document.getElementById('pdp-discount-badge');
      expect(discountBadge?.textContent).toContain('22% OFF');
    });

    it('renders product media gallery with navigation thumbnails', async () => {
      renderPDP();

      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      expect(screen.getByRole('tab', { name: /View image 1/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /View image 2/i })).toBeInTheDocument();
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  3. Interactive Functionality & Commerce Regressions                        */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Cart, Quantity and Variant Interactions', () => {
    it('switches variant, updates pricing and discount amount accurately', async () => {
      renderPDP();

      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      // Click on 1 L variant
      const variant1LBtn = screen.getByRole('button', { name: /1 L/i });
      fireEvent.click(variant1LBtn);

      await waitFor(() => {
        const sellingPriceEl = document.getElementById('pdp-selling-price');
        expect(sellingPriceEl?.textContent).toContain('650');

        const mrpEl = document.getElementById('pdp-mrp');
        expect(mrpEl?.textContent).toContain('800');

        const discountBadge = document.getElementById('pdp-discount-badge');
        expect(discountBadge?.textContent).toContain('19% OFF');
      });
    });

    it('increments and decrements quantity stepper within safe bounds', async () => {
      renderPDP();

      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      const qtyVal = document.getElementById('pdp-qty-value');
      expect(qtyVal?.textContent).toBe('1');

      const incBtn = document.getElementById('btn-qty-increase');
      fireEvent.click(incBtn!);
      expect(qtyVal?.textContent).toBe('2');

      const decBtn = document.getElementById('btn-qty-decrease');
      fireEvent.click(decBtn!);
      expect(qtyVal?.textContent).toBe('1');

      // Decrementing below 1 is disabled
      fireEvent.click(decBtn!);
      expect(qtyVal?.textContent).toBe('1');
    });

    it('dispatches addToCart with selected variant and quantity when Add to Cart is clicked', async () => {
      renderPDP();

      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      // Increment quantity to 2
      const incBtn = document.getElementById('btn-qty-increase');
      fireEvent.click(incBtn!);

      // Click Add to Cart
      const addToCartBtn = document.getElementById('btn-add-to-cart');
      fireEvent.click(addToCartBtn!);

      await waitFor(() => {
        expect(mockAddToCart).toHaveBeenCalledWith('prod-sesame-1', 'var-500ml', 2);
      });
    });

    it('switches container photo dynamically in hero slot 0 when package size changes', async () => {
      const multiSizeProduct: PublicProductDetailDto = {
        ...mockProductDetail,
        images: ['https://images.unsplash.com/photo-shared-nutrition.jpg'],
        variants: [
          {
            id: 'var-500ml',
            name: '500 ml',
            packageSize: '500 ml',
            imageUrl: 'https://images.unsplash.com/photo-500ml-bottle.jpg',
            sku: 'SESAME-500ML',
            price: 35000,
            compareAtPrice: 45000,
            currency: 'INR',
            status: ProductVariantStatus.ACTIVE,
            sortOrder: 0,
            isDefault: true,
          },
          {
            id: 'var-1l',
            name: '1 L',
            packageSize: '1 L',
            imageUrl: 'https://images.unsplash.com/photo-1l-bottle.jpg',
            sku: 'SESAME-1L',
            price: 65000,
            compareAtPrice: 80000,
            currency: 'INR',
            status: ProductVariantStatus.ACTIVE,
            sortOrder: 1,
            isDefault: false,
          },
        ],
      };

      vi.spyOn(catalogApi, 'getPublicProductBySlug').mockResolvedValue(multiSizeProduct);

      renderPDP();
      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      // Default (500 ml) hero image is the 500ml container photo
      const heroImg = document.getElementById('pdp-main-image');
      expect(heroImg).toBeInTheDocument();
      expect(heroImg).toHaveAttribute('src', 'https://images.unsplash.com/photo-500ml-bottle.jpg');

      // Click 1 L package option
      const variant1L = screen.getByRole('button', { name: /1 L/i });
      fireEvent.click(variant1L);

      // Hero image switches immediately to 1L container photo
      await waitFor(() => {
        const updatedHeroImg = document.getElementById('pdp-main-image');
        expect(updatedHeroImg).toHaveAttribute('src', 'https://images.unsplash.com/photo-1l-bottle.jpg');
      });
    });

    it('navigates back to catalog via breadcrumb link', async () => {
      renderPDP();

      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      const catalogBreadcrumb = screen.getByRole('link', { name: /Products/i });
      expect(catalogBreadcrumb).toBeInTheDocument();
      expect(catalogBreadcrumb).toHaveAttribute('href', '/products');
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  Phase 20D.8.5B: Product Detail — Buy Now Action Integration               */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Phase 20D.8.5B: Buy Now Action Integration', () => {
    function renderPDPWithCheckoutWatcher(slug = 'organic-sesame-oil') {
      let capturedLocation: ReturnType<typeof useLocation> | null = null;
      function CheckoutWatcher() {
        capturedLocation = useLocation();
        return <div data-testid="checkout-target">Checkout Page</div>;
      }
      const utils = render(
        <MemoryRouter initialEntries={[`/products/${slug}`]}>
          <Routes>
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/checkout" element={<CheckoutWatcher />} />
          </Routes>
        </MemoryRouter>,
      );
      return { ...utils, getLocation: () => capturedLocation };
    }

    it('1. Desktop Buy Now navigates directly to checkout with selected variant and quantity without mutating cart', async () => {
      const { getLocation } = renderPDPWithCheckoutWatcher();
      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      // Select 1 L variant
      const variant1L = screen.getByRole('button', { name: /1 L/i });
      fireEvent.click(variant1L);

      // Increase quantity to 3
      const plusBtn = screen.getByRole('button', { name: /increase quantity/i });
      fireEvent.click(plusBtn);
      fireEvent.click(plusBtn);

      // Click desktop Buy Now button
      const buyNowBtn = screen.getByRole('button', { name: /buy now/i });
      fireEvent.click(buyNowBtn);

      await waitFor(() => {
        expect(screen.getByTestId('checkout-target')).toBeInTheDocument();
      });

      const loc = getLocation();
      expect(loc?.pathname).toBe('/checkout');
      expect(loc?.search).toContain('buyNow=1');
      expect(loc?.search).toContain('productId=prod-sesame-1');
      expect(loc?.search).toContain('variantId=var-1000ml');
      expect(loc?.search).toContain('quantity=3');

      // Crucial: CartContext.addToCart must never be called
      expect(mockAddToCart).not.toHaveBeenCalled();
    });

    it('2. Mobile sticky Buy Now navigates directly to checkout with selected variant and quantity', async () => {
      const { getLocation } = renderPDPWithCheckoutWatcher();
      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      // Simulate scroll past 450px so sticky bar renders
      Object.defineProperty(window, 'scrollY', { value: 500, writable: true, configurable: true });
      window.dispatchEvent(new Event('scroll'));

      await waitFor(() => {
        expect(document.getElementById('mobile-btn-buy-now')).toBeInTheDocument();
      });

      const mobileBuyNowBtn = document.getElementById('mobile-btn-buy-now')!;
      fireEvent.click(mobileBuyNowBtn);

      await waitFor(() => {
        expect(screen.getByTestId('checkout-target')).toBeInTheDocument();
      });

      const loc = getLocation();
      expect(loc?.pathname).toBe('/checkout');
      expect(loc?.search).toContain('buyNow=1');
      expect(loc?.search).toContain('productId=prod-sesame-1');
      expect(loc?.search).toContain('variantId=var-500ml');
      expect(loc?.search).toContain('quantity=1');

      expect(mockAddToCart).not.toHaveBeenCalled();
    });

    it('3. Buy Now never calls addToCart or cart API', async () => {
      renderPDPWithCheckoutWatcher();
      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      const buyNowBtn = screen.getByRole('button', { name: /^buy now$/i });
      fireEvent.click(buyNowBtn);

      expect(mockAddToCart).not.toHaveBeenCalled();
    });

    it('4. Normal Add to Cart still calls existing cart action', async () => {
      renderPDPWithCheckoutWatcher();
      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      const addToCartBtn = screen.getByRole('button', { name: /add to cart/i });
      fireEvent.click(addToCartBtn);

      await waitFor(() => {
        expect(mockAddToCart).toHaveBeenCalledWith('prod-sesame-1', 'var-500ml', 1);
      });
    });

    it('5. Default-variant behavior is correct when no explicit variant has been selected', async () => {
      const { getLocation } = renderPDPWithCheckoutWatcher();
      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      // Click Buy Now immediately without clicking any variant buttons
      const buyNowBtn = screen.getByRole('button', { name: /^buy now$/i });
      fireEvent.click(buyNowBtn);

      await waitFor(() => {
        expect(screen.getByTestId('checkout-target')).toBeInTheDocument();
      });

      const loc = getLocation();
      expect(loc?.search).toContain('variantId=var-500ml');
    });

    it('6. Out-of-stock product disables Buy Now and prevents navigation', async () => {
      vi.spyOn(catalogApi, 'getPublicProductBySlug').mockResolvedValueOnce({
        ...mockProductDetail,
        isOutOfStock: true,
      });

      const { getLocation } = renderPDPWithCheckoutWatcher();
      await screen.findByRole('heading', { level: 1, name: 'Organic Sesame Oil' });

      const buyNowBtn = document.getElementById('btn-buy-now');
      expect(buyNowBtn).toBeInTheDocument();
      expect(buyNowBtn).toBeDisabled();

      fireEvent.click(buyNowBtn!);

      expect(screen.queryByTestId('checkout-target')).not.toBeInTheDocument();
      expect(getLocation()).toBeNull();
      expect(mockAddToCart).not.toHaveBeenCalled();
    });
  });
});


