import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { WishlistPage } from '../pages/WishlistPage.js';

const mockUseWishlist = vi.fn();
const mockUseCart = vi.fn();

/* eslint-disable @typescript-eslint/no-unsafe-return */
vi.mock('../wishlist/WishlistContext.js', () => ({
  useWishlist: () => mockUseWishlist(),
}));

vi.mock('../cart/CartContext.js', () => ({
  useCart: () => mockUseCart(),
}));

const mockWishlistItem1 = {
  id: 'w-item-1',
  productId: 'prod-1',
  variantId: 'var-1',
  createdAt: '2026-09-01T00:00:00.000Z',
  product: {
    id: 'prod-1',
    title: 'Cold Pressed Sesame Oil',
    slug: 'cold-pressed-sesame-oil',
    price: 35000,
    compareAtPrice: 40000,
    primaryImage: 'https://images.vishkaraa.com/sesame.jpg',
    variants: [
      {
        id: 'var-1',
        name: '1 Litre',
        sellingPrice: 35000,
        mrp: 40000,
        packageQuantity: 1,
        packageUnit: 'L',
      },
    ],
  },
};

const mockWishlistItem2 = {
  id: 'w-item-2',
  productId: 'prod-2',
  variantId: null,
  createdAt: '2026-09-01T00:00:00.000Z',
  product: {
    id: 'prod-2',
    title: 'Wood Pressed Coconut Oil',
    slug: 'wood-pressed-coconut-oil',
    price: 28000,
    variants: [],
  },
};

function renderWishlistPage() {
  return render(
    <MemoryRouter>
      <WishlistPage />
    </MemoryRouter>,
  );
}

describe('WishlistPage Component & Interactions (Phase 20F.5)', () => {
  const mockRemoveFromWishlist = vi.fn();
  const mockAddToCart = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseCart.mockReturnValue({
      addToCart: mockAddToCart,
    });
  });

  it('renders loading state when wishlist is fetching', () => {
    mockUseWishlist.mockReturnValue({
      items: [],
      loading: true,
      error: null,
      removeFromWishlist: mockRemoveFromWishlist,
    });

    renderWishlistPage();

    expect(screen.getByText('Loading your saved items...')).toBeInTheDocument();
  });

  it('renders error banner when loading wishlist fails', () => {
    mockUseWishlist.mockReturnValue({
      items: [],
      loading: false,
      error: 'Failed to retrieve wishlist. Please sign in again.',
      removeFromWishlist: mockRemoveFromWishlist,
    });

    renderWishlistPage();

    expect(
      screen.getByText('Failed to retrieve wishlist. Please sign in again.'),
    ).toBeInTheDocument();
  });

  it('renders welcoming empty state with Explore Catalog link when wishlist has no items', () => {
    mockUseWishlist.mockReturnValue({
      items: [],
      loading: false,
      error: null,
      removeFromWishlist: mockRemoveFromWishlist,
    });

    renderWishlistPage();

    expect(screen.getByText('Your Wishlist is Empty')).toBeInTheDocument();
    const exploreBtn = screen.getByRole('link', { name: /explore catalog/i });
    expect(exploreBtn).toBeInTheDocument();
    expect(exploreBtn).toHaveAttribute('href', '/products');
  });

  it('renders populated wishlist items with product details and prices', () => {
    mockUseWishlist.mockReturnValue({
      items: [mockWishlistItem1],
      loading: false,
      error: null,
      removeFromWishlist: mockRemoveFromWishlist,
    });

    renderWishlistPage();

    expect(screen.getByText('Cold Pressed Sesame Oil')).toBeInTheDocument();
    expect(screen.getByText(/Size: 1 Litre/)).toBeInTheDocument();
    expect(screen.getByText('₹350')).toBeInTheDocument();
    expect(screen.getByText('₹400')).toBeInTheDocument();
    expect(screen.getByText('13% OFF')).toBeInTheDocument();
  });

  it('moves wishlist item to cart and removes from wishlist on success', async () => {
    mockUseWishlist.mockReturnValue({
      items: [mockWishlistItem1],
      loading: false,
      error: null,
      removeFromWishlist: mockRemoveFromWishlist,
    });
    mockAddToCart.mockResolvedValueOnce(undefined);
    mockRemoveFromWishlist.mockResolvedValueOnce(undefined);

    renderWishlistPage();

    const moveToCartBtn = screen.getByRole('button', { name: /move to cart/i });
    fireEvent.click(moveToCartBtn);

    await waitFor(() => {
      expect(mockAddToCart).toHaveBeenCalledWith('prod-1', 'var-1', 1);
      expect(mockRemoveFromWishlist).toHaveBeenCalledWith('w-item-1', 'prod-1');
      expect(
        screen.getByText('✓ Added "Cold Pressed Sesame Oil" to your cart!'),
      ).toBeInTheDocument();
    });
  });

  it('handles item without selected variant by showing helpful guidance', async () => {
    mockUseWishlist.mockReturnValue({
      items: [mockWishlistItem2],
      loading: false,
      error: null,
      removeFromWishlist: mockRemoveFromWishlist,
    });

    renderWishlistPage();

    const moveToCartBtn = screen.getByRole('button', { name: /move to cart/i });
    fireEvent.click(moveToCartBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Please select a package size by viewing product details\./i),
      ).toBeInTheDocument();
      expect(mockAddToCart).not.toHaveBeenCalled();
    });
  });

  it('displays understandable error message when addToCart API fails', async () => {
    mockUseWishlist.mockReturnValue({
      items: [mockWishlistItem1],
      loading: false,
      error: null,
      removeFromWishlist: mockRemoveFromWishlist,
    });
    mockAddToCart.mockRejectedValueOnce(new Error('Item is currently out of stock'));

    renderWishlistPage();

    const moveToCartBtn = screen.getByRole('button', { name: /move to cart/i });
    fireEvent.click(moveToCartBtn);

    await waitFor(() => {
      expect(screen.getByText(/Item is currently out of stock/i)).toBeInTheDocument();
      expect(mockRemoveFromWishlist).not.toHaveBeenCalled();
    });
  });

  it('calls removeFromWishlist when remove button is clicked', () => {
    mockUseWishlist.mockReturnValue({
      items: [mockWishlistItem1],
      loading: false,
      error: null,
      removeFromWishlist: mockRemoveFromWishlist,
    });
    mockRemoveFromWishlist.mockResolvedValueOnce(undefined);

    renderWishlistPage();

    const removeBtn = screen.getByRole('button', { name: /remove .* from wishlist/i });
    fireEvent.click(removeBtn);

    expect(mockRemoveFromWishlist).toHaveBeenCalledWith('w-item-1', 'prod-1');
  });
});
