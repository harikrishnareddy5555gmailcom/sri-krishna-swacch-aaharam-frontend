import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  getAdminProductById,
  getAdminCategories,
  createCategory,
  createProduct,
  updateProduct,
  addProductMedia,
  removeProductMedia,
  uploadProductMediaDirect,
  deleteProductMediaDirect,
  getVariantInventory,
  nameToSlug,
  rupeesToPaise,
  paiseToRupees,
  calculateDiscountAmount,
  calculateDiscountPercentage,
} from '../../api/catalog.js';
import { Button } from '../../components/Button.js';
import { Card } from '../../components/Card.js';
import { VishkaraaBrandMark } from '../../components/BotanicalIcons.js';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  status?: string;
  parent?: { id: string; name: string } | null;
}

interface ImageDraft {
  id?: string;
  url: string;
  altText: string;
  isPrimary: boolean;
  file?: File;
  previewUrl?: string;
}

interface VariantItem {
  id: string;
  name: string;
  sku: string;
  price: number; // in paise
  compareAtPrice?: number | null; // in paise
  isActive: boolean;
}

export interface AdditionalPackageSizeItem {
  id?: string;
  name: string;
  sellingPrice: string;
  mrp: string;
  stockQuantity: string;
  sku?: string;
  imageUrl?: string;
}

export interface PredefinedProductTemplate {
  id: string;
  icon: string;
  title: string;
  categoryName: string;
  categorySlug: string;
  subcategorySlug?: string;
  packageSize: string;
  sellingPrice: string;
  mrp: string;
  stock: string;
  imageUrl: string;
  shortDescription: string;
  description: string;
  features: string[];
}

export const PREDEFINED_PRODUCT_TEMPLATES: PredefinedProductTemplate[] = [
  {
    id: 'tmpl-groundnut-oil',
    icon: '🥜',
    title: 'Wood-Pressed Groundnut Oil (Mara Chekku)',
    categoryName: 'Cold-Pressed Oils',
    categorySlug: 'cold-pressed-oils',
    subcategorySlug: 'ground-nut-oil',
    packageSize: '1 L',
    sellingPrice: '380',
    mrp: '420',
    stock: '50',
    imageUrl: '/hero-oil.jpg',
    shortDescription: 'Traditional wood-pressed groundnut oil extracted in seasoned Vagai chekku without heat or chemicals.',
    description: '100% pure cold-pressed groundnut oil from premium Saurashtra groundnuts. Retains natural nutty aroma, heart-healthy MUFAs, and vitamin E.',
    features: ['Stone/wood pressed at ambient room temperature', 'Rich in natural Vitamin E & MUFA', 'Zero cholesterol, zero chemical refining'],
  },
  {
    id: 'tmpl-coconut-oil',
    icon: '🥥',
    title: 'Wood-Pressed Pure Coconut Oil',
    categoryName: 'Cold-Pressed Oils',
    categorySlug: 'cold-pressed-oils',
    subcategorySlug: 'coconut-oil',
    packageSize: '1 L',
    sellingPrice: '420',
    mrp: '480',
    stock: '45',
    imageUrl: '/hero-oil.jpg',
    shortDescription: 'Cold-pressed from sun-dried natural sulphur-free copra in traditional wooden marachekku.',
    description: 'Extracted slowly from fresh Kerala coastal coconuts without chemicals or artificial bleaching. Delicate natural coconut aroma.',
    features: ['High in natural Lauric Acid', 'Zero preservatives or sulfur bleaching', 'Ideal for wholesome cooking, baby massage & hair care'],
  },
  {
    id: 'tmpl-sesame-oil',
    icon: '🌿',
    title: 'Wood-Pressed Sesame Oil (Gingelly)',
    categoryName: 'Cold-Pressed Oils',
    categorySlug: 'cold-pressed-oils',
    subcategorySlug: 'sesame-oil',
    packageSize: '1 L',
    sellingPrice: '460',
    mrp: '520',
    stock: '40',
    imageUrl: '/category-sesame.jpg',
    shortDescription: 'Traditional cold-pressed black sesame oil pressed with natural palm jaggery in wooden chekku.',
    description: 'Extracted using the authentic age-old method with unrefined palm jaggery to moderate bitterness. Rich in sesamol and natural antioxidants.',
    features: ['Pressed with organic palm jaggery', 'Rich in natural calcium and antioxidants', 'Ayurvedic traditional daily cooking oil'],
  },
  {
    id: 'tmpl-banana-chips',
    icon: '🍌',
    title: 'Artisanal Kerala Banana Chips (Coconut Oil Fried)',
    categoryName: 'Natural Foods',
    categorySlug: 'natural-foods',
    subcategorySlug: 'banana-chips',
    packageSize: '500 g',
    sellingPrice: '260',
    mrp: '300',
    stock: '60',
    imageUrl: '/category-natural-foods.jpg',
    shortDescription: 'Thinly sliced raw Nendran bananas fried fresh in pure wood-pressed coconut oil with rock salt.',
    description: 'Authentic Kerala crispy banana chips prepared using farm-fresh organic Nendran bananas and fried exclusively in cold-pressed coconut oil.',
    features: ['Fried 100% in pure cold-pressed coconut oil', 'Lightly seasoned with pristine rock salt', 'Zero palm oil, zero artificial colors'],
  },
  {
    id: 'tmpl-palm-jaggery',
    icon: '🍯',
    title: 'Pure Palm Jaggery (Thaati Bellam / Karupatti)',
    categoryName: 'Natural Foods',
    categorySlug: 'natural-foods',
    subcategorySlug: 'natural-jaggery',
    packageSize: '1 kg',
    sellingPrice: '340',
    mrp: '390',
    stock: '40',
    imageUrl: '/category-natural-foods.jpg',
    shortDescription: 'Unrefined traditional palm jaggery rich in iron, minerals, and natural sweetness.',
    description: 'Boiled from pure Asian Palmyra palm sap without chemicals or additives. Natural dark brown earthy sweetener.',
    features: ['Low glycemic index natural sweetener', 'Naturally rich in plant iron and potassium', 'Great for coffee, sweets, and immunity'],
  },
  {
    id: 'tmpl-turmeric',
    icon: '🌶️',
    title: 'High Curcumin Lakadong Turmeric Powder',
    categoryName: 'Native Spices',
    categorySlug: 'native-spices',
    subcategorySlug: 'turmeric',
    packageSize: '250 g',
    sellingPrice: '220',
    mrp: '260',
    stock: '75',
    imageUrl: '/category-spices.jpg',
    shortDescription: 'Single-origin Meghalaya Lakadong turmeric with guaranteed 7.5%+ natural curcumin content.',
    description: 'Authentic stone-ground turmeric from the pristine Jaintia Hills. High aromatic potency, intense golden color, and potent therapeutic value.',
    features: ['7.5%+ natural therapeutic curcumin', 'Stone ground without artificial colors', 'High aromatic potency and natural immunity builder'],
  },
  {
    id: 'tmpl-guntur-chilli',
    icon: '🌶️',
    title: 'Single-Origin Guntur Red Chilli Powder',
    categoryName: 'Native Spices',
    categorySlug: 'native-spices',
    subcategorySlug: 'whole-spices',
    packageSize: '500 g',
    sellingPrice: '240',
    mrp: '280',
    stock: '50',
    imageUrl: '/category-spices.jpg',
    shortDescription: 'Sun-dried Guntur Sannam chillies cold-pounded without stems or artificial colors.',
    description: 'Traditional slow-pounded red chilli powder retaining the natural pungent capsaicin and deep crimson color. 100% pure without adulteration.',
    features: ['Destemmed sun-dried Guntur chillies', 'Cold pounded to retain natural volatile oils', '100% pure with no added coloring agents'],
  },
  {
    id: 'tmpl-wild-honey',
    icon: '🐝',
    title: '100% Raw Wild Forest Honey',
    categoryName: 'Raw Honey',
    categorySlug: 'raw-honey',
    subcategorySlug: 'wild-forest-honey',
    packageSize: '500 g',
    sellingPrice: '450',
    mrp: '520',
    stock: '50',
    imageUrl: '/category-honey.jpg',
    shortDescription: 'Unprocessed, unpasteurized multi-flora honey harvested ethically from wild forest hives.',
    description: 'Directly sourced from indigenous forest tribes. Never micro-filtered or heated above beehive temperature. Rich in pollen, royal jelly, and live enzymes.',
    features: ['Raw, unfiltered and unpasteurized', 'Ethically harvested from wild forest flora', 'Packed with beneficial natural pollen & enzymes'],
  },
  {
    id: 'tmpl-rice-sona-masoori',
    icon: '🌾',
    title: 'Unpolished Sona Masoori Heritage Rice',
    categoryName: 'Traditional Rice & Millets',
    categorySlug: 'traditional-rice-millets',
    subcategorySlug: 'sona-masoori-rice',
    packageSize: '5 kg',
    sellingPrice: '450',
    mrp: '500',
    stock: '30',
    imageUrl: '/category-rice-millets.jpg',
    shortDescription: 'Natural farm unpolished Sona Masoori rice retaining 100% bran layer and germ.',
    description: 'Grown naturally without synthetic fertilizers. The grain retains its light brown bran, delivering dietary fiber, essential vitamins, and wholesome nutty flavor.',
    features: ['Unpolished with intact bran and germ', 'Natural dietary fiber for lower glycemic response', 'Aromatic, light, and easily digestible'],
  },
  {
    id: 'tmpl-foxtail-millet',
    icon: '🌾',
    title: 'Organic Foxtail Millet (Korra Rice)',
    categoryName: 'Traditional Rice & Millets',
    categorySlug: 'traditional-rice-millets',
    subcategorySlug: 'native-millets',
    packageSize: '1 kg',
    sellingPrice: '140',
    mrp: '160',
    stock: '50',
    imageUrl: '/category-rice-millets.jpg',
    shortDescription: 'Rainfed Siridhanya foxtail millet, unpolished and gluten-free ancient grain.',
    description: 'Ancient staple grain rich in protein, minerals, and dietary fiber. Cooked exactly like rice for khichdi, pulao, or porridge.',
    features: ['Gluten-free ancient whole grain', 'High dietary fiber and diabetic friendly', 'Pesticide-free rainfed harvest'],
  },
  {
    id: 'tmpl-toor-dal',
    icon: '🥣',
    title: 'Desi Country Toor Dal (Nattu Kandulu)',
    categoryName: 'Organic Pulses',
    categorySlug: 'organic-pulses',
    subcategorySlug: 'toor-dal',
    packageSize: '1 kg',
    sellingPrice: '210',
    mrp: '240',
    stock: '60',
    imageUrl: '/category-pulses.jpg',
    shortDescription: 'Unpolished pesticide-free native yellow pigeon peas with natural earthy flavor.',
    description: 'Traditionally stone-split desi toor dal without water polishing or artificial oil coating. Cooks soft and gives rich creamy sambar and dal.',
    features: ['Unpolished without oil or water glaze', 'Rich in natural plant protein and folates', 'Delicious earthy taste and rich texture'],
  },
  {
    id: 'tmpl-moong-dal',
    icon: '🥣',
    title: 'Native Green Moong Dal (Whole Pesalu)',
    categoryName: 'Organic Pulses',
    categorySlug: 'organic-pulses',
    subcategorySlug: 'moong-dal',
    packageSize: '1 kg',
    sellingPrice: '180',
    mrp: '210',
    stock: '55',
    imageUrl: '/category-pulses.jpg',
    shortDescription: 'Native farm whole green gram, unpolished and high sprouting rate.',
    description: 'Nutrient-rich whole moong beans directly from pesticide-free farms. Excellent for traditional pesara dosa, sprouts, and nutritious curries.',
    features: ['High germination rate for fresh sprouts', 'Easiest pulse to digest in Ayurvedic traditions', 'Rich in iron, potassium and natural fibre'],
  },
];

export default function AdminProductDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id || id === 'new';

  // Master loading & notification states
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Categories list & in-place creation
  const [allCategories, setAllCategories] = useState<CategoryItem[]>([]);
  const [showNewCatInput, setShowNewCatInput] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [showNewSubcatInput, setShowNewSubcatInput] = useState(false);
  const [newSubcatName, setNewSubcatName] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [categorySearchQuery] = useState('');

  // Form Fields
  // Section A: Name
  const [name, setName] = useState('');

  // Section B: Category & Subcategory
  const [selectedParentCategoryId, setSelectedParentCategoryId] = useState('');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState('');

  // Section C: Images
  const [images, setImages] = useState<ImageDraft[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newImageAlt, setNewImageAlt] = useState('');
  const [imageNotice, setImageNotice] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  // Section D: Price & Discount (in Rupees for non-technical admin simplicity)
  const [sellingPrice, setSellingPrice] = useState<string>('');
  const [mrp, setMrp] = useState<string>('');

  // Section E: Description
  const [description, setDescription] = useState('');
  const [shortDescription, setShortDescription] = useState('');

  // Section F: Uses & Features
  const [usesAndFeatures, setUsesAndFeatures] = useState<string[]>([]);
  const [newPointInput, setNewPointInput] = useState('');
  const [videoUrl, setVideoUrl] = useState('');

  // Section G: Stock & Low-stock threshold
  const [stockQuantity, setStockQuantity] = useState<string>('50');
  const [lowStockThreshold, setLowStockThreshold] = useState<string>('10');

  // Section H: Package Size & Multi-variants
  const [packageSize, setPackageSize] = useState('500 g');
  const [primaryVariantImageUrl, setPrimaryVariantImageUrl] = useState<string>('');
  const [additionalVariants, setAdditionalVariants] = useState<AdditionalPackageSizeItem[]>([]);
  const [activeGalleryPicker, setActiveGalleryPicker] = useState<'primary' | number | null>(null);

  // Section I: Advanced Details
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [brand, setBrand] = useState('Sri Krishna Swacch Aaharam');
  const [customSku, setCustomSku] = useState('');
  const [customSlug, setCustomSlug] = useState('');

  // Lifecycle status
  const [productStatus, setProductStatus] = useState<'DRAFT' | 'ACTIVE' | 'ARCHIVED'>('DRAFT');

  // Existing variants (for edit mode)
  const [, setExistingVariants] = useState<VariantItem[]>([]);
  const [primaryVariantId, setPrimaryVariantId] = useState<string | null>(null);

  // Track if form is modified
  const [isDirty, setIsDirty] = useState(false);

  // ─── Fetch Categories ───────────────────────────────────────────────────────
  const fetchCategories = useCallback(async () => {
    try {
      const res = (await getAdminCategories()) as CategoryItem[];
      setAllCategories(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  }, []);

  // ─── Fetch Existing Product (Edit Mode) ─────────────────────────────────────
  const fetchProduct = useCallback(async () => {
    if (isNew || !id) return;
    try {
      setLoading(true);
      setGlobalError(null);
      const res = (await getAdminProductById(id)) as { data: any } | any;
      const p = 'data' in res && res.data ? res.data : res;

      setName(p.name || '');
      setShortDescription(p.shortDescription || '');
      setDescription(p.description || '');
      setBrand(p.brand || 'Sri Krishna Swacch Aaharam');
      setCustomSlug(p.slug || '');
      setProductStatus(p.status || 'DRAFT');

      // Metadata extraction
      const meta = (p.metadata as Record<string, any>) || {};
      if (Array.isArray(meta.usesAndFeatures)) {
        setUsesAndFeatures(meta.usesAndFeatures.filter((x: unknown) => typeof x === 'string'));
      }
      if (typeof meta.packageSize === 'string') {
        setPackageSize(meta.packageSize);
      }
      if (meta.lowStockThreshold !== undefined) {
        setLowStockThreshold(String(meta.lowStockThreshold));
      }
      if (typeof meta.videoUrl === 'string') {
        setVideoUrl(meta.videoUrl);
      }

      // Category / Subcategory hierarchy
      if (p.category) {
        if (p.category.parent) {
          setSelectedParentCategoryId(p.category.parent.id);
          setSelectedSubcategoryId(p.category.id);
        } else if (p.category.parentId) {
          setSelectedParentCategoryId(p.category.parentId);
          setSelectedSubcategoryId(p.category.id);
        } else {
          setSelectedParentCategoryId(p.category.id);
          setSelectedSubcategoryId('');
        }
      } else if (p.categoryId) {
        setSelectedParentCategoryId(p.categoryId);
      }

      // Variants & Pricing
      if (Array.isArray(p.variants) && p.variants.length > 0) {
        setExistingVariants(p.variants);
        const primaryVar = p.variants.find((v: any) => v.isDefault) || p.variants[0];
        setPrimaryVariantId(primaryVar.id);
        setSellingPrice(String(paiseToRupees(primaryVar.price)));
        if (primaryVar.compareAtPrice) {
          setMrp(String(paiseToRupees(primaryVar.compareAtPrice)));
        }
        if (primaryVar.sku) {
          setCustomSku(primaryVar.sku);
        }
        setPackageSize(primaryVar.packageSize || primaryVar.name || (meta.packageSize as string) || '500 g');
        setPrimaryVariantImageUrl(primaryVar.imageUrl || '');

        // Fetch authoritative inventory for primary variant
        try {
          const inv = await getVariantInventory(primaryVar.id);
          if (inv && inv.onHand !== undefined) {
            setStockQuantity(String(inv.onHand));
          }
        } catch {
          // If inventory record not yet initialized, keep fallback
        }

        // Additional variants (e.g. 2 L, 5 L, 15 kg Tin)
        const extras: AdditionalPackageSizeItem[] = [];
        for (const extraV of p.variants) {
          if (extraV.id === primaryVar.id) continue;
          const stock =
            extraV.inventoryItem?.onHand !== undefined
              ? String(extraV.inventoryItem.onHand)
              : '50';
          extras.push({
            id: extraV.id,
            name: extraV.packageSize || extraV.name || '',
            sellingPrice: String(paiseToRupees(extraV.price)),
            mrp: extraV.compareAtPrice ? String(paiseToRupees(extraV.compareAtPrice)) : '',
            stockQuantity: stock,
            sku: extraV.sku || '',
            imageUrl: extraV.imageUrl || '',
          });
        }
        setAdditionalVariants(extras);
      }

      // Shared Images / Media
      if (Array.isArray(p.images) && p.images.length > 0) {
        setImages(
          p.images.map((url: string, idx: number) => ({
            url,
            altText: p.name || 'Product image',
            isPrimary: idx === 0,
          })),
        );
      } else if (Array.isArray(p.media)) {
        setImages(
          p.media.map((m: any) => ({
            id: m.id,
            url: m.url,
            altText: m.altText || '',
            isPrimary: Boolean(m.isPrimary),
          })),
        );
      }

      setIsDirty(false);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Failed to load product details');
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => {
    void fetchCategories();
    void fetchProduct();
  }, [fetchCategories, fetchProduct]);

  // Derived Categories & Subcategories
  const rootCategories = useMemo(() => {
    return allCategories.filter((c) => !c.parentId);
  }, [allCategories]);

  const filteredRootCategories = useMemo(() => {
    if (!categorySearchQuery.trim()) return rootCategories;
    const q = categorySearchQuery.toLowerCase();
    return rootCategories.filter((c) => c.name.toLowerCase().includes(q));
  }, [rootCategories, categorySearchQuery]);

  const availableSubcategories = useMemo(() => {
    if (!selectedParentCategoryId) return [];
    return allCategories.filter((c) => c.parentId === selectedParentCategoryId);
  }, [allCategories, selectedParentCategoryId]);

  // Calculations for Price & Discount
  const numSellingPrice = parseFloat(sellingPrice) || 0;
  const numMrp = parseFloat(mrp) || 0;
  const discountAmount =
    numMrp > 0 && numSellingPrice > 0 ? calculateDiscountAmount(numMrp, numSellingPrice) : 0;
  const discountPct =
    numMrp > 0 && numSellingPrice > 0 ? calculateDiscountPercentage(numMrp, numSellingPrice) : 0;

  const finalSku = useMemo(() => {
    const derivedSlug = customSlug.trim() ? nameToSlug(customSlug.trim()) : nameToSlug(name.trim());
    return (
      customSku.trim().toUpperCase() ||
      `VN-${derivedSlug.slice(0, 8).toUpperCase()}-${nameToSlug(packageSize).toUpperCase()}`
    );
  }, [customSku, customSlug, name, packageSize]);

  // ─── Predefined Product Template Quick Fill ────────────────────────────────
  const applyPredefinedTemplate = (template: PredefinedProductTemplate) => {
    setName(template.title);
    setCustomSlug(nameToSlug(template.title));
    setSellingPrice(template.sellingPrice);
    setMrp(template.mrp);
    setPackageSize(template.packageSize);
    setStockQuantity(template.stock);
    setShortDescription(template.shortDescription);
    setDescription(template.description);
    setUsesAndFeatures(template.features);

    if (template.imageUrl) {
      setImages([
        {
          url: template.imageUrl,
          altText: template.title,
          isPrimary: true,
        },
      ]);
      setPrimaryVariantImageUrl(template.imageUrl);
    }

    // Try to auto-select matching category & subcategory from allCategories
    const parentCat = allCategories.find(
      (c) =>
        !c.parentId &&
        (c.slug === template.categorySlug ||
          c.name.toLowerCase().includes(template.categorySlug.toLowerCase())),
    );
    if (parentCat) {
      setSelectedParentCategoryId(parentCat.id);
      if (template.subcategorySlug) {
        const subCat = allCategories.find(
          (c) =>
            c.parentId === parentCat.id &&
            (c.slug === template.subcategorySlug ||
              c.name.toLowerCase().includes(template.subcategorySlug.toLowerCase())),
        );
        if (subCat) {
          setSelectedSubcategoryId(subCat.id);
        } else {
          setSelectedSubcategoryId('');
        }
      } else {
        setSelectedSubcategoryId('');
      }
    }

    setSuccessMsg(`✓ Template for "${template.title}" applied! You can customize any details below.`);
    setTimeout(() => setSuccessMsg(null), 4000);
    setIsDirty(true);
  };

  // ─── In-place Category Creation ─────────────────────────────────────────────
  const handleCreateNewCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const existing = rootCategories.find(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) {
      setSelectedParentCategoryId(existing.id);
      setSelectedSubcategoryId('');
      setShowNewCatInput(false);
      setNewCatName('');
      return;
    }

    try {
      setIsCreatingCategory(true);
      const res = (await createCategory({
        name: trimmed,
        slug: nameToSlug(trimmed),
      })) as { id?: string; data?: { id?: string } };
      const createdId = res?.id || (res as any)?.data?.id;
      await fetchCategories();
      if (createdId) {
        setSelectedParentCategoryId(createdId);
        setSelectedSubcategoryId('');
      }
      setShowNewCatInput(false);
      setNewCatName('');
      setIsDirty(true);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create category');
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const handleCreateNewSubcategory = async () => {
    const trimmed = newSubcatName.trim();
    if (!trimmed || !selectedParentCategoryId) return;
    const existing = availableSubcategories.find(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) {
      setSelectedSubcategoryId(existing.id);
      setShowNewSubcatInput(false);
      setNewSubcatName('');
      return;
    }

    try {
      setIsCreatingCategory(true);
      const res = (await createCategory({
        name: trimmed,
        slug: nameToSlug(trimmed),
        parentId: selectedParentCategoryId,
      })) as { id?: string; data?: { id?: string } };
      const createdId = res?.id || (res as any)?.data?.id;
      await fetchCategories();
      if (createdId) {
        setSelectedSubcategoryId(createdId);
      }
      setShowNewSubcatInput(false);
      setNewSubcatName('');
      setIsDirty(true);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create subcategory');
    } finally {
      setIsCreatingCategory(false);
    }
  };

  // ─── Image Handling ────────────────────────────────────────────────────────
  const handleAddImageUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setImageError(null);
    const url = newImageUrl.trim();
    if (!url) {
      setImageError('Please enter an image URL');
      return;
    }

    const isFirst = images.length === 0;
    setImages((prev) => [
      ...prev,
      {
        url,
        altText: newImageAlt.trim() || name || 'Product image',
        isPrimary: isFirst,
      },
    ]);
    setNewImageUrl('');
    setNewImageAlt('');
    setIsDirty(true);
  };

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadProgressNotice, setUploadProgressNotice] = useState<string | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError(null);
    setImageNotice(null);
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Validate size (10MB max) and format for all files
    const validFiles: File[] = [];
    for (const file of files) {
      if (file.size > 10 * 1024 * 1024) {
        setImageError(`File "${file.name}" is too large. Images must be 10MB or smaller.`);
        return;
      }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setImageError(`"${file.name}" has an unsupported format. Please select JPEG, PNG, or WebP.`);
        return;
      }
      validFiles.push(file);
    }

    setIsUploadingImage(true);
    let successCount = 0;

    try {
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i]!;
        setUploadProgressNotice(
          validFiles.length > 1
            ? `Uploading photo ${i + 1} of ${validFiles.length}...`
            : 'Uploading photo to R2 storage...',
        );
        const previewUrl = URL.createObjectURL(file);

        try {
          // Upload via backend API directly to Cloudflare R2
          const uploaded = await uploadProductMediaDirect(file);
          setImages((prev) => [
            ...prev,
            {
              url: uploaded.publicUrl,
              altText: file.name.replace(/\.[^/.]+$/, ''),
              isPrimary: prev.length === 0,
              previewUrl,
            },
          ]);
          successCount++;
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Upload failed';
          console.warn(`R2 upload warning for ${file.name} (fallback to Data URL):`, message);

          // Fallback to Data URL
          await new Promise<void>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              const dataUrl = reader.result as string;
              setImages((prev) => [
                ...prev,
                {
                  url: dataUrl,
                  altText: file.name.replace(/\.[^/.]+$/, ''),
                  isPrimary: prev.length === 0,
                  previewUrl: dataUrl,
                },
              ]);
              successCount++;
              resolve();
            };
            reader.onerror = () => resolve();
            reader.readAsDataURL(file);
          });
        }
      }

      setImageNotice(`✓ Successfully uploaded ${successCount} photo${successCount > 1 ? 's' : ''}!`);
      setIsDirty(true);
    } finally {
      setIsUploadingImage(false);
      setUploadProgressNotice(null);
      // Reset input value so same files can be re-selected if needed
      e.target.value = '';
    }
  };

  const handleSetPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, idx) => ({
        ...img,
        isPrimary: idx === index,
      })),
    );
    setIsDirty(true);
  };

  const handleMoveImage = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(fromIndex, 1);
      if (item) copy.splice(toIndex, 0, item);
      return copy;
    });
    setIsDirty(true);
  };

  const handleRemoveImage = async (index: number) => {
    const imgToRemove = images[index];
    if (!imgToRemove) return;

    // Permanently delete from Cloudflare R2 / storage
    if (imgToRemove.url && !imgToRemove.url.startsWith('blob:') && !imgToRemove.url.startsWith('data:')) {
      try {
        await deleteProductMediaDirect(imgToRemove.url);
      } catch (delErr) {
        console.warn('Permanent R2 deletion warning:', delErr);
      }
    }

    // If existing product with an existing DB media record, remove from DB as well
    if (id && imgToRemove.id) {
      try {
        await removeProductMedia(id, imgToRemove.id);
      } catch (err) {
        console.warn('DB media remove warning:', err);
      }
    }

    setImages((prev) => {
      const copy = prev.filter((_, idx) => idx !== index);
      // Ensure there's a primary image if any images remain
      if (copy.length > 0 && !copy.some((img) => img.isPrimary)) {
        copy[0] = { ...copy[0]!, isPrimary: true };
      }
      return copy;
    });
    setImageNotice('✓ Photo permanently deleted from storage');
    setIsDirty(true);
  };

  // ─── Uses & Features List Handlers ──────────────────────────────────────────
  const handleAddPoint = (e: React.FormEvent) => {
    e.preventDefault();
    const point = newPointInput.trim();
    if (!point) return;
    setUsesAndFeatures((prev) => [...prev, point]);
    setNewPointInput('');
    setIsDirty(true);
  };

  const handleMovePoint = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= usesAndFeatures.length) return;
    setUsesAndFeatures((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(fromIndex, 1);
      if (item) copy.splice(toIndex, 0, item);
      return copy;
    });
    setIsDirty(true);
  };

  const handleRemovePoint = (index: number) => {
    setUsesAndFeatures((prev) => prev.filter((_, idx) => idx !== index));
    setIsDirty(true);
  };

  const handleEditPoint = (index: number, newText: string) => {
    setUsesAndFeatures((prev) => {
      const copy = [...prev];
      if (copy[index] !== undefined) {
        copy[index] = newText;
      }
      return copy;
    });
    setIsDirty(true);
  };

  // ─── Multiple Package Sizes (Variants) Handlers ─────────────────────────────
  const handleAddPackageSize = (suggestedSize = '') => {
    setAdditionalVariants((prev) => [
      ...prev,
      {
        name: suggestedSize || '2 L',
        sellingPrice: '',
        mrp: '',
        stockQuantity: '50',
        sku: '',
        imageUrl: '',
      },
    ]);
    setIsDirty(true);
  };

  const handleRemovePackageSize = (index: number) => {
    setAdditionalVariants((prev) => prev.filter((_, i) => i !== index));
    setIsDirty(true);
  };

  const handleUpdateAdditionalVariant = (
    index: number,
    field: keyof AdditionalPackageSizeItem,
    value: string,
  ) => {
    setAdditionalVariants((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );
    setIsDirty(true);
  };

  const handleUploadSizeImage = async (
    target: 'primary' | number,
    file: File,
  ) => {
    try {
      const uploaded = await uploadProductMediaDirect(file);
      if (target === 'primary') {
        setPrimaryVariantImageUrl(uploaded.publicUrl);
      } else {
        handleUpdateAdditionalVariant(target, 'imageUrl', uploaded.publicUrl);
      }
      setIsDirty(true);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        if (target === 'primary') {
          setPrimaryVariantImageUrl(dataUrl);
        } else {
          handleUpdateAdditionalVariant(target, 'imageUrl', dataUrl);
        }
        setIsDirty(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelectFromGallery = (target: 'primary' | number, url: string) => {
    if (target === 'primary') {
      setPrimaryVariantImageUrl(url);
    } else {
      handleUpdateAdditionalVariant(target, 'imageUrl', url);
    }
    setActiveGalleryPicker(null);
    setIsDirty(true);
  };

  const handleRemoveSizeImage = async (target: 'primary' | number) => {
    const urlToRemove =
      target === 'primary'
        ? primaryVariantImageUrl
        : (typeof target === 'number' && additionalVariants[target]?.imageUrl) || '';

    if (urlToRemove && !urlToRemove.startsWith('blob:') && !urlToRemove.startsWith('data:')) {
      try {
        await deleteProductMediaDirect(urlToRemove);
      } catch (err) {
        console.warn('Permanent R2 deletion warning:', err);
      }
    }

    if (target === 'primary') {
      setPrimaryVariantImageUrl('');
    } else {
      handleUpdateAdditionalVariant(target, 'imageUrl', '');
    }
    setIsDirty(true);
  };

  // ─── Form Validation ────────────────────────────────────────────────────────
  const validateForm = (isPublishing = false): boolean => {
    const errors: Record<string, string> = {};

    if (!name.trim()) {
      errors.name = 'Please enter a product name';
    } else if (name.trim().length < 2) {
      errors.name = 'Product name must be at least 2 characters';
    }

    const effectiveCatId = selectedSubcategoryId || selectedParentCategoryId;
    if (!effectiveCatId) {
      errors.category = 'Please select a category for this product';
    }

    if (numSellingPrice <= 0) {
      errors.sellingPrice = 'Selling price must be greater than ₹0';
    }

    if (numMrp > 0 && numSellingPrice > numMrp) {
      errors.sellingPrice = 'Selling price cannot exceed MRP';
    }

    if (!packageSize.trim()) {
      errors.packageSize = 'Please specify a package size (e.g. 500 g or 1 L)';
    }

    const stockNum = parseInt(stockQuantity, 10);
    if (isNaN(stockNum) || stockNum < 0) {
      errors.stock = 'Please enter a valid stock quantity (0 or more)';
    }

    if (isPublishing) {
      if (!description.trim()) {
        errors.description = 'A description is required before publishing to customers';
      }
      if (images.length === 0) {
        errors.images = 'Please add at least one product photo before publishing';
      }
    }

    // Validate additional variants
    for (let i = 0; i < additionalVariants.length; i++) {
      const extra = additionalVariants[i]!;
      if (!extra.name.trim()) {
        errors[`additionalVariantName_${i}`] = `Please enter a name for package size #${i + 2}`;
      }
      const extraSell = parseFloat(extra.sellingPrice) || 0;
      const extraMrp = parseFloat(extra.mrp) || 0;
      if (extraSell <= 0) {
        errors[`additionalVariantPrice_${i}`] = `Selling price for size "${extra.name || `#${i + 2}`}" must be greater than ₹0`;
      } else if (extraMrp > 0 && extraSell > extraMrp) {
        errors[`additionalVariantPrice_${i}`] = `Selling price cannot exceed MRP for "${extra.name || `#${i + 2}`}"`;
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ─── Save / Publish Submission ──────────────────────────────────────────────
  const handleSave = async (targetStatus: 'DRAFT' | 'ACTIVE') => {
    const isPublishing = targetStatus === 'ACTIVE';
    if (!validateForm(isPublishing)) {
      setGlobalError('Please fix the highlighted fields before saving.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    try {
      setSaving(true);
      setGlobalError(null);
      setSuccessMsg(null);

      const effectiveCatId = selectedSubcategoryId || selectedParentCategoryId;
      const derivedSlug = customSlug.trim() ? nameToSlug(customSlug.trim()) : nameToSlug(name.trim());
      const stockNum = parseInt(stockQuantity, 10) || 0;
      const thresholdNum = parseInt(lowStockThreshold, 10) || 10;
      const sellingPaise = rupeesToPaise(numSellingPrice);
      const mrpPaise = numMrp > 0 ? rupeesToPaise(numMrp) : undefined;
      const finalSku = customSku.trim().toUpperCase() || `VN-${derivedSlug.slice(0, 8).toUpperCase()}-${nameToSlug(packageSize).toUpperCase()}`;

      const allSizesString = [
        packageSize.trim(),
        ...additionalVariants.map((v) => v.name.trim()).filter(Boolean),
      ].join(', ');

      const metadataPayload = {
        packageSize: allSizesString || packageSize.trim(),
        usesAndFeatures: usesAndFeatures.filter((p) => p.trim().length > 0),
        lowStockThreshold: thresholdNum,
        videoUrl: videoUrl.trim(),
      };

      let productId = id;

      const sharedImagesList = images
        .map((img) => img.url)
        .filter((url) => !url.startsWith('blob:'));

      const variantsPayload = [
        {
          id: primaryVariantId || undefined,
          title: `${name.trim()} - ${packageSize.trim()}`,
          packageSize: packageSize.trim(),
          sku: finalSku,
          price: sellingPaise,
          compareAtPrice: mrpPaise,
          stock: stockNum,
          imageUrl: primaryVariantImageUrl.trim() || undefined,
          isDefault: true,
          isActive: true,
        },
        ...additionalVariants.map((extra) => {
          const extraSelling = parseFloat(extra.sellingPrice) || 0;
          const extraMrp = parseFloat(extra.mrp) || 0;
          const extraStock = parseInt(extra.stockQuantity, 10) || 0;
          const extraName = extra.name.trim();
          const extraSku =
            extra.sku?.trim().toUpperCase() ||
            `VN-${derivedSlug.slice(0, 8).toUpperCase()}-${nameToSlug(extraName).toUpperCase()}`;

          return {
            id: extra.id || undefined,
            title: `${name.trim()} - ${extraName}`,
            packageSize: extraName,
            sku: extraSku,
            price: rupeesToPaise(extraSelling),
            compareAtPrice: extraMrp > 0 ? rupeesToPaise(extraMrp) : undefined,
            stock: extraStock,
            imageUrl: extra.imageUrl?.trim() || undefined,
            isDefault: false,
            isActive: true,
          };
        }),
      ];

      if (isNew) {
        // 1. Create Product atomically with variants & shared images
        const newProduct = (await createProduct({
          name: name.trim(),
          slug: derivedSlug,
          ...(shortDescription.trim() ? { shortDescription: shortDescription.trim() } : {}),
          ...(description.trim() ? { description: description.trim() } : {}),
          categoryId: effectiveCatId,
          brand: brand.trim() || 'Sri Krishna Swacch Aaharam',
          status: targetStatus,
          metadata: metadataPayload,
          images: sharedImagesList,
          variants: variantsPayload,
        })) as { id: string };

        productId = newProduct.id;

        // Legacy media entries sync for backwards compatibility
        for (let i = 0; i < images.length; i++) {
          const img = images[i]!;
          if (!img.url.startsWith('blob:')) {
            try {
              await addProductMedia(productId, {
                url: img.url,
                altText: img.altText || name.trim(),
                isPrimary: img.isPrimary,
                sortOrder: i,
              });
            } catch (mediaErr) {
              console.warn('Media save warning:', mediaErr);
            }
          }
        }

        setSuccessMsg(
          targetStatus === 'ACTIVE'
            ? '✓ Product successfully published to the storefront!'
            : '✓ Product saved as Draft successfully!',
        );
        setIsDirty(false);
        setTimeout(() => {
          navigate(`/admin/catalog/products/${productId}`);
        }, 1200);
      } else {
        // Update existing product atomically with variants & shared images
        await updateProduct(productId!, {
          name: name.trim(),
          slug: derivedSlug,
          ...(shortDescription.trim() ? { shortDescription: shortDescription.trim() } : {}),
          ...(description.trim() ? { description: description.trim() } : {}),
          categoryId: effectiveCatId,
          brand: brand.trim() || 'Sri Krishna Swacch Aaharam',
          status: targetStatus,
          metadata: metadataPayload,
          images: sharedImagesList,
          variants: variantsPayload,
        });

        // Legacy media sync: add newly added URLs
        for (let i = 0; i < images.length; i++) {
          const img = images[i]!;
          if (!img.id && !img.url.startsWith('blob:')) {
            try {
              await addProductMedia(productId!, {
                url: img.url,
                altText: img.altText || name.trim(),
                isPrimary: img.isPrimary,
                sortOrder: i,
              });
            } catch {
              // Non-blocking
            }
          }
        }

        setProductStatus(targetStatus);
        setSuccessMsg(
          targetStatus === 'ACTIVE'
            ? '✓ Product published and updated successfully!'
            : '✓ Product draft updated successfully!',
        );
        setIsDirty(false);
        await fetchProduct();
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Failed to save product');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardChanges = () => {
    if (isDirty && !window.confirm('Discard unsaved changes? Any unsaved edits will be lost.')) {
      return;
    }
    navigate('/admin/catalog');
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          color: 'var(--color-text-subtle)',
        }}
      >
        <VishkaraaBrandMark size={48} />
        <p>Loading product information...</p>
      </div>
    );
  }

  return (
    <div className="admin-product-editor-page">
      {/* ── Page Header & Top Bar ── */}
      <header className="editor-top-bar">
        <div className="container" style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div className="top-nav-row">
            <Link
              to="/admin/catalog"
              id="product-back-to-catalog"
              aria-label="Return to Catalog"
              className="back-link"
              onClick={(e) => {
                if (isDirty && !window.confirm('You have unsaved changes. Discard and go back?')) {
                  e.preventDefault();
                }
              }}
            >
              ← Back to Products List
            </Link>

            <div className="status-indicator">
              <span className={`status-badge-pill status--${productStatus.toLowerCase()}`}>
                {productStatus === 'ACTIVE' ? '● Published' : '○ Draft'}
              </span>
              {isDirty && <span className="unsaved-dot">● Unsaved Changes</span>}
            </div>
          </div>

          <div className="header-main-row">
            <div>
              <h1 id="product-detail-title" className="editor-title">
                {isNew ? 'Add New Product' : `Edit Product: ${name || 'Untitled'}`}
              </h1>
              <p className="editor-subtitle">
                {isNew
                  ? 'Create a simple, beautiful product listing in everyday language.'
                  : 'Update product information, pricing, stock, uses, and images.'}
              </p>
            </div>

            <div className="header-actions">
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => setShowPreviewModal(true)}
                disabled={!name.trim()}
              >
                👁 Preview Product
              </button>

              <button
                type="button"
                id="save-draft-btn"
                className="btn-secondary-action"
                onClick={() => void handleSave('DRAFT')}
                disabled={saving}
              >
                {saving && productStatus === 'DRAFT' ? 'Saving...' : 'Save as Draft'}
              </button>

              <Button
                variant="primary"
                size="md"
                id="save-product-details-btn"
                onClick={() => void handleSave('ACTIVE')}
                disabled={saving}
              >
                {saving && productStatus === 'ACTIVE' ? 'Publishing...' : '🚀 Publish Product'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Main Container ── */}
      <main className="container editor-body" style={{ maxWidth: '1100px', margin: '0 auto' }}>
        {/* Global Notifications */}
        {successMsg && (
          <div className="alert-banner alert--success" role="status">
            <span>{successMsg}</span>
          </div>
        )}
        {globalError && (
          <div className="alert-banner alert--error" role="alert">
            <span>⚠️ {globalError}</span>
          </div>
        )}

        <div className="editor-layout-grid">
          {/* ── Left Column: Primary Content ── */}
          <div className="editor-main-col">
            {/* ── Quick Templates / Predefined Natural Products Picker ── */}
            {isNew && (
              <Card
                padding="md"
                className="editor-card"
                style={{
                  background: '#FDFBF7',
                  border: '1.5px dashed #C48B28',
                  borderRadius: '12px',
                  marginBottom: '1.25rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>⚡</span>
                    <div>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '0.98rem',
                          fontWeight: 700,
                          color: '#073327',
                          letterSpacing: '-0.01em',
                        }}
                      >
                        Predefined Natural Products Quick-Fill
                      </h3>
                      <p
                        style={{
                          margin: '0.2rem 0 0',
                          fontSize: '0.8rem',
                          color: '#6B6357',
                        }}
                      >
                        Quickly create common natural items with verified categories, pricing, images & details
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <select
                      id="select-predefined-template"
                      className="select-input select-input--sm"
                      style={{
                        minWidth: '280px',
                        fontWeight: 600,
                        borderColor: '#C48B28',
                        backgroundColor: '#FFFFFF',
                        borderRadius: '8px',
                        padding: '0.45rem 0.75rem',
                      }}
                      defaultValue=""
                      onChange={(e) => {
                        const template = PREDEFINED_PRODUCT_TEMPLATES.find((t) => t.id === e.target.value);
                        if (template) {
                          applyPredefinedTemplate(template);
                        }
                      }}
                    >
                      <option value="" disabled>
                        ⚡ Choose a predefined natural product...
                      </option>
                      {PREDEFINED_PRODUCT_TEMPLATES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.icon} {t.title} ({t.categoryName})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </Card>
            )}

            {/* ── SECTION A: Product Name ── */}
            <Card padding="lg" className="editor-card">
              <div className="section-head">
                <span className="step-badge">1</span>
                <div>
                  <h2 className="section-title">Product Name</h2>
                  <p className="section-desc">
                    What is this product called? Use a simple, familiar name that customers recognize easily.
                  </p>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="edit-name" className="field-label">
                  Product Name *
                </label>
                <input
                  id="edit-name"
                  type="text"
                  className={`text-input ${fieldErrors.name ? 'input--error' : ''}`}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!customSlug || isNew) {
                      setCustomSlug(nameToSlug(e.target.value));
                    }
                    setIsDirty(true);
                  }}
                  placeholder="e.g. Ground Almonds or Pure Sesame Oil"
                  required
                />
                <span className="field-example">
                  Example: <strong>Ground Almonds</strong> or <strong>Cold-Pressed Mustard Oil</strong>
                </span>
                {fieldErrors.name && <span className="field-error-msg">{fieldErrors.name}</span>}
              </div>
            </Card>

            {/* ── SECTION B: Category & Subcategory ── */}
            <Card padding="lg" className="editor-card">
              <div className="section-head">
                <span className="step-badge">2</span>
                <div>
                  <h2 className="section-title">Category & Subcategory</h2>
                  <p className="section-desc">
                    Choose where customers will discover this product on the storefront.
                  </p>
                </div>
              </div>

              <div className="grid-2-col">
                {/* Main Category */}
                <div className="form-group">
                  <div className="field-label-row">
                    <label htmlFor="select-parent-category" className="field-label">
                      Category *
                    </label>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => setShowNewCatInput((s) => !s)}
                    >
                      {showNewCatInput ? '✕ Cancel' : '+ Add New Category'}
                    </button>
                  </div>

                  {showNewCatInput ? (
                    <div className="inline-add-box">
                      <input
                        type="text"
                        className="text-input text-input--sm"
                        placeholder="e.g. Nuts & Dry Fruits"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-inline-submit"
                        onClick={() => void handleCreateNewCategory()}
                        disabled={isCreatingCategory || !newCatName.trim()}
                      >
                        {isCreatingCategory ? 'Adding...' : 'Add'}
                      </button>
                    </div>
                  ) : (
                    <>
                      <select
                        id="select-parent-category"
                        className={`select-input ${fieldErrors.category ? 'input--error' : ''}`}
                        value={selectedParentCategoryId}
                        onChange={(e) => {
                          setSelectedParentCategoryId(e.target.value);
                          setSelectedSubcategoryId('');
                          setIsDirty(true);
                        }}
                      >
                        <option value="">Select a Category...</option>
                        {filteredRootCategories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                  <span className="field-hint">e.g. Nuts & Dry Fruits, Cold-Pressed Oils</span>
                </div>

                {/* Subcategory */}
                <div className="form-group">
                  <div className="field-label-row">
                    <label htmlFor="select-subcategory" className="field-label">
                      Subcategory (Optional)
                    </label>
                    {selectedParentCategoryId && (
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => setShowNewSubcatInput((s) => !s)}
                      >
                        {showNewSubcatInput ? '✕ Cancel' : '+ Add Subcategory'}
                      </button>
                    )}
                  </div>

                  {showNewSubcatInput ? (
                    <div className="inline-add-box">
                      <input
                        type="text"
                        className="text-input text-input--sm"
                        placeholder="e.g. Almonds"
                        value={newSubcatName}
                        onChange={(e) => setNewSubcatName(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-inline-submit"
                        onClick={() => void handleCreateNewSubcategory()}
                        disabled={isCreatingCategory || !newSubcatName.trim()}
                      >
                        {isCreatingCategory ? 'Adding...' : 'Add'}
                      </button>
                    </div>
                  ) : (
                    <select
                      id="select-subcategory"
                      className="select-input"
                      value={selectedSubcategoryId}
                      onChange={(e) => {
                        setSelectedSubcategoryId(e.target.value);
                        setIsDirty(true);
                      }}
                      disabled={!selectedParentCategoryId}
                    >
                      <option value="">
                        {!selectedParentCategoryId
                          ? 'Select a category first'
                          : availableSubcategories.length === 0
                          ? 'No subcategories (optional)'
                          : 'Select a subcategory...'}
                      </option>
                      {availableSubcategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <span className="field-hint">e.g. Almonds, Walnuts, Gingelly</span>
                </div>
              </div>

              {fieldErrors.category && <span className="field-error-msg">{fieldErrors.category}</span>}
            </Card>

            {/* ── SECTION C: Common Gallery Images ── */}
            <Card padding="lg" className="editor-card">
              <div className="section-head">
                <span className="step-badge">3</span>
                <div>
                  <h2 className="section-title">Common Gallery Images</h2>
                  <p className="section-desc">
                    These images appear across all package sizes (lab reports, farm photos, certificates).
                  </p>
                </div>
              </div>

              {/* Gallery Grid */}
              <div className="gallery-preview-grid">
                {images.length === 0 ? (
                  <div className="gallery-empty-state">
                    <span style={{ fontSize: '2rem' }}>📷</span>
                    <p style={{ margin: '0.5rem 0 0 0', fontWeight: 500 }}>No images added yet</p>
                    <span style={{ fontSize: '0.85rem', color: 'var(--color-text-subtle)' }}>
                      Add at least 2–3 photos below for a rich customer gallery experience.
                    </span>
                  </div>
                ) : (
                  images.map((img, idx) => (
                    <div
                      key={img.id || idx}
                      className={`image-preview-card ${img.isPrimary ? 'image--primary' : ''}`}
                    >
                      <div className="image-thumb-wrap">
                        <img src={img.url} alt={img.altText || `Product image ${idx + 1}`} />
                        {img.isPrimary && <span className="primary-tag">★ Main Image</span>}
                        <span className="order-tag">#{idx + 1}</span>
                      </div>

                      <div className="image-card-controls">
                        {!img.isPrimary && (
                          <button
                            type="button"
                            className="btn-card-action"
                            onClick={() => handleSetPrimaryImage(idx)}
                            title="Set as Main Storefront Image"
                          >
                            ★ Set Main
                          </button>
                        )}
                        <div className="reorder-btns">
                          <button
                            type="button"
                            className="btn-mini-arrow"
                            onClick={() => handleMoveImage(idx, idx - 1)}
                            disabled={idx === 0}
                            title="Move Earlier"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            className="btn-mini-arrow"
                            onClick={() => handleMoveImage(idx, idx + 1)}
                            disabled={idx === images.length - 1}
                            title="Move Later"
                          >
                            →
                          </button>
                        </div>
                        <button
                          type="button"
                          className="btn-card-delete"
                          onClick={() => handleRemoveImage(idx)}
                          title="Remove image"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Upload & Add Controls */}
              <div className="image-add-bar">
                <form onSubmit={handleAddImageUrl} className="image-url-form">
                  <div className="url-input-wrap">
                    <input
                      type="text"
                      className="text-input text-input--sm"
                      placeholder="Image URL (e.g. https://... or /hero-oil.jpg)"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                    />
                    <input
                      type="text"
                      className="text-input text-input--sm"
                      placeholder="Alt text / description (optional)"
                      value={newImageAlt}
                      onChange={(e) => setNewImageAlt(e.target.value)}
                    />
                    <button type="submit" className="btn-add-image">
                      + Add Image URL
                    </button>
                  </div>
                </form>

                <div className="file-upload-divider">
                  <span>or upload photo directly to Cloudflare R2 (max 5MB, JPG/PNG/WebP)</span>
                </div>

                <div className="local-file-picker">
                  <input
                    type="file"
                    id="product-photo-upload"
                    accept="image/png, image/jpeg, image/webp"
                    multiple
                    onChange={handleFileSelect}
                    disabled={isUploadingImage}
                    style={{ fontSize: '0.85rem' }}
                  />
                  {isUploadingImage && (
                    <span style={{ fontSize: '0.85rem', color: 'var(--color-primary-700)', marginLeft: '0.5rem', fontWeight: 600 }}>
                      ⏳ {uploadProgressNotice || 'Uploading to R2 storage...'}
                    </span>
                  )}
                </div>

                {imageNotice && (
                  <div className="image-notice-box" role="status">
                    ℹ {imageNotice}
                  </div>
                )}
                {imageError && (
                  <div className="field-error-msg" role="alert">
                    ⚠️ {imageError}
                  </div>
                )}
                {fieldErrors.images && <span className="field-error-msg">{fieldErrors.images}</span>}
              </div>
            </Card>

            {/* ── SECTION D: Price & Discount ── */}
            <Card padding="lg" className="editor-card">
              <div className="section-head">
                <span className="step-badge">4</span>
                <div>
                  <h2 className="section-title">Price & Discount</h2>
                  <p className="section-desc">
                    Set your retail pricing. Enter the Maximum Retail Price (MRP) and Selling Price in Rupees (₹).
                    Discounts are calculated automatically.
                  </p>
                </div>
              </div>

              <div className="grid-2-col">
                <div className="form-group">
                  <label htmlFor="input-mrp" className="field-label">
                    Maximum Retail Price (MRP)
                  </label>
                  <div className="currency-input-wrap">
                    <span className="currency-symbol">₹</span>
                    <input
                      id="input-mrp"
                      type="number"
                      min="0"
                      step="any"
                      className="text-input"
                      value={mrp}
                      onChange={(e) => {
                        setMrp(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="e.g. 500"
                    />
                  </div>
                  <span className="field-hint">The benchmark printed package price</span>
                </div>

                <div className="form-group">
                  <label htmlFor="input-selling-price" className="field-label">
                    Selling Price *
                  </label>
                  <div className="currency-input-wrap">
                    <span className="currency-symbol">₹</span>
                    <input
                      id="input-selling-price"
                      type="number"
                      min="1"
                      step="any"
                      className={`text-input ${fieldErrors.sellingPrice ? 'input--error' : ''}`}
                      value={sellingPrice}
                      onChange={(e) => {
                        setSellingPrice(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="e.g. 400"
                      required
                    />
                  </div>
                  <span className="field-hint">What customers actually pay at checkout</span>
                  {fieldErrors.sellingPrice && (
                    <span className="field-error-msg">{fieldErrors.sellingPrice}</span>
                  )}
                </div>
              </div>

              {/* Automatic Discount Summary Card */}
              {numSellingPrice > 0 && (
                <div className="pricing-summary-card">
                  <div className="summary-col">
                    <span className="summary-label">Selling Price:</span>
                    <span className="summary-val font-bold">₹{numSellingPrice.toLocaleString('en-IN')}</span>
                  </div>
                  {numMrp > 0 && (
                    <>
                      <div className="summary-col">
                        <span className="summary-label">MRP:</span>
                        <span className="summary-val strike">₹{numMrp.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="summary-col">
                        <span className="summary-label">Calculated Discount:</span>
                        {numSellingPrice <= numMrp ? (
                          <span className="discount-pill">
                            ₹{discountAmount.toLocaleString('en-IN')} OFF ({discountPct}% OFF)
                          </span>
                        ) : (
                          <span className="field-error-msg">⚠️ Selling price cannot exceed MRP!</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </Card>

            {/* ── SECTION E: Product Description ── */}
            <Card padding="lg" className="editor-card">
              <div className="section-head">
                <span className="step-badge">5</span>
                <div>
                  <h2 className="section-title">Product Description</h2>
                  <p className="section-desc">
                    Explain what the product is in ordinary, everyday language. No marketing buzzwords required.
                  </p>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="edit-desc" className="field-label">
                  Description
                </label>
                <textarea
                  id="edit-desc"
                  rows={4}
                  className={`textarea-input ${fieldErrors.description ? 'input--error' : ''}`}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="e.g. Pure finely ground almonds made from 100% natural Californian almonds. Free of preservatives and artificial additives."
                />
                <span className="field-hint">
                  Plain language explanation of ingredients, method of making, and purity.
                </span>
                {fieldErrors.description && (
                  <span className="field-error-msg">{fieldErrors.description}</span>
                )}
              </div>
            </Card>

            {/* ── Product Video (YouTube / Direct Video) ── */}
            <Card padding="lg" className="editor-card">
              <div className="section-head">
                <span className="step-badge" style={{ background: '#C48B28', color: '#FFFFFF' }}>▶</span>
                <div>
                  <h2 className="section-title">Product Video (YouTube / Video Link)</h2>
                  <p className="section-desc">
                    Embed a YouTube video or direct video link to show traditional cold-pressing, extraction, or usage on the customer product page.
                  </p>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="edit-video-url" className="field-label">
                  Video URL (YouTube or Direct Video)
                </label>
                <input
                  id="edit-video-url"
                  type="url"
                  className="text-input"
                  value={videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="e.g. https://www.youtube.com/watch?v=... or https://youtu.be/..."
                />
                <span className="field-hint">
                  Paste any YouTube link (watch URL, share shortlink, or embed URL). It will automatically render responsively on the product page.
                </span>
              </div>
            </Card>

            {/* ── SECTION F: Uses & Features ── */}
            <Card padding="lg" className="editor-card">
              <div className="section-head">
                <span className="step-badge">6</span>
                <div>
                  <h2 className="section-title">Uses & Features</h2>
                  <p className="section-desc">
                    Add short points describing how customers commonly use this product and its key features.
                  </p>
                </div>
              </div>

              {/* Point input */}
              <form onSubmit={handleAddPoint} className="add-point-row">
                <input
                  type="text"
                  className="text-input"
                  placeholder="e.g. Suitable for adding to milk and smoothies"
                  value={newPointInput}
                  onChange={(e) => setNewPointInput(e.target.value)}
                />
                <button type="submit" className="btn-add-point" disabled={!newPointInput.trim()}>
                  + Add Point
                </button>
              </form>

              <div className="point-examples">
                <span>Examples:</span>
                <button
                  type="button"
                  className="tag-pill"
                  onClick={() => {
                    setUsesAndFeatures((prev) => [...prev, 'Can be used in sweets and desserts']);
                    setIsDirty(true);
                  }}
                >
                  + Can be used in sweets and desserts
                </button>
                <button
                  type="button"
                  className="tag-pill"
                  onClick={() => {
                    setUsesAndFeatures((prev) => [...prev, 'Suitable for adding to milk and smoothies']);
                    setIsDirty(true);
                  }}
                >
                  + Suitable for smoothies
                </button>
                <button
                  type="button"
                  className="tag-pill"
                  onClick={() => {
                    setUsesAndFeatures((prev) => [...prev, 'Easy to mix into everyday recipes']);
                    setIsDirty(true);
                  }}
                >
                  + Easy to mix into everyday recipes
                </button>
              </div>

              {/* Points list */}
              <div className="points-list">
                {usesAndFeatures.length === 0 ? (
                  <div className="empty-points-state">
                    <span>💡 No points added yet. Add short, practical points to help customers understand how to use this product.</span>
                  </div>
                ) : (
                  usesAndFeatures.map((pt, idx) => (
                    <div key={idx} className="point-item-row">
                      <span className="bullet-leaf">✦</span>
                      <input
                        type="text"
                        className="point-inline-edit"
                        value={pt}
                        onChange={(e) => handleEditPoint(idx, e.target.value)}
                      />
                      <div className="point-actions">
                        <button
                          type="button"
                          className="btn-point-mini"
                          onClick={() => handleMovePoint(idx, idx - 1)}
                          disabled={idx === 0}
                          title="Move up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="btn-point-mini"
                          onClick={() => handleMovePoint(idx, idx + 1)}
                          disabled={idx === usesAndFeatures.length - 1}
                          title="Move down"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="btn-point-mini btn-point-del"
                          onClick={() => handleRemovePoint(idx)}
                          title="Remove point"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* ── Right Column: Package Size, Stock, & Actions ── */}
          <div className="editor-side-col">
            {/* ── SECTION H: Package Sizes & Container Volumes ── */}
            <Card padding="md" className="editor-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <h3 className="side-card-title" style={{ margin: 0 }}>📦 Package Sizes &amp; Variants</h3>
              </div>
              <p className="side-card-desc">
                Configure package sizes (e.g. 500 ml, 1 L, 2 L, 5 L, 15 kg Tin). Customers can select their preferred size on the storefront with instant dynamic image switching.
              </p>

              {/* Primary Package Size Card */}
              <div
                style={{
                  backgroundColor: '#f0fdf4',
                  border: '1.5px solid #86efac',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1rem',
                  marginBottom: '1.25rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.75rem', color: '#166534', fontWeight: 700, background: '#dcfce7', padding: '0.15rem 0.6rem', borderRadius: 'var(--radius-full)', border: '1px solid #bbf7d0' }}>
                      ★ Default / Primary Size
                    </span>
                    {discountPct > 0 && (
                      <span style={{ fontSize: '0.75rem', color: '#c2410c', fontWeight: 700, background: '#fff7ed', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)' }}>
                        Save {discountPct}%
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', fontFamily: 'monospace' }}>
                    SKU: {finalSku}
                  </span>
                </div>

                <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                  <label htmlFor="input-pkg-size" className="field-label" style={{ fontWeight: 700, margin: 0 }}>
                    Primary Package Size *
                  </label>
                  <input
                    id="input-pkg-size"
                    type="text"
                    className={`text-input ${fieldErrors.packageSize ? 'input--error' : ''}`}
                    value={packageSize}
                    onChange={(e) => {
                      setPackageSize(e.target.value);
                      setIsDirty(true);
                    }}
                    placeholder="e.g. 1 L, 500 ml, or 500 g"
                    required
                  />
                  <div className="size-chips-row">
                    {['100 ml', '250 ml', '500 ml', '1 L', '2 L', '5 L', '1 kg', '2 kg', '5 kg', '15 kg Tin'].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={`size-chip ${packageSize === sz ? 'size-chip--active' : ''}`}
                        onClick={() => {
                          setPackageSize(sz);
                          setIsDirty(true);
                        }}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                  {fieldErrors.packageSize && (
                    <span className="field-error-msg">{fieldErrors.packageSize}</span>
                  )}
                  <span className="field-hint" style={{ fontSize: '0.75rem', marginTop: '0.25rem', display: 'block' }}>
                    The pricing and stock in Section 4 &amp; 7 apply to this primary package size.
                  </span>
                </div>

                {/* Stock status indicator */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', fontSize: '0.75rem' }}>
                  <span style={{
                    fontWeight: 700,
                    color: parseInt(stockQuantity, 10) > parseInt(lowStockThreshold, 10) ? '#15803d' : parseInt(stockQuantity, 10) > 0 ? '#b45309' : '#dc2626'
                  }}>
                    {parseInt(stockQuantity, 10) > parseInt(lowStockThreshold, 10)
                      ? `● In Stock (${stockQuantity} units)`
                      : parseInt(stockQuantity, 10) > 0
                      ? `● Low Stock (${stockQuantity} units)`
                      : '● Out of Stock (0 units)'}
                  </span>
                </div>

                {/* Size-Specific Container Image Uploader */}
                <div style={{ backgroundColor: '#FAF8F4', borderRadius: '0.625rem', padding: '0.75rem', border: '1px solid #E8DFD1', boxSizing: 'border-box' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.25rem', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#073327' }}>
                      Size-Specific Container Photo
                    </span>
                    <span style={{ fontSize: '0.68rem', color: '#7C7267' }}>
                      Shown when this size is selected
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    {primaryVariantImageUrl ? (
                      <div style={{ position: 'relative', width: '52px', height: '52px', borderRadius: '0.5rem', overflow: 'hidden', border: '1px solid #E8DFD1', flexShrink: 0, backgroundColor: '#FFFFFF' }}>
                        <img src={primaryVariantImageUrl} alt="Primary size preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        <button
                          type="button"
                          onClick={() => handleRemoveSizeImage('primary')}
                          title="Remove image"
                          style={{
                            position: 'absolute',
                            top: 2,
                            right: 2,
                            background: 'rgba(7, 51, 39, 0.75)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '50%',
                            width: '16px',
                            height: '16px',
                            fontSize: '10px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div style={{ width: '52px', height: '52px', borderRadius: '0.5rem', border: '1.5px dashed #D6CBB8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', color: '#7C7267', flexShrink: 0, backgroundColor: '#FFFFFF' }}>
                        📷
                      </div>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', flex: '1 1 160px' }}>
                      <label style={{ cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700, color: '#073327', border: '1px solid #073327', padding: '0.3rem 0.6rem', borderRadius: '0.375rem', background: '#FFFFFF', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', whiteSpace: 'nowrap' }}>
                        Upload Size Image
                        <input
                          type="file"
                          accept="image/png, image/jpeg, image/webp"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUploadSizeImage('primary', f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {images.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveGalleryPicker('primary')}
                          style={{ fontSize: '0.75rem', fontWeight: 600, color: '#073327', border: '1px solid #E8DFD1', padding: '0.3rem 0.6rem', borderRadius: '0.375rem', background: '#FAF8F4', cursor: 'pointer', whiteSpace: 'nowrap' }}
                        >
                          Pick from Gallery
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Package Sizes List */}
              <div style={{ paddingTop: '1rem', borderTop: '1px solid #E8DFD1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
                  <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                    <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 800, color: '#073327', lineHeight: 1.3 }}>
                      Additional Sizes (2 L, 5 L, 15 kg Tin, etc.)
                    </h4>
                    <span style={{ fontSize: '0.75rem', color: '#7C7267', display: 'block', marginTop: '0.15rem' }}>
                      Offer different quantities under this same product
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-add-size-pill"
                    onClick={() => handleAddPackageSize(packageSize.includes('L') || packageSize.includes('ml') ? '2 L' : '1 kg')}
                  >
                    + Add Size
                  </button>
                </div>

                {additionalVariants.length === 0 ? (
                  <div style={{ backgroundColor: '#FAF8F4', padding: '1rem', borderRadius: '0.625rem', border: '1.5px dashed #D6CBB8', textAlign: 'center' }}>
                    <p style={{ margin: '0 0 0.6rem 0', fontSize: '0.82rem', color: '#5C554D', lineHeight: 1.45 }}>
                      Only selling one size? You're all set! Want to also offer <strong>2 L</strong>, <strong>5 L</strong>, or <strong>15 kg Tin</strong>?
                    </p>
                    <button
                      type="button"
                      style={{
                        background: '#FFFFFF',
                        border: '1.5px solid #073327',
                        color: '#073327',
                        borderRadius: '9999px',
                        padding: '0.35rem 0.9rem',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        boxShadow: '0 1px 3px rgba(7, 51, 39, 0.08)',
                        transition: 'all 0.15s ease',
                      }}
                      onClick={() => handleAddPackageSize(packageSize.includes('L') || packageSize.includes('ml') ? '2 L' : '1 kg')}
                    >
                      + Add 2 L / 5 L Package Size
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    {additionalVariants.map((extra, idx) => {
                      const exSelling = parseFloat(extra.sellingPrice) || 0;
                      const exMrp = parseFloat(extra.mrp) || 0;
                      const exDiscount = exMrp > 0 && exSelling > 0 ? calculateDiscountPercentage(exMrp, exSelling) : 0;
                      const exStockNum = parseInt(extra.stockQuantity, 10) || 0;
                      const extraSku = extra.sku?.trim().toUpperCase() || `VN-${(customSlug || nameToSlug(name)).slice(0, 8).toUpperCase()}-${nameToSlug(extra.name).toUpperCase()}`;

                      return (
                        <div
                          key={extra.id || idx}
                          style={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E8DFD1',
                            borderRadius: '0.75rem',
                            padding: '1rem',
                            boxShadow: '0 2px 6px rgba(7, 51, 39, 0.03)',
                            boxSizing: 'border-box',
                            width: '100%',
                            minWidth: 0,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.75rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 800, fontSize: '0.85rem', color: '#073327' }}>
                                Package Option #{idx + 2}
                              </span>
                              {exDiscount > 0 && (
                                <span style={{ fontSize: '0.7rem', color: '#0F5132', fontWeight: 700, background: '#EBF5EE', border: '1px solid #B8DEC8', padding: '0.125rem 0.45rem', borderRadius: '9999px' }}>
                                  Save {exDiscount}%
                                </span>
                              )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.7rem', color: '#7C7267', fontFamily: 'monospace' }}>
                                SKU: {extraSku}
                              </span>
                              <button
                                type="button"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: '#dc2626',
                                  fontSize: '0.8rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.2rem',
                                  padding: '0.15rem 0.35rem',
                                }}
                                onClick={() => {
                                  if (window.confirm(`Remove package size "${extra.name || `#${idx + 2}`}"?`)) {
                                    handleRemovePackageSize(idx);
                                  }
                                }}
                                title="Remove this package size"
                              >
                                🗑 Remove
                              </button>
                            </div>
                          </div>

                          <div className="form-group" style={{ marginBottom: '0.65rem' }}>
                            <label className="field-label" style={{ fontSize: '0.75rem' }}>
                              Size Name *
                            </label>
                            <input
                              type="text"
                              className="text-input text-input--sm"
                              placeholder="e.g. 2 L, 5 L, or 1 kg"
                              value={extra.name}
                              onChange={(e) => handleUpdateAdditionalVariant(idx, 'name', e.target.value)}
                            />
                            <div className="size-chips-row" style={{ marginTop: '0.35rem' }}>
                              {['100 ml', '250 ml', '500 ml', '1 L', '2 L', '5 L', '1 kg', '2 kg', '5 kg', '15 kg Tin'].map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  className={`size-chip ${extra.name === s ? 'size-chip--active' : ''}`}
                                  onClick={() => handleUpdateAdditionalVariant(idx, 'name', s)}
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                            {fieldErrors[`additionalVariantName_${idx}`] && (
                              <span className="field-error-msg" style={{ fontSize: '0.75rem' }}>
                                {fieldErrors[`additionalVariantName_${idx}`]}
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <div>
                              <label className="field-label" style={{ fontSize: '0.75rem' }}>
                                Selling Price (₹) *
                              </label>
                              <input
                                type="number"
                                min="1"
                                className="text-input text-input--sm"
                                placeholder="e.g. 680"
                                value={extra.sellingPrice}
                                onChange={(e) => handleUpdateAdditionalVariant(idx, 'sellingPrice', e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="field-label" style={{ fontSize: '0.75rem' }}>
                                MRP (₹) (Optional)
                              </label>
                              <input
                                type="number"
                                min="1"
                                className="text-input text-input--sm"
                                placeholder="e.g. 800"
                                value={extra.mrp}
                                onChange={(e) => handleUpdateAdditionalVariant(idx, 'mrp', e.target.value)}
                              />
                            </div>
                          </div>

                          {fieldErrors[`additionalVariantPrice_${idx}`] && (
                            <span className="field-error-msg" style={{ fontSize: '0.75rem', display: 'block', marginBottom: '0.5rem' }}>
                              {fieldErrors[`additionalVariantPrice_${idx}`]}
                            </span>
                          )}

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.5rem', alignItems: 'center', marginBottom: '0.75rem' }}>
                            <div>
                              <label className="field-label" style={{ fontSize: '0.75rem' }}>
                                Stock Units *
                              </label>
                              <input
                                type="number"
                                min="0"
                                className="text-input text-input--sm"
                                placeholder="50"
                                value={extra.stockQuantity}
                                onChange={(e) => handleUpdateAdditionalVariant(idx, 'stockQuantity', e.target.value)}
                              />
                            </div>
                            <div style={{ paddingTop: '1rem', fontSize: '0.75rem' }}>
                              <span style={{
                                fontWeight: 700,
                                color: exStockNum > 10 ? '#15803d' : exStockNum > 0 ? '#b45309' : '#dc2626'
                              }}>
                                {exStockNum > 10 ? `● In Stock (${exStockNum})` : exStockNum > 0 ? `● Low Stock (${exStockNum})` : '● Out of Stock (0)'}
                              </span>
                            </div>
                          </div>

                          {/* Size-Specific Container Image Uploader */}
                          <div style={{ backgroundColor: '#FAF8F4', borderRadius: '0.5rem', padding: '0.75rem', border: '1px solid #E8DFD1' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.25rem', marginBottom: '0.5rem' }}>
                              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#073327' }}>
                                Size-Specific Container Photo
                              </span>
                              <span style={{ fontSize: '0.65rem', color: '#7C7267' }}>
                                Shown when this size is chosen
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                              {extra.imageUrl ? (
                                <div style={{ position: 'relative', width: '52px', height: '52px', borderRadius: '0.5rem', overflow: 'hidden', border: '1px solid #E8DFD1', flexShrink: 0, backgroundColor: '#FFFFFF' }}>
                                  <img src={extra.imageUrl} alt={`${extra.name} preview`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSizeImage(idx)}
                                    title="Remove image"
                                    style={{
                                      position: 'absolute',
                                      top: 2,
                                      right: 2,
                                      background: 'rgba(7, 51, 39, 0.75)',
                                      color: '#fff',
                                      border: 'none',
                                      borderRadius: '50%',
                                      width: '16px',
                                      height: '16px',
                                      fontSize: '10px',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    ✕
                                  </button>
                                </div>
                              ) : (
                                <div style={{ width: '52px', height: '52px', borderRadius: '0.5rem', border: '1.5px dashed #D6CBB8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', color: '#7C7267', flexShrink: 0, backgroundColor: '#FFFFFF' }}>
                                  📷
                                </div>
                              )}

                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', flex: '1 1 160px' }}>
                                <label style={{ cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700, color: '#073327', border: '1px solid #073327', padding: '0.3rem 0.6rem', borderRadius: '0.375rem', background: '#FFFFFF', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', whiteSpace: 'nowrap' }}>
                                  Upload Size Image
                                  <input
                                    type="file"
                                    accept="image/png, image/jpeg, image/webp"
                                    style={{ display: 'none' }}
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) void handleUploadSizeImage(idx, f);
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                                {images.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setActiveGalleryPicker(idx)}
                                    style={{ fontSize: '0.75rem', fontWeight: 600, color: '#073327', border: '1px solid #E8DFD1', padding: '0.3rem 0.6rem', borderRadius: '0.375rem', background: '#FAF8F4', cursor: 'pointer', whiteSpace: 'nowrap' }}
                                  >
                                    Pick from Gallery
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>

            {/* ── SECTION G: Available Stock ── */}
            <Card padding="md" className="editor-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <h3 className="side-card-title" style={{ margin: 0 }}>📊 Stock &amp; Availability</h3>
              </div>
              <p className="side-card-desc">
                Primary package size stock. Customers will see "Only a few left" when units drop below your threshold.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="input-stock" className="field-label">
                    Available Stock *
                  </label>
                  <input
                    id="input-stock"
                    type="number"
                    min="0"
                    className={`text-input ${fieldErrors.stock ? 'input--error' : ''}`}
                    value={stockQuantity}
                    onChange={(e) => {
                      setStockQuantity(e.target.value);
                      setIsDirty(true);
                    }}
                    required
                  />
                  {fieldErrors.stock && <span className="field-error-msg">{fieldErrors.stock}</span>}
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="input-threshold" className="field-label">
                    Low-Stock Alert Threshold
                  </label>
                  <input
                    id="input-threshold"
                    type="number"
                    min="1"
                    className="text-input"
                    value={lowStockThreshold}
                    onChange={(e) => {
                      setLowStockThreshold(e.target.value);
                      setIsDirty(true);
                    }}
                  />
                </div>
              </div>

              {/* Stock status indicator */}
              <div style={{
                marginTop: '0.5rem',
                padding: '0.55rem 0.75rem',
                borderRadius: '0.5rem',
                backgroundColor: parseInt(stockQuantity, 10) > parseInt(lowStockThreshold, 10) ? '#EBF5EE' : parseInt(stockQuantity, 10) > 0 ? '#FEF3C7' : '#FEE2E2',
                border: `1px solid ${parseInt(stockQuantity, 10) > parseInt(lowStockThreshold, 10) ? '#B8DEC8' : parseInt(stockQuantity, 10) > 0 ? '#FCD34D' : '#FCA5A5'}`,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.775rem',
                fontWeight: 600,
                color: parseInt(stockQuantity, 10) > parseInt(lowStockThreshold, 10) ? '#0F5132' : parseInt(stockQuantity, 10) > 0 ? '#92400E' : '#991B1B',
              }}>
                <span>
                  {parseInt(stockQuantity, 10) > parseInt(lowStockThreshold, 10) ? '🟢 Healthy Stock' : parseInt(stockQuantity, 10) > 0 ? '⚠️ Low Stock Warning' : '🔴 Out of Stock'}
                </span>
                <span style={{ opacity: 0.85, fontSize: '0.72rem' }}>
                  ({stockQuantity || 0} units available)
                </span>
              </div>
            </Card>

            {/* ── SECTION I: Advanced Details (Optional) ── */}
            <Card padding="md" className="editor-card">
              <button
                type="button"
                className="toggle-advanced-btn"
                onClick={() => setShowAdvanced((s) => !s)}
              >
                <span>⚙ Advanced Details (Optional)</span>
                <span>{showAdvanced ? '▲ Hide' : '▼ Expand'}</span>
              </button>

              {showAdvanced && (
                <div className="advanced-fields-box">
                  <div className="form-group">
                    <label htmlFor="input-brand" className="field-label">
                      Brand Name
                    </label>
                    <input
                      id="input-brand"
                      type="text"
                      className="text-input text-input--sm"
                      value={brand}
                      onChange={(e) => {
                        setBrand(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="e.g. Sri Krishna Swacch Aaharam"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="input-sku" className="field-label">
                      Custom SKU Code
                    </label>
                    <input
                      id="input-sku"
                      type="text"
                      className="text-input text-input--sm"
                      value={customSku}
                      onChange={(e) => {
                        setCustomSku(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="e.g. VISH-ALM-500G (auto-generated if empty)"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="input-slug" className="field-label">
                      URL Slug
                    </label>
                    <input
                      id="input-slug"
                      type="text"
                      className="text-input text-input--sm"
                      value={customSlug}
                      onChange={(e) => {
                        setCustomSlug(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="e.g. ground-almonds"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-status" className="field-label">
                      Product Status
                    </label>
                    <select
                      id="edit-status"
                      className="select-input select-input--sm"
                      value={productStatus}
                      onChange={(e) => {
                        setProductStatus(e.target.value as any);
                        setIsDirty(true);
                      }}
                    >
                      <option value="DRAFT">DRAFT (Hidden from Storefront)</option>
                      <option value="ACTIVE">ACTIVE (Published on Storefront)</option>
                      <option value="ARCHIVED">ARCHIVED (Discontinued)</option>
                    </select>
                  </div>
                </div>
              )}
            </Card>

            {/* Quick Actions Panel */}
            <div className="side-actions-sticky">
              <Button
                variant="primary"
                size="lg"
                id="sidebar-publish-btn"
                style={{ width: '100%', marginBottom: '0.75rem' }}
                onClick={() => void handleSave('ACTIVE')}
                disabled={saving}
              >
                {saving && productStatus === 'ACTIVE' ? 'Publishing...' : '🚀 Publish Product'}
              </Button>

              <button
                type="button"
                className="btn-secondary-full"
                onClick={() => void handleSave('DRAFT')}
                disabled={saving}
              >
                {saving && productStatus === 'DRAFT' ? 'Saving...' : '💾 Save as Draft'}
              </button>

              <button
                type="button"
                className="btn-outline-full"
                onClick={handleDiscardChanges}
              >
                Discard / Cancel
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* ── Product Preview Modal ── */}
      {showPreviewModal && (
        <div className="preview-modal-backdrop" onClick={() => setShowPreviewModal(false)}>
          <div className="preview-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="preview-modal-header">
              <h3>Storefront Live Preview</h3>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setShowPreviewModal(false)}
              >
                ✕
              </button>
            </div>

            <div className="preview-modal-body">
              {/* Product Card Preview */}
              <div className="preview-section">
                <h4>Customer Product Card (Catalog View):</h4>
                <div className="mock-catalog-card">
                  <div className="mock-card-img">
                    {images[0] ? (
                      <img src={images[0].url} alt={name} />
                    ) : (
                      <div className="mock-placeholder"><VishkaraaBrandMark size={32} /></div>
                    )}
                    {numMrp > numSellingPrice && (
                      <span className="mock-discount-badge">{discountPct}% OFF</span>
                    )}
                  </div>
                  <div className="mock-card-info">
                    <span className="mock-brand">{brand}</span>
                    <h5 className="mock-title">{name || 'Product Title'}</h5>
                    <span className="mock-size">{packageSize}</span>
                    <div className="mock-price-row">
                      <span className="mock-selling-price">₹{numSellingPrice.toLocaleString('en-IN')}</span>
                      {numMrp > numSellingPrice && (
                        <span className="mock-mrp">₹{numMrp.toLocaleString('en-IN')}</span>
                      )}
                    </div>
                    {parseInt(stockQuantity, 10) <= parseInt(lowStockThreshold, 10) && (
                      <span className="mock-low-stock">⚡ Only a few left in stock</span>
                    )}
                    <button type="button" className="mock-add-btn">
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>

              {/* Product Detail Preview */}
              <div className="preview-section">
                <h4>Product Detail Page Information:</h4>
                <div className="mock-pdp-box">
                  <h3>{name || 'Product Title'}</h3>
                  <div className="mock-pdp-price">
                    <span className="mock-selling-price" style={{ fontSize: '1.5rem' }}>
                      ₹{numSellingPrice.toLocaleString('en-IN')}
                    </span>
                    {numMrp > numSellingPrice && (
                      <span className="mock-mrp">₹{numMrp.toLocaleString('en-IN')}</span>
                    )}
                    {discountPct > 0 && (
                      <span className="discount-pill">{discountPct}% OFF</span>
                    )}
                  </div>

                  {parseInt(stockQuantity, 10) <= parseInt(lowStockThreshold, 10) && (
                    <div className="mock-low-stock-banner">⚡ Only a few left in stock</div>
                  )}

                  {description && (
                    <div className="mock-pdp-desc">
                      <strong>About this product:</strong>
                      <p>{description}</p>
                    </div>
                  )}

                  {usesAndFeatures.length > 0 && (
                    <div className="mock-pdp-uses">
                      <strong>Uses & Features:</strong>
                      <ul>
                        {usesAndFeatures.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="preview-modal-footer">
              <Button variant="primary" onClick={() => setShowPreviewModal(false)}>
                Back to Editing
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Gallery Picker Modal ── */}
      {activeGalleryPicker !== null && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(7, 51, 39, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
          onClick={() => setActiveGalleryPicker(null)}
        >
          <div
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              border: '1px solid #E8DFD1',
              borderRadius: '1rem',
              padding: '1.5rem',
              maxWidth: '520px',
              width: '100%',
              boxShadow: '0 20px 40px rgba(7, 51, 39, 0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#073327', fontFamily: 'serif', fontWeight: 800 }}>
                Select Image from Common Gallery
              </h3>
              <button
                type="button"
                onClick={() => setActiveGalleryPicker(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#7C7267' }}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#7C7267', marginBottom: '1rem', lineHeight: '1.4' }}>
              Choose a photo from your common gallery to display when customers select this package size.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', maxHeight: '300px', overflowY: 'auto', padding: '0.25rem' }}>
              {images.map((img, i) => (
                <div
                  key={i}
                  onClick={() => handleSelectFromGallery(activeGalleryPicker, img.url)}
                  style={{
                    height: '80px',
                    borderRadius: '0.5rem',
                    overflow: 'hidden',
                    border: '2px solid #E8DFD1',
                    backgroundColor: '#FFFFFF',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#073327')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#E8DFD1')}
                >
                  <img src={img.url} alt={`Gallery ${i}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Component Styles ── */}
      <style>{`
        .admin-product-editor-page {
          min-height: 100vh;
          background: #FAF8F4;
          padding-bottom: 5rem;
          font-family: var(--font-family-sans, system-ui, sans-serif);
          color: #2A2521;
        }

        .editor-top-bar {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border-bottom: 1px solid #E8DFD1;
          padding: 1.5rem 1rem;
          position: sticky;
          top: 0;
          z-index: 40;
          box-shadow: 0 2px 8px rgba(7, 51, 39, 0.04);
        }

        .top-nav-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
        }

        .back-link {
          font-size: 0.875rem;
          color: #073327;
          text-decoration: none;
          font-weight: 700;
          transition: color 0.15s ease;
        }
        .back-link:hover {
          color: #C48B28;
          text-decoration: underline;
        }

        .status-indicator {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .status-badge-pill {
          padding: 0.3rem 0.85rem;
          border-radius: 9999px;
          font-size: 0.75rem;
          font-weight: 700;
        }
        .status--active {
          background: #EBF5EE;
          color: #0F5132;
          border: 1px solid #B8DEC8;
        }
        .status--draft {
          background: #FBF5E8;
          color: #9A6A15;
          border: 1px solid #F1E3CD;
        }
        .status--archived {
          background: #F4EFEA;
          color: #7C7267;
          border: 1px solid #E8DFD1;
        }

        .unsaved-dot {
          font-size: 0.75rem;
          font-weight: 700;
          color: #8A2525;
        }

        .header-main-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .editor-title {
          font-size: 1.75rem;
          font-weight: 800;
          margin: 0 0 0.25rem 0;
          font-family: var(--font-family-display, serif);
          color: #073327;
        }

        .editor-subtitle {
          font-size: 0.875rem;
          color: #7C7267;
          margin: 0;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex-wrap: wrap;
        }

        .btn-secondary-action {
          padding: 0.6rem 1.15rem;
          border: 1px solid #E8DFD1;
          background: #FAF8F4;
          border-radius: 0.5rem;
          font-size: 0.875rem;
          font-weight: 700;
          color: #073327;
          cursor: pointer;
          transition: all 0.15s ease;
          box-shadow: 0 1px 3px rgba(7, 51, 39, 0.03);
        }
        .btn-secondary-action:hover {
          background: #FAF0DC;
          border-color: #C48B28;
          color: #073327;
        }

        .editor-body {
          padding: 2rem 1rem;
        }

        .alert-banner {
          padding: 0.85rem 1.25rem;
          border-radius: 0.625rem;
          font-size: 0.875rem;
          margin-bottom: 1.5rem;
          font-weight: 600;
        }
        .alert--success {
          background: #EBF5EE;
          color: #0F5132;
          border: 1px solid #B8DEC8;
        }
        .alert--error {
          background: #FBECEB;
          color: #8A2525;
          border: 1px solid #F1BCB9;
        }

        .editor-layout-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(360px, 440px);
          gap: 1.75rem;
          align-items: start;
        }

        @media (max-width: 1080px) {
          .editor-layout-grid {
            grid-template-columns: 1fr;
            gap: 1.5rem;
          }
        }

        @media (max-width: 640px) {
          .header-main-row {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 0.75rem !important;
          }
          .header-actions {
            display: grid !important;
            grid-template-columns: 1fr 1fr 1.2fr !important;
            gap: 0.35rem !important;
            width: 100% !important;
          }
          .header-actions .btn-secondary-action,
          .header-actions button {
            padding: 0.45rem 0.25rem !important;
            font-size: 0.76rem !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            text-align: center !important;
            justify-content: center !important;
            border-radius: 8px !important;
            min-height: 38px !important;
          }
          .editor-title {
            font-size: 1.35rem !important;
          }
          .editor-subtitle {
            font-size: 0.8rem !important;
          }
          .editor-body {
            padding: 1rem 0.5rem !important;
          }
          .editor-card {
            padding: 1rem 0.75rem !important;
            border-radius: 12px !important;
          }
          .gallery-preview-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 0.5rem !important;
          }
        }

        .editor-main-col {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
          min-width: 0;
          width: 100%;
          box-sizing: border-box;
        }

        .editor-side-col {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
          min-width: 0;
          width: 100%;
          box-sizing: border-box;
        }

        .btn-add-size-pill,
        .btn-add-quick {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: #073327;
          color: #FFFFFF;
          border: 1px solid #073327;
          border-radius: 9999px;
          padding: 0.35rem 0.85rem;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          box-shadow: 0 2px 4px rgba(7, 51, 39, 0.15);
          transition: all 0.15s ease;
        }
        .btn-add-size-pill:hover,
        .btn-add-quick:hover {
          background: #0D4E3A;
          border-color: #0D4E3A;
          transform: translateY(-1px);
          box-shadow: 0 3px 6px rgba(7, 51, 39, 0.2);
        }

        .editor-card {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border: 1px solid #E8DFD1;
          border-radius: 1rem;
          box-shadow: 0 4px 16px rgba(7, 51, 39, 0.04);
          position: relative;
          box-sizing: border-box;
          max-width: 100%;
        }

        .section-head {
          display: flex;
          align-items: flex-start;
          gap: 0.85rem;
          margin-bottom: 1.25rem;
          border-bottom: 1px solid #E8DFD1;
          padding-bottom: 1rem;
        }

        .step-badge {
          background: linear-gradient(135deg, #073327 0%, #0D4E3A 100%);
          color: #FFFFFF;
          border: none;
          font-weight: 800;
          font-size: 0.85rem;
          width: 28px;
          height: 28px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 9999px;
          flex-shrink: 0;
          box-shadow: 0 2px 4px rgba(7, 51, 39, 0.15);
        }

        .section-title {
          font-size: 1.15rem;
          font-weight: 800;
          margin: 0 0 0.25rem 0;
          color: #073327;
          font-family: serif;
        }

        .section-desc {
          font-size: 0.85rem;
          color: #7C7267;
          margin: 0;
          line-height: 1.45;
        }

        .form-group {
          margin-bottom: 1.25rem;
        }

        .field-label {
          display: block;
          font-size: 0.875rem;
          font-weight: 700;
          color: #5C554D;
          margin-bottom: 0.35rem;
        }

        .field-label-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.35rem;
        }

        .link-btn {
          background: none;
          border: none;
          color: #073327;
          font-size: 0.775rem;
          font-weight: 700;
          cursor: pointer;
          padding: 0;
          transition: color 0.15s ease;
        }
        .link-btn:hover {
          color: #C48B28;
          text-decoration: underline;
        }

        .text-input, .select-input, .textarea-input {
          width: 100%;
          padding: 0.65rem 0.85rem;
          border: 1px solid #E8DFD1;
          border-radius: 0.5rem;
          font-size: 0.925rem;
          background: #FFFFFF;
          box-sizing: border-box;
          color: #2A2521;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .text-input:focus, .select-input:focus, .textarea-input:focus {
          outline: none;
          border-color: #073327;
          box-shadow: 0 0 0 3px rgba(7, 51, 39, 0.1);
        }

        .text-input--sm, .select-input--sm {
          padding: 0.45rem 0.65rem;
          font-size: 0.85rem;
        }

        .input--error {
          border-color: #F1BCB9 !important;
          background: #FBECEB !important;
        }

        .field-error-msg {
          display: block;
          font-size: 0.75rem;
          color: #8A2525;
          font-weight: 700;
          margin-top: 0.35rem;
        }

        .field-example, .field-hint {
          display: block;
          font-size: 0.75rem;
          color: #7C7267;
          margin-top: 0.35rem;
        }

        .grid-2-col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.25rem;
        }
        @media (max-width: 640px) {
          .grid-2-col {
            grid-template-columns: 1fr;
          }
        }

        .currency-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .currency-symbol {
          position: absolute;
          left: 0.75rem;
          font-weight: 700;
          color: #7C7267;
        }
        .currency-input-wrap .text-input {
          padding-left: 1.75rem;
        }

        .inline-add-box {
          display: flex;
          gap: 0.5rem;
        }
        .btn-inline-submit {
          padding: 0.45rem 0.85rem;
          background: linear-gradient(135deg, #073327 0%, #0D4E3A 100%);
          color: #ffffff;
          border: none;
          border-radius: 0.5rem;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 1px 3px rgba(7, 51, 39, 0.1);
        }

        /* Gallery Grid */
        .gallery-preview-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        .gallery-empty-state {
          grid-column: 1 / -1;
          padding: 2.5rem 1rem;
          border: 2px dashed #E8DFD1;
          border-radius: 0.75rem;
          text-align: center;
          color: #7C7267;
          background: #FAF8F4;
        }

        .image-preview-card {
          border: 1px solid #E8DFD1;
          border-radius: 0.625rem;
          overflow: hidden;
          background: #ffffff;
          box-shadow: 0 1px 3px rgba(7, 51, 39, 0.03);
          position: relative;
        }
        .image--primary {
          border: 2px solid #073327;
        }

        .image-thumb-wrap {
          height: 120px;
          position: relative;
          background: #FAF8F4;
        }
        .image-thumb-wrap img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .primary-tag {
          position: absolute;
          top: 0.35rem;
          left: 0.35rem;
          background: #073327;
          color: #ffffff;
          font-size: 0.65rem;
          font-weight: 700;
          padding: 0.15rem 0.45rem;
          border-radius: 0.25rem;
        }

        .order-tag {
          position: absolute;
          bottom: 0.35rem;
          right: 0.35rem;
          background: rgba(7, 51, 39, 0.7);
          color: #ffffff;
          font-size: 0.65rem;
          font-weight: 700;
          padding: 0.1rem 0.35rem;
          border-radius: 0.25rem;
        }

        .image-card-controls {
          padding: 0.45rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: #FAF8F4;
          border-top: 1px solid #E8DFD1;
        }

        .btn-card-action {
          background: none;
          border: none;
          color: #073327;
          font-size: 0.7rem;
          font-weight: 700;
          cursor: pointer;
          padding: 0.15rem;
        }

        .reorder-btns {
          display: flex;
          gap: 0.2rem;
        }
        .btn-mini-arrow {
          background: #ffffff;
          border: 1px solid #E8DFD1;
          border-radius: 0.25rem;
          font-size: 0.7rem;
          padding: 0.1rem 0.35rem;
          cursor: pointer;
          color: #5C554D;
        }
        .btn-mini-arrow:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }

        .btn-card-delete {
          background: none;
          border: none;
          color: #8A2525;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
        }

        .image-add-bar {
          background: #FAF8F4;
          padding: 1.25rem;
          border-radius: 0.625rem;
          border: 1px solid #E8DFD1;
        }

        .url-input-wrap {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }
        .url-input-wrap .text-input {
          flex: 1;
          min-width: 200px;
        }

        .btn-add-image {
          padding: 0.55rem 1.15rem;
          background: linear-gradient(135deg, #073327 0%, #0D4E3A 100%);
          color: #ffffff;
          border: none;
          border-radius: 0.5rem;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 1px 3px rgba(7, 51, 39, 0.1);
        }

        .file-upload-divider {
          text-align: center;
          margin: 0.85rem 0;
          font-size: 0.75rem;
          color: #7C7267;
          position: relative;
        }

        .image-notice-box {
          margin-top: 0.85rem;
          padding: 0.65rem 0.85rem;
          background: #EDF4F8;
          border: 1px solid #C4DDE9;
          color: #15465E;
          border-radius: 0.5rem;
          font-size: 0.775rem;
          line-height: 1.4;
        }

        /* Pricing summary */
        .pricing-summary-card {
          margin-top: 1rem;
          padding: 0.85rem 1.25rem;
          background: #FAF8F4;
          border: 1px solid #E8DFD1;
          border-radius: 0.625rem;
          display: flex;
          align-items: center;
          gap: 1.5rem;
          flex-wrap: wrap;
        }
        .summary-col {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.875rem;
        }
        .summary-label {
          color: #5C554D;
          font-weight: 600;
        }
        .summary-val.strike {
          text-decoration: line-through;
          color: #7C7267;
        }
        .discount-pill {
          background: #EBF5EE;
          color: #0F5132;
          border: 1px solid #B8DEC8;
          font-weight: 700;
          padding: 0.15rem 0.6rem;
          border-radius: 9999px;
          font-size: 0.75rem;
        }

        /* Uses & Features */
        .add-point-row {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 0.85rem;
        }
        .btn-add-point {
          padding: 0.6rem 1.2rem;
          background: linear-gradient(135deg, #073327 0%, #0D4E3A 100%);
          color: #ffffff;
          border: none;
          border-radius: 0.5rem;
          font-weight: 700;
          font-size: 0.85rem;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 1px 3px rgba(7, 51, 39, 0.1);
        }

        .point-examples {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          flex-wrap: wrap;
          margin-bottom: 1.25rem;
          font-size: 0.75rem;
          color: #7C7267;
        }
        .tag-pill {
          background: #FAF8F4;
          border: 1px solid #E8DFD1;
          padding: 0.25rem 0.55rem;
          border-radius: 9999px;
          font-size: 0.725rem;
          cursor: pointer;
          color: #5C554D;
          font-weight: 600;
          transition: all 0.15s ease;
        }
        .tag-pill:hover {
          background: #FAF0DC;
          border-color: #C48B28;
          color: #073327;
        }

        .points-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .point-item-row {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.55rem 0.85rem;
          background: #FAF8F4;
          border: 1px solid #E8DFD1;
          border-radius: 0.5rem;
        }
        .bullet-leaf {
          font-size: 1rem;
          color: #C48B28;
        }
        .point-inline-edit {
          flex: 1;
          border: none;
          background: transparent;
          font-size: 0.875rem;
          color: #2A2521;
          outline: none;
          font-weight: 500;
        }
        .point-actions {
          display: flex;
          gap: 0.25rem;
        }
        .btn-point-mini {
          background: #ffffff;
          border: 1px solid #E8DFD1;
          border-radius: 0.25rem;
          padding: 0.15rem 0.45rem;
          font-size: 0.7rem;
          cursor: pointer;
          color: #5C554D;
        }
        .btn-point-del {
          color: #8A2525;
          font-weight: 700;
        }

        /* Sidebar Styling */
        .side-card-title {
          font-size: 1rem;
          font-weight: 800;
          margin: 0 0 0.25rem 0;
          color: #073327;
          font-family: serif;
        }
        .side-card-desc {
          font-size: 0.775rem;
          color: #7C7267;
          margin: 0 0 1rem 0;
          line-height: 1.45;
        }

        .size-chips-row {
          display: flex;
          flex-wrap: wrap;
          gap: 0.35rem;
          margin-top: 0.5rem;
        }
        .size-chip {
          padding: 0.25rem 0.55rem;
          border: 1px solid #E8DFD1;
          background: #FAF8F4;
          border-radius: 0.25rem;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          color: #5C554D;
          transition: all 0.15s ease;
        }
        .size-chip--active {
          background: #EBF5EE;
          border-color: #B8DEC8;
          color: #0F5132;
          font-weight: 700;
        }

        .toggle-advanced-btn {
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0;
          background: none;
          border: none;
          font-size: 0.875rem;
          font-weight: 700;
          color: #073327;
          cursor: pointer;
        }

        .advanced-fields-box {
          margin-top: 1rem;
          padding-top: 1rem;
          border-top: 1px solid #E8DFD1;
        }

        .side-actions-sticky {
          position: sticky;
          top: 100px;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .btn-secondary-full {
          width: 100%;
          padding: 0.65rem;
          background: #FAF8F4;
          border: 1px solid #E8DFD1;
          border-radius: 0.5rem;
          font-size: 0.875rem;
          font-weight: 700;
          color: #073327;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .btn-secondary-full:hover {
          background: #FAF0DC;
          border-color: #C48B28;
          color: #073327;
        }

        .btn-outline-full {
          width: 100%;
          padding: 0.55rem;
          background: transparent;
          border: none;
          color: #7C7267;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
        }
        .btn-outline-full:hover {
          color: #073327;
          text-decoration: underline;
        }

        /* Preview Modal */
        .preview-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(7, 51, 39, 0.45);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          padding: 1rem;
        }
        .preview-modal-content {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border: 1px solid #E8DFD1;
          border-radius: 1rem;
          max-width: 750px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 20px 40px rgba(7, 51, 39, 0.15);
        }
        .preview-modal-header {
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid #E8DFD1;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .preview-modal-header h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 800;
          color: #073327;
          font-family: serif;
        }
        .btn-modal-close {
          background: none;
          border: none;
          font-size: 1.2rem;
          cursor: pointer;
          color: #7C7267;
        }
        .preview-modal-body {
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }
        .preview-modal-footer {
          padding: 1rem 1.5rem;
          border-top: 1px solid #E8DFD1;
          display: flex;
          justify-content: flex-end;
        }

        /* Mock Storefront elements */
        .mock-catalog-card {
          width: 240px;
          border: 1px solid #E8DFD1;
          border-radius: 0.75rem;
          overflow: hidden;
          background: #ffffff;
          box-shadow: 0 4px 12px rgba(7, 51, 39, 0.05);
        }
        .mock-card-img {
          height: 180px;
          background: #FAF8F4;
          position: relative;
        }
        .mock-card-img img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .mock-placeholder {
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2.5rem;
        }
        .mock-discount-badge {
          position: absolute;
          top: 0.5rem;
          left: 0.5rem;
          background: #C48B28;
          color: #ffffff;
          font-size: 0.7rem;
          font-weight: 800;
          padding: 0.2rem 0.5rem;
          border-radius: 9999px;
        }
        .mock-card-info {
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }
        .mock-brand {
          font-size: 0.7rem;
          color: #C48B28;
          text-transform: uppercase;
          font-weight: 700;
        }
        .mock-title {
          font-size: 0.95rem;
          font-weight: 700;
          margin: 0;
          color: #073327;
        }
        .mock-size {
          font-size: 0.75rem;
          color: #5C554D;
        }
        .mock-price-row {
          display: flex;
          align-items: baseline;
          gap: 0.5rem;
          margin-top: 0.25rem;
        }
        .mock-selling-price {
          font-weight: 800;
          color: #073327;
          font-size: 1.1rem;
        }
        .mock-mrp {
          text-decoration: line-through;
          color: #7C7267;
          font-size: 0.8rem;
        }
        .mock-low-stock {
          font-size: 0.7rem;
          color: #9A6A15;
          font-weight: 700;
          margin-top: 0.25rem;
        }
        .mock-add-btn {
          margin-top: 0.75rem;
          padding: 0.45rem;
          background: linear-gradient(135deg, #073327 0%, #0D4E3A 100%);
          color: #ffffff;
          border: none;
          border-radius: 0.35rem;
          font-size: 0.8rem;
          font-weight: 700;
        }

        .mock-pdp-box {
          border: 1px solid #E8DFD1;
          padding: 1.25rem;
          border-radius: 0.75rem;
          background: #FAF8F4;
        }
        .mock-pdp-price {
          display: flex;
          align-items: baseline;
          gap: 0.75rem;
          margin: 0.5rem 0;
        }
        .mock-low-stock-banner {
          display: inline-block;
          background: #FBF5E8;
          color: #9A6A15;
          border: 1px solid #F1E3CD;
          font-weight: 700;
          padding: 0.25rem 0.75rem;
          border-radius: 9999px;
          font-size: 0.75rem;
          margin-bottom: 0.75rem;
        }
        .mock-pdp-desc, .mock-pdp-uses {
          margin-top: 0.85rem;
          font-size: 0.85rem;
          line-height: 1.5;
        }
        .mock-pdp-uses ul {
          margin: 0.35rem 0 0 1rem;
          padding: 0;
        }
      `}</style>
    </div>
  );
}
