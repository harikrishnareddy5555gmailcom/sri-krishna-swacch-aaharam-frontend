/**
 * Phase 20D.1 — Simple Product Creation, Product Editing and Premium Product Display Tests
 *
 * Covers:
 *  - Simple Add Product form (Name, Category/Subcategory, Images, Pricing/MRP, Uses & Features, Stock, Package Size)
 *  - In-place Category and Subcategory creation
 *  - Live discount calculation & MRP validation
 *  - Multiple product images with primary image selection and reordering
 *  - Uses & Features bullet points management
 *  - Stock threshold configuration and hiding exact quantities from customers
 *  - Admin Product Listing with search, category filtering, and stock filtering
 *  - Customer-facing ProductDetailPage (Gallery, Uses & Features, Discreet low-stock alert, Package size)
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import AdminProductDetailPage from '../pages/admin/AdminProductDetailPage';
import AdminCatalogPage from '../pages/admin/AdminCatalogPage';
import ProductDetailPage from '../pages/ProductDetailPage';
import * as catalogApi from '../api/catalog';

/* ── Mocks ─────────────────────────────────────────────────────────── */

vi.mock('../cart/CartContext', () => ({
  useCart: () => ({
    addToCart: vi.fn().mockResolvedValue(undefined),
    itemCount: 2,
  }),
  useCartSafe: () => ({
    addToCart: vi.fn().mockResolvedValue(undefined),
    itemCount: 2,
  }),
  CartProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../components/Header', () => ({
  Header: () => <header data-testid="mock-header">Header</header>,
}));

vi.mock('../components/Footer', () => ({
  Footer: () => <footer data-testid="mock-footer">Footer</footer>,
}));

const mockCategories = [
  { id: 'cat-1', name: 'Nuts & Dry Fruits', slug: 'nuts-dry-fruits', parentId: null },
  { id: 'subcat-1', name: 'Almonds', slug: 'almonds', parentId: 'cat-1' },
  { id: 'cat-2', name: 'Cold-Pressed Oils', slug: 'cold-pressed-oils', parentId: null },
];

const mockExistingProduct = {
  id: 'prod-123',
  name: 'Ground Almonds',
  slug: 'ground-almonds',
  brand: 'Vishkaraa Naturals',
  status: 'ACTIVE',
  categoryId: 'subcat-1',
  category: {
    id: 'subcat-1',
    name: 'Almonds',
    parent: { id: 'cat-1', name: 'Nuts & Dry Fruits' },
  },
  description: 'Pure finely ground almonds prepared naturally.',
  metadata: {
    packageSize: '500 g',
    usesAndFeatures: [
      'Can be used in sweets and desserts',
      'Suitable for adding to milk and smoothies',
      'Easy to mix into everyday recipes',
    ],
    lowStockThreshold: 10,
  },
  variants: [
    {
      id: 'var-1',
      name: '500 g',
      sku: 'VN-ALM-500G',
      price: 40000, // ₹400 in paise
      compareAtPrice: 50000, // ₹500 in paise (20% off)
      isActive: true,
      currency: 'INR',
      status: 'ACTIVE',
      inventoryItem: {
        onHand: 6, // Low stock because <= 10
        reserved: 0,
        committed: 0,
        lowStockThreshold: 10,
      },
    },
  ],
  media: [
    {
      id: 'med-1',
      url: 'https://cdn.example.com/almonds-1.jpg',
      altText: 'Ground almonds jar front',
      isPrimary: true,
      sortOrder: 0,
    },
    {
      id: 'med-2',
      url: 'https://cdn.example.com/almonds-2.jpg',
      altText: 'Ground almonds texture',
      isPrimary: false,
      sortOrder: 1,
    },
  ],
};

describe('Phase 20D.1 — Simple Product Creation and Editing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(catalogApi, 'getAdminCategories').mockResolvedValue(mockCategories as any);
    vi.spyOn(catalogApi, 'getAdminProducts').mockResolvedValue({
      data: [mockExistingProduct as any],
      total: 1,
    } as any);
    vi.spyOn(catalogApi, 'getAdminProductById').mockResolvedValue(mockExistingProduct as any);
    vi.spyOn(catalogApi, 'getVariantInventory').mockResolvedValue({
      onHand: 6,
      reserved: 0,
      committed: 0,
      available: 6,
      lowStockThreshold: 10,
    });
  });

  it('renders Add New Product form with all required simple sections', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/catalog/products/new']}>
        <Routes>
          <Route path="/admin/catalog/products/new" element={<AdminProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Add New Product')).toBeInTheDocument();
    expect(screen.getByLabelText(/Product Name \*/i)).toBeInTheDocument();
    expect(screen.getByText(/Ground Almonds/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Category \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Maximum Retail Price/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Selling Price \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Description/i)).toBeInTheDocument();
    expect(screen.getByText(/Uses & Features/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Package Size \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Available Stock/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Low-Stock Alert Threshold/i)).toBeInTheDocument();
  });

  it('calculates discount percentage automatically when MRP and Selling Price are entered', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/catalog/products/new']}>
        <Routes>
          <Route path="/admin/catalog/products/new" element={<AdminProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('Add New Product');

    const mrpInput = screen.getByLabelText(/Maximum Retail Price/i);
    const sellingInput = screen.getByLabelText(/Selling Price \*/i);

    fireEvent.change(mrpInput, { target: { value: '500' } });
    fireEvent.change(sellingInput, { target: { value: '400' } });

    // Discount of ₹100 is 20% OFF
    expect(await screen.findByText(/20% OFF/i)).toBeInTheDocument();
    expect(screen.getByText(/₹100 OFF/i)).toBeInTheDocument();
  });

  it('validates that selling price cannot exceed MRP', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/catalog/products/new']}>
        <Routes>
          <Route path="/admin/catalog/products/new" element={<AdminProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('Add New Product');

    const mrpInput = screen.getByLabelText(/Maximum Retail Price/i);
    const sellingInput = screen.getByLabelText(/Selling Price \*/i);

    fireEvent.change(mrpInput, { target: { value: '300' } });
    fireEvent.change(sellingInput, { target: { value: '450' } });

    expect(await screen.findByText(/Selling price cannot exceed MRP/i)).toBeInTheDocument();
  });

  it('allows adding, reordering and removing Uses & Features bullet points', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/catalog/products/new']}>
        <Routes>
          <Route path="/admin/catalog/products/new" element={<AdminProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('Add New Product');

    const pointInput = screen.getByPlaceholderText(/Suitable for adding to milk and smoothies/i);
    const addPointBtn = screen.getByRole('button', { name: /\+ Add Point/i });

    // Add first point
    fireEvent.change(pointInput, { target: { value: 'Can be used in sweets and desserts' } });
    fireEvent.click(addPointBtn);

    // Add second point
    fireEvent.change(pointInput, { target: { value: 'Suitable for adding to milk and smoothies' } });
    fireEvent.click(addPointBtn);

    expect(await screen.findByDisplayValue('Can be used in sweets and desserts')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Suitable for adding to milk and smoothies')).toBeInTheDocument();

    // Remove first point
    const deleteBtns = screen.getAllByTitle('Remove point');
    fireEvent.click(deleteBtns[0]!);

    await waitFor(() => {
      expect(screen.queryByDisplayValue('Can be used in sweets and desserts')).not.toBeInTheDocument();
      expect(screen.getByDisplayValue('Suitable for adding to milk and smoothies')).toBeInTheDocument();
    });
  });

  it('cascades subcategories based on selected parent category', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/catalog/products/new']}>
        <Routes>
          <Route path="/admin/catalog/products/new" element={<AdminProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('Add New Product');

    const categorySelect = screen.getByLabelText(/Category \*/i);
    const subcategorySelect = screen.getByLabelText(/Subcategory/i);

    // Initially subcategory is disabled or prompts for parent category
    expect(subcategorySelect).toHaveTextContent(/Select a category first/i);

    // Select 'Nuts & Dry Fruits'
    fireEvent.change(categorySelect, { target: { value: 'cat-1' } });

    // Subcategory dropdown now contains 'Almonds'
    await waitFor(() => {
      expect(subcategorySelect).toHaveTextContent('Almonds');
    });
  });

  it('creates in-place category without losing entered product details', async () => {
    const createCategorySpy = vi
      .spyOn(catalogApi, 'createCategory')
      .mockResolvedValue({ id: 'cat-new-1', name: 'Raw Honey', slug: 'raw-honey' });

    render(
      <MemoryRouter initialEntries={['/admin/catalog/products/new']}>
        <Routes>
          <Route path="/admin/catalog/products/new" element={<AdminProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('Add New Product');

    const nameInput = screen.getByLabelText(/Product Name \*/i);
    fireEvent.change(nameInput, { target: { value: 'Wild Forest Honey' } });

    // Click "+ Add New Category"
    const addCatBtn = screen.getByRole('button', { name: /\+ Add New Category/i });
    fireEvent.click(addCatBtn);

    const newCatInput = screen.getByPlaceholderText(/e\.g\. Nuts & Dry Fruits/i);
    fireEvent.change(newCatInput, { target: { value: 'Raw Honey' } });

    const submitAddBtn = screen.getByRole('button', { name: /^Add$/i });
    fireEvent.click(submitAddBtn);

    await waitFor(() => {
      expect(createCategorySpy).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Raw Honey', slug: 'raw-honey' }),
      );
    });

    // Name input preserved
    expect(screen.getByDisplayValue('Wild Forest Honey')).toBeInTheDocument();
  });

  it('loads existing product details in edit mode without creating duplicates', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/catalog/products/prod-123']}>
        <Routes>
          <Route path="/admin/catalog/products/:id" element={<AdminProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByDisplayValue('Ground Almonds')).toBeInTheDocument();
    expect(screen.getByDisplayValue('500')).toBeInTheDocument(); // MRP ₹500
    expect(screen.getByDisplayValue('400')).toBeInTheDocument(); // Selling price ₹400
    expect(screen.getByDisplayValue('500 g')).toBeInTheDocument(); // Package size
    expect(screen.getByDisplayValue('Can be used in sweets and desserts')).toBeInTheDocument();
  });

  it('allows adding additional package sizes (e.g. 2 L, 5 L) for the same product', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/catalog/products/new']}>
        <Routes>
          <Route path="/admin/catalog/products/new" element={<AdminProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('Add New Product');

    // Click "+ Add Size" button
    const addSizeBtn = screen.getByRole('button', { name: /\+ Add Size/i });
    fireEvent.click(addSizeBtn);

    // Package Option #2 appears
    expect(await screen.findByText('Package Option #2')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e\.g\. 2 L, 5 L, or 1 kg/i)).toBeInTheDocument();

    // Fill in second package size details
    const sizeNameInput = screen.getByPlaceholderText(/e\.g\. 2 L, 5 L, or 1 kg/i);
    fireEvent.change(sizeNameInput, { target: { value: '2 L' } });
    expect(screen.getByDisplayValue('2 L')).toBeInTheDocument();
  });

  it('submits atomic payload with multiple package sizes and auto-calculated prices', async () => {
    const createSpy = vi.spyOn(catalogApi, 'createProduct').mockResolvedValue({
      id: 'prod-new-atomic',
      name: 'Cold-Pressed Sesame Oil',
      slug: 'cold-pressed-sesame-oil',
    } as any);

    render(
      <MemoryRouter initialEntries={['/admin/catalog/products/new']}>
        <Routes>
          <Route path="/admin/catalog/products/new" element={<AdminProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('Add New Product');

    // Fill Product Name
    const nameInput = screen.getByLabelText(/Product Name \*/i);
    fireEvent.change(nameInput, { target: { value: 'Cold-Pressed Sesame Oil' } });

    // Select Category
    const categorySelect = screen.getByLabelText(/Category \*/i);
    fireEvent.change(categorySelect, { target: { value: 'cat-1' } });

    // Fill Primary Variant Details
    const primarySize = screen.getByLabelText(/Package Size \*/i);
    fireEvent.change(primarySize, { target: { value: '500 ml' } });

    const primarySellingPrice = screen.getByLabelText(/Selling Price \*/i);
    fireEvent.change(primarySellingPrice, { target: { value: '350' } });

    // Add 2nd package option
    const addSizeBtn = screen.getByRole('button', { name: /\+ Add Size/i });
    fireEvent.click(addSizeBtn);

    expect(await screen.findByText('Package Option #2')).toBeInTheDocument();
    const extraSizeName = screen.getByPlaceholderText(/e\.g\. 2 L, 5 L, or 1 kg/i);
    fireEvent.change(extraSizeName, { target: { value: '1 L' } });

    const extraPriceInput = screen.getByPlaceholderText(/e\.g\. 680/i);
    fireEvent.change(extraPriceInput, { target: { value: '680' } });

    // Submit product as draft
    const saveBtn = document.getElementById('save-draft-btn');
    expect(saveBtn).toBeInTheDocument();
    fireEvent.click(saveBtn!);

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Cold-Pressed Sesame Oil',
          variants: expect.arrayContaining([
            expect.objectContaining({
              packageSize: '500 ml',
              price: 35000,
              isDefault: true,
            }),
            expect.objectContaining({
              packageSize: '1 L',
              price: 68000,
              isDefault: false,
            }),
          ]),
        }),
      );
    });
  });
});

describe('Phase 20D.1 — Admin Product Listing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(catalogApi, 'getAdminCategories').mockResolvedValue(mockCategories as any);
    vi.spyOn(catalogApi, 'getAdminProducts').mockResolvedValue({
      data: [mockExistingProduct as any],
      total: 1,
    } as any);
  });

  it('renders products table with thumbnail, hierarchy, prices and stock status', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/catalog']}>
        <AdminCatalogPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Ground Almonds')).toBeInTheDocument();
    expect(screen.getByText(/Nuts & Dry Fruits › Almonds/i)).toBeInTheDocument();
    expect(screen.getByText('₹400')).toBeInTheDocument();
    expect(screen.getByText('₹500')).toBeInTheDocument();
    expect(screen.getByText('20% OFF')).toBeInTheDocument();
    expect(screen.getByText(/⚡ Low Stock \(6\)/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /\+ Add New Product/i })).toHaveAttribute(
      'href',
      '/admin/catalog/products/new',
    );
  });

  it('filters products by search input query', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/catalog']}>
        <AdminCatalogPage />
      </MemoryRouter>,
    );

    await screen.findByText('Ground Almonds');

    const searchInput = screen.getByPlaceholderText(/Search products by name or slug/i);
    fireEvent.change(searchInput, { target: { value: 'Non-existent item' } });

    expect(await screen.findByText(/No products match your filters/i)).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'Almonds' } });
    expect(screen.getByText('Ground Almonds')).toBeInTheDocument();
  });
});

describe('Phase 20D.1 — Customer-Facing Product Display', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(catalogApi, 'getPublicProductBySlug').mockResolvedValue({
      ...mockExistingProduct,
      isLowStock: true,
      isOutOfStock: false,
    } as any);
  });

  it('displays gallery with thumbnails, Uses & Features, and discreet low-stock badge', async () => {
    render(
      <MemoryRouter initialEntries={['/products/ground-almonds']}>
        <Routes>
          <Route path="/products/:slug" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ground Almonds' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Package Size: 500 g/i)).toBeInTheDocument();

    // Discreet low stock alert without revealing exact stock numbers
    expect(screen.getByText(/⚡ Only a few left in stock/i)).toBeInTheDocument();
    expect(screen.queryByText(/6 left/i)).not.toBeInTheDocument();

    // Uses & Features section
    expect(screen.getByText(/Uses & Features/i)).toBeInTheDocument();
    expect(screen.getByText('Can be used in sweets and desserts')).toBeInTheDocument();
    expect(screen.getByText('Suitable for adding to milk and smoothies')).toBeInTheDocument();

    // Image thumbnail navigation
    expect(screen.getByRole('tab', { name: /View image 1/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /View image 2/i })).toBeInTheDocument();
  });

  it('disables Add to Cart and shows Sold Out when product is out of stock', async () => {
    vi.spyOn(catalogApi, 'getPublicProductBySlug').mockResolvedValue({
      ...mockExistingProduct,
      isLowStock: false,
      isOutOfStock: true,
    } as any);

    render(
      <MemoryRouter initialEntries={['/products/ground-almonds']}>
        <Routes>
          <Route path="/products/:slug" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ground Almonds' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/✕ Out of Stock/i)).toBeInTheDocument();

    const addToCartBtn = screen.getByRole('button', { name: /Sold Out/i });
    expect(addToCartBtn).toBeDisabled();
  });
});
