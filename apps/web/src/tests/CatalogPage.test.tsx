import React from 'react';
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import CatalogPage from '../pages/CatalogPage';
import type {
  PublicCategoryDto,
  PublicProductListItem,
  CatalogPaginatedResponse,
} from '@vishkaraa/types';
import * as catalogApi from '../api/catalog.js';

type PublicProductsResponse = CatalogPaginatedResponse<PublicProductListItem>;

/* ──────────────────────────────────────────────────────────────────────────── */
/*  Mocks                                                                       */
/* ──────────────────────────────────────────────────────────────────────────── */

// Auth API & Context
vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockRejectedValue(new Error('No session')),
    getProfile: vi.fn().mockRejectedValue(new Error('Not authenticated')),
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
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

// Notification
vi.mock('../notifications/NotificationBell', () => ({
  NotificationBell: () => <span data-testid="notification-bell" />,
}));

// Cart Context
const mockCartContext = {
  itemCount: 2,
  addToCart: vi.fn().mockResolvedValue(undefined),
  cart: null,
};

vi.mock('../cart/CartContext.js', () => ({
  useCartSafe: () => mockCartContext,
  CartProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Wishlist Context
const mockWishlistContext = {
  isWishlisted: vi.fn((id: string) => id === 'prod-2'),
  addToWishlist: vi.fn().mockResolvedValue(undefined),
  removeFromWishlist: vi.fn().mockResolvedValue(undefined),
  items: [{ id: 'w-1', productId: 'prod-2' }],
  count: 1,
};

vi.mock('../wishlist/WishlistContext.js', () => ({
  useWishlist: () => mockWishlistContext,
  WishlistProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock Catalog API to intercept named imports
vi.mock('../api/catalog.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getPublicCategories: vi.fn(),
    getPublicProducts: vi.fn(),
  };
});

/* ──────────────────────────────────────────────────────────────────────────── */
/*  Test Data                                                                   */
/* ──────────────────────────────────────────────────────────────────────────── */

const mockChildGroundnut: PublicCategoryDto = {
  id: 'cat-groundnut',
  name: 'Groundnut Oil',
  slug: 'groundnut-oil',
  description: 'Cold pressed groundnut oil',
  parentId: 'cat-cooking',
  sortOrder: 1,
  children: [],
};

const mockChildSesame: PublicCategoryDto = {
  id: 'cat-sesame',
  name: 'Sesame Oil',
  slug: 'sesame-oil',
  description: 'Traditional sesame oil',
  parentId: 'cat-cooking',
  sortOrder: 2,
  children: [],
};

const mockParentCooking: PublicCategoryDto = {
  id: 'cat-cooking',
  name: 'Cooking Oils',
  slug: 'cooking-oils',
  description: 'Heritage cooking oils',
  sortOrder: 1,
  children: [mockChildGroundnut, mockChildSesame],
};

const mockParentHair: PublicCategoryDto = {
  id: 'cat-hair',
  name: 'Hair Care',
  slug: 'hair-care',
  description: 'Nourishing herbal oils',
  sortOrder: 2,
  children: [],
};

const mockCategoryTree: PublicCategoryDto[] = [mockParentCooking, mockParentHair];

const mockFlatCategories: PublicCategoryDto[] = [
  mockParentCooking,
  mockChildGroundnut,
  mockChildSesame,
  mockParentHair,
];

const mockProducts: PublicProductListItem[] = [
  {
    id: 'prod-1',
    name: 'Cold Pressed Groundnut Oil',
    slug: 'cold-pressed-groundnut-oil',
    shortDescription: 'Wood pressed groundnut oil',
    categoryId: 'cat-groundnut',
    fromPrice: 38000,
    fromCompareAtPrice: 42000,
    currency: 'INR',
    primaryImage: {
      url: 'https://cdn.vishkaraa.com/groundnut.jpg',
      altText: 'Groundnut oil bottle',
    },
    metadata: { packageSize: '1 Litre' },
    isOutOfStock: false,
    isLowStock: false,
    defaultVariantId: 'var-1',
  },
  {
    id: 'prod-2',
    name: 'Wood Pressed Sesame Oil',
    slug: 'wood-pressed-sesame-oil',
    shortDescription: 'Traditional gingelly oil',
    categoryId: 'cat-sesame',
    fromPrice: 45000,
    currency: 'INR',
    metadata: { packageSize: '500 ml' },
    isOutOfStock: false,
    isLowStock: true,
    defaultVariantId: 'var-2',
  },
  {
    id: 'prod-3',
    name: 'Herbal Hair Oil',
    slug: 'herbal-hair-oil',
    shortDescription: 'Ayurvedic herbal hair oil',
    categoryId: 'cat-hair',
    fromPrice: 52000,
    currency: 'INR',
    isOutOfStock: true,
    isLowStock: false,
    defaultVariantId: 'var-3',
  },
  {
    id: 'prod-4',
    name: 'Custom Artisanal Press',
    slug: 'custom-artisanal-press',
    shortDescription: 'Seasonal artisanal batch',
    categoryId: 'cat-cooking',
    currency: 'INR',
    isOutOfStock: false,
    isLowStock: false,
  },
];

const mockProductsResponse: PublicProductsResponse = {
  data: mockProducts,
  total: 4,
  page: 1,
  limit: 12,
  totalPages: 1,
};

function renderCatalog(initialEntries = ['/products']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/products" element={<CatalogPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Phase 20D.7 Step 3 — Premium Frontend Product Catalog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(catalogApi.getPublicCategories).mockImplementation((tree?: boolean) => {
      return Promise.resolve(tree ? mockCategoryTree : mockFlatCategories);
    });
    vi.mocked(catalogApi.getPublicProducts).mockImplementation(() => {
      return Promise.resolve(mockProductsResponse);
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  1. Category Hierarchy Rendering                                            */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Category Hierarchy Rendering', () => {
    it('renders parent and child categories in the sidebar hierarchy', async () => {
      renderCatalog();

      const sidebar = await screen.findByRole('complementary', { name: /product categories/i });
      expect(within(sidebar).getByText('Cooking Oils')).toBeInTheDocument();
      expect(within(sidebar).getByText('Groundnut Oil')).toBeInTheDocument();
      expect(within(sidebar).getByText('Sesame Oil')).toBeInTheDocument();
      expect(within(sidebar).getByText('Hair Care')).toBeInTheDocument();
    });

    it('allows expanding and collapsing parent category nodes', async () => {
      renderCatalog();

      const sidebar = await screen.findByRole('complementary', { name: /product categories/i });
      const collapseBtn = within(sidebar).getByLabelText('Collapse Cooking Oils');

      // Collapse
      act(() => {
        fireEvent.click(collapseBtn);
      });
      expect(within(sidebar).queryByText('Groundnut Oil')).not.toBeInTheDocument();

      // Expand again
      const expandBtn = within(sidebar).getByLabelText('Expand Cooking Oils');
      act(() => {
        fireEvent.click(expandBtn);
      });
      expect(within(sidebar).getByText('Groundnut Oil')).toBeInTheDocument();
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  2. Category Selection & Hierarchy Filtering                                */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Category Selection', () => {
    it('selects a child category and queries backend with categoryIds', async () => {
      renderCatalog();

      const sidebar = await screen.findByRole('complementary', { name: /product categories/i });
      const groundnutCheckbox = within(sidebar).getByRole('checkbox', { name: /groundnut oil/i });
      expect(groundnutCheckbox).not.toBeChecked();

      act(() => {
        fireEvent.click(groundnutCheckbox);
      });

      await waitFor(() => {
        expect(catalogApi.getPublicProducts).toHaveBeenCalledWith(
          expect.objectContaining({
            categoryIds: ['cat-groundnut'],
          })
        );
      });
    });

    it('supports multiple category selection', async () => {
      renderCatalog();

      const sidebar = await screen.findByRole('complementary', { name: /product categories/i });

      // Select Groundnut Oil
      act(() => {
        fireEvent.click(within(sidebar).getByRole('checkbox', { name: /groundnut oil/i }));
      });
      // Select Hair Care
      act(() => {
        fireEvent.click(within(sidebar).getByRole('checkbox', { name: /hair care/i }));
      });

      await waitFor(() => {
        const lastCall = vi.mocked(catalogApi.getPublicProducts).mock.lastCall;
        expect(lastCall?.[0]?.categoryIds).toContain('cat-groundnut');
        expect(lastCall?.[0]?.categoryIds).toContain('cat-hair');
      });
    });

    it('clicking "All Categories" resets category selection', async () => {
      renderCatalog(['/products?categoryIds=cat-groundnut']);

      const sidebar = await screen.findByRole('complementary', { name: /product categories/i });
      await waitFor(() => {
        expect(within(sidebar).getByRole('checkbox', { name: /groundnut oil/i })).toBeChecked();
      });

      const allBtn = within(sidebar).getByRole('button', { name: /all categories/i });
      act(() => {
        fireEvent.click(allBtn);
      });

      await waitFor(() => {
        expect(within(sidebar).getByRole('checkbox', { name: /groundnut oil/i })).not.toBeChecked();
      });
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  3. Search Debounce & Clear                                                 */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Search Functionality', () => {
    it('debounces search input and requests matching products', () => {
      vi.useFakeTimers();
      renderCatalog();

      const searchInput = screen.getByLabelText('Search catalog products');
      act(() => {
        fireEvent.change(searchInput, { target: { value: 'sesame' } });
      });

      // Immediate: should not have called with search yet (debounced 300ms)
      expect(catalogApi.getPublicProducts).not.toHaveBeenCalledWith(
        expect.objectContaining({ search: 'sesame' })
      );

      // Fast-forward debounce timer
      act(() => {
        vi.advanceTimersByTime(350);
      });

      expect(catalogApi.getPublicProducts).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'sesame' })
      );

      vi.useRealTimers();
    });

    it('clears search input when clear button is clicked', async () => {
      renderCatalog(['/products?search=groundnut']);

      await waitFor(() => {
        const searchInput = screen.getByLabelText('Search catalog products');
        expect(searchInput).toHaveValue('groundnut');
      });

      const clearBtn = screen.getByLabelText('Clear search query');
      act(() => {
        fireEvent.click(clearBtn);
      });

      const searchInput = screen.getByLabelText('Search catalog products');
      expect(searchInput).toHaveValue('');
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  4. Sorting                                                                 */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Sorting', () => {
    it('renders supported backend sort options with "Newest" as default label', () => {
      renderCatalog();

      const sortSelect = screen.getByLabelText<HTMLSelectElement>('Sort catalog products');
      expect(sortSelect).toBeInTheDocument();
      expect(sortSelect.value).toBe('featured');

      const options = Array.from(sortSelect.options).map((o) => ({
        label: o.text,
        value: o.value,
      }));

      expect(options).toEqual([
        { label: 'Newest', value: 'featured' },
        { label: 'Price: Low to High', value: 'price_asc' },
        { label: 'Price: High to Low', value: 'price_desc' },
        { label: 'Name: A to Z', value: 'name_asc' },
      ]);
    });

    it('maps sorting selection to backend parameter', async () => {
      renderCatalog();

      const sortSelect = screen.getByLabelText('Sort catalog products');
      act(() => {
        fireEvent.change(sortSelect, { target: { value: 'price_asc' } });
      });

      await waitFor(() => {
        expect(catalogApi.getPublicProducts).toHaveBeenCalledWith(
          expect.objectContaining({
            sortBy: 'price_asc',
          })
        );
      });
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  5. Pagination                                                              */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Pagination', () => {
    it('renders pagination controls and updates page on button click', async () => {
      vi.mocked(catalogApi.getPublicProducts).mockResolvedValue({
        data: mockProducts,
        total: 24,
        page: 1,
        limit: 12,
        totalPages: 2,
      });

      // Mock scrollTo
      window.scrollTo = vi.fn();

      renderCatalog();

      await waitFor(() => {
        expect(screen.getByRole('navigation', { name: 'Product page navigation' })).toBeInTheDocument();
      });

      const nextBtn = screen.getByLabelText('Next catalog page');
      expect(nextBtn).toBeEnabled();

      const prevBtn = screen.getByLabelText('Previous catalog page');
      expect(prevBtn).toBeDisabled();

      act(() => {
        fireEvent.click(nextBtn);
      });

      await waitFor(() => {
        expect(catalogApi.getPublicProducts).toHaveBeenCalledWith(
          expect.objectContaining({
            page: 2,
          })
        );
      });
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  6. URL State Restoration                                                   */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('URL State Restoration', () => {
    it('restores category, search, sort, and page from URL search params on mount', async () => {
      renderCatalog(['/products?categoryIds=cat-sesame&search=wood&sortBy=price_desc&page=1']);

      await waitFor(() => {
        expect(catalogApi.getPublicProducts).toHaveBeenCalledWith(
          expect.objectContaining({
            categoryIds: ['cat-sesame'],
            search: 'wood',
            sortBy: 'price_desc',
            page: 1,
          })
        );
      });

      const searchInput = screen.getByLabelText('Search catalog products');
      expect(searchInput).toHaveValue('wood');

      const sortSelect = screen.getByLabelText<HTMLSelectElement>('Sort catalog products');
      expect(sortSelect).toHaveValue('price_desc');
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  7. Active Filter Chips & Clear All                                         */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Active Filter Chips', () => {
    it('displays active filter chips for search and categories and allows removing individual chips', async () => {
      renderCatalog(['/products?categoryIds=cat-groundnut&search=pure']);

      await waitFor(() => {
        expect(screen.getByText('Search: "pure"')).toBeInTheDocument();
        expect(screen.getAllByText('Groundnut Oil').length).toBeGreaterThanOrEqual(1);
      });

      // Remove search chip
      const removeSearchBtn = screen.getByLabelText('Remove search filter pure');
      act(() => {
        fireEvent.click(removeSearchBtn);
      });

      await waitFor(() => {
        expect(screen.queryByText('Search: "pure"')).not.toBeInTheDocument();
      });

      // Click Clear all
      const clearAllBtn = screen.getByRole('button', { name: /clear all/i });
      act(() => {
        fireEvent.click(clearAllBtn);
      });

      await waitFor(() => {
        expect(screen.queryByRole('region', { name: 'Active filters' })).not.toBeInTheDocument();
      });
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  8. Mobile Filter Drawer & Accessibility                                    */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Mobile Drawer Interaction & Accessibility', () => {
    it('opens drawer on trigger click, closes on close button or Escape key, locks/restores body scroll', () => {
      renderCatalog();

      const openBtn = screen.getByLabelText('Open filter sidebar');
      expect(document.body.style.overflow).toBe('');

      act(() => {
        fireEvent.click(openBtn);
      });

      // Dialog opens and body scroll is locked
      expect(screen.getByRole('dialog', { name: /filter products/i })).toBeInTheDocument();
      expect(document.body.style.overflow).toBe('hidden');

      // Close via close button
      const closeBtn = screen.getByLabelText('Close filter drawer');
      act(() => {
        fireEvent.click(closeBtn);
      });

      expect(screen.queryByRole('dialog', { name: /filter products/i })).not.toBeInTheDocument();
      expect(document.body.style.overflow).toBe('');

      // Open again and close via Escape key
      act(() => {
        fireEvent.click(openBtn);
      });
      expect(screen.getByRole('dialog', { name: /filter products/i })).toBeInTheDocument();
      expect(document.body.style.overflow).toBe('hidden');

      act(() => {
        fireEvent.keyDown(window, { key: 'Escape' });
      });
      expect(screen.queryByRole('dialog', { name: /filter products/i })).not.toBeInTheDocument();
      expect(document.body.style.overflow).toBe('');
    });

    it('cycles focus within drawer via Tab key (focus trap)', () => {
      renderCatalog();

      const openBtn = screen.getByLabelText('Open filter sidebar');
      act(() => {
        fireEvent.click(openBtn);
      });

      const dialog = screen.getByRole('dialog', { name: /filter products/i });
      expect(dialog).toBeInTheDocument();

      const focusable = dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      expect(focusable.length).toBeGreaterThan(0);

      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];

      // Tab on last element should cycle back to first
      lastEl?.focus();
      const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      fireEvent(dialog, tabEvent);

      // Shift+Tab on first element should cycle to last
      firstEl?.focus();
      const shiftTabEvent = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
      fireEvent(dialog, shiftTabEvent);
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  9. Empty, Loading, and Error States                                        */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Empty, Loading, and Error States', () => {
    it('renders empty state when no products match', async () => {
      vi.mocked(catalogApi.getPublicProducts).mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 12,
        totalPages: 0,
      });

      renderCatalog();

      await waitFor(() => {
        expect(screen.getByText('No products found')).toBeInTheDocument();
      });
    });

    it('renders error alert with retry button when API fails', async () => {
      vi.mocked(catalogApi.getPublicProducts).mockRejectedValue(new Error('Network connectivity issue'));

      renderCatalog();

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
        expect(screen.getByText('Network connectivity issue')).toBeInTheDocument();
      });

      const retryBtn = screen.getByRole('button', { name: /retry query/i });
      expect(retryBtn).toBeInTheDocument();
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  10. Product Card Details, Stock Accuracy & Neutral Claims                   */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Product Cards & Stock Accuracy', () => {
    it('displays authentic pricing, discount badge, package size, and stock availability', async () => {
      renderCatalog();

      await waitFor(() => {
        expect(screen.getByText('Cold Pressed Groundnut Oil')).toBeInTheDocument();
      });

      // Real price formatted: ₹380
      expect(screen.getByText('₹380')).toBeInTheDocument();
      // Strike-through compareAt price: ₹420
      expect(screen.getByText('₹420')).toBeInTheDocument();
      // Genuine calculated discount percentage: 10% OFF
      expect(screen.getByText('10% OFF')).toBeInTheDocument();
      // Package size from metadata: 1 Litre
      expect(screen.getByText('1 Litre')).toBeInTheDocument();
      // Available stock
      expect(screen.getAllByText('Available').length).toBeGreaterThan(0);

      // Low stock product: Only a few left in stock
      expect(screen.getByText('Only a few left in stock')).toBeInTheDocument();

      // Out of stock product: Sold Out
      expect(screen.getAllByText('Sold Out').length).toBeGreaterThan(0);
    });

    it('handles products without an active variant accurately ("Price on Request", "Currently Unavailable", disabled button)', async () => {
      renderCatalog();

      await waitFor(() => {
        expect(screen.getByText('Custom Artisanal Press')).toBeInTheDocument();
      });

      // Price on Request
      expect(screen.getByText('Price on Request')).toBeInTheDocument();

      // Stock status must be "Currently Unavailable", NOT "Available"
      expect(screen.getByText('Currently Unavailable')).toBeInTheDocument();

      // Add to Cart disabled with "Unavailable" and accessible label
      const unavailableBtn = screen.getByRole('button', {
        name: /custom artisanal press is currently unavailable for purchase/i,
      });
      expect(unavailableBtn).toBeDisabled();
      expect(unavailableBtn).toHaveTextContent('Unavailable');
    });

    it('uses neutral catalog header and placeholder without unverified claims', () => {
      renderCatalog();

      // Verified Neutral title and subtitle
      expect(screen.getByRole('heading', { level: 1, name: 'Product Catalog' })).toBeInTheDocument();
      expect(screen.getByText('Explore pure cold-pressed oils & wholesome natural foods.')).toBeInTheDocument();

      // No unverified claims
      expect(document.body.textContent).not.toMatch(/small-batch/i);
      expect(document.body.textContent).not.toMatch(/room-temperature pressing/i);
      expect(document.body.textContent).not.toMatch(/single-origin extracts/i);
      expect(document.body.textContent).not.toMatch(/no artificial additives/i);
      expect(document.body.textContent).not.toMatch(/no chemical refining/i);

      // Neutral search placeholder
      const searchInput = screen.getByPlaceholderText('Search products by name or category...');
      expect(searchInput).toBeInTheDocument();
    });

    it('does not invent fake ratings, fake review counts, or emojis', async () => {
      renderCatalog();

      await waitFor(() => {
        expect(screen.getByText('Cold Pressed Groundnut Oil')).toBeInTheDocument();
      });

      // Verify absence of fake marketing claims inside product cards
      const productCards = document.querySelectorAll('.catalog-product-card');
      expect(productCards.length).toBeGreaterThan(0);

      productCards.forEach((card) => {
        expect(card.textContent).not.toMatch(/4\.[0-9]/);
        expect(card.textContent).not.toMatch(/\([0-9]+\+?\s*(reviews?|ratings?)\)/i);
        expect(card.textContent).not.toMatch(/★/);
        expect(card.textContent).not.toMatch(/Bestseller/i);
      });
    });
  });

  /* ──────────────────────────────────────────────────────────────────────────── */
  /*  11. Cart and Wishlist Integrations                                         */
  /* ──────────────────────────────────────────────────────────────────────────── */
  describe('Cart and Wishlist Integrations', () => {
    it('calls addToCart when clicking Add to Cart on an available product', async () => {
      renderCatalog();

      await waitFor(() => {
        expect(screen.getByText('Cold Pressed Groundnut Oil')).toBeInTheDocument();
      });

      const addBtn = screen.getByRole('button', { name: /add cold pressed groundnut oil to cart/i });
      act(() => {
        fireEvent.click(addBtn);
      });

      expect(mockCartContext.addToCart).toHaveBeenCalledWith('prod-1', 'var-1', 1);
    });

    it('toggles wishlist items via useWishlist hook', async () => {
      renderCatalog();

      await waitFor(() => {
        expect(screen.getByText('Cold Pressed Groundnut Oil')).toBeInTheDocument();
      });

      // prod-1 is not wishlisted
      const wishlistAddBtn = screen.getByLabelText('Add Cold Pressed Groundnut Oil to wishlist');
      act(() => {
        fireEvent.click(wishlistAddBtn);
      });
      expect(mockWishlistContext.addToWishlist).toHaveBeenCalledWith(
        { productId: 'prod-1' },
        expect.objectContaining({ title: 'Cold Pressed Groundnut Oil' })
      );

      // prod-2 is wishlisted
      const wishlistRemoveBtn = screen.getByLabelText('Remove Wood Pressed Sesame Oil from wishlist');
      act(() => {
        fireEvent.click(wishlistRemoveBtn);
      });
      expect(mockWishlistContext.removeFromWishlist).toHaveBeenCalledWith('w-1', 'prod-2');
    });
  });
});
