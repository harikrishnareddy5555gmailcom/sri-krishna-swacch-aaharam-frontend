import { apiClient } from './client.js';
import type {
  StorefrontContentDto,
  StorefrontDraftDto,
} from '@vishkaraa/types';

const API_BASE: string =
  typeof import.meta.env['VITE_API_URL'] === 'string'
    ? import.meta.env['VITE_API_URL']
    : 'http://localhost:3001/api/v1';

/**
 * Fallback verified seed content when API is unreachable.
 */
export const DEFAULT_VERIFIED_CONTENT: StorefrontContentDto = {
  version: 1,
  publishedAt: new Date().toISOString(),
  publishedBy: 'system',
  announcement: {
    enabled: true,
    text: 'Traditional Wood-Pressed Chekku Extraction • Artisanal Culinary Oils • Crafted in Tamil Nadu',
    linkText: 'Learn About Our Process',
    linkUrl: '#production-process',
  },
  hero: {
    enabled: true,
    badgeText: 'Traditional Wood-Pressed Extraction • Vagai Chekku Process',
    heading: "Nature's Wisdom",
    highlightText: 'Bottled Pure.',
    description:
      'Traditional cold-pressed groundnut, coconut, sesame, and mustard oils extracted slowly in seasoned wooden chekku at ambient temperatures to retain their natural aroma and culinary character.',
    ctaText: 'Shop the Collection',
    ctaLink: '/products',
    secondaryCtaText: "See How It's Made →",
    secondaryCtaLink: '#production-process',
    imageUrl: '/hero-oil.jpg',
    imageAlt:
      'Premium cold-pressed oil in an amber glass bottle surrounded by botanical ingredients on natural linen',
  },
  categories: {
    enabled: true,
    heading: 'Browse by Category',
    subheading: 'Find exactly what you need for healthy, wholesome cooking',
    onlyAvailableOils: true,
    items: [
      {
        id: 'cat-cold-pressed-oils',
        name: 'Cold-Pressed Oils',
        teluguName: 'సాంప్రదాయ చెక్క నూనెలు',
        slug: 'cold-pressed-oils',
        badge: 'Mara Chekku',
        description: 'Wood-pressed groundnut, sesame & coconut oils.',
        imageUrl: '/hero-oil.jpg',
        iconSrc: '/icons/icon-all.png',
        themeGradient: 'linear-gradient(135deg, #FFF7E5 0%, #FCECC8 100%)',
        accentColor: '#B87814',
        badgeBg: '#FFF4DF',
      },
      {
        id: 'cat-natural-foods',
        name: 'Natural Foods',
        teluguName: 'సేంద్రియ ఆహారాలు',
        slug: 'natural-foods',
        badge: 'Farm Harvest',
        description: 'Crispy snacks, palm jaggery, healthy seeds.',
        imageUrl: '/category-natural-foods.jpg',
        iconSrc: '/icons/icon-natural-foods.png',
        themeGradient: 'linear-gradient(135deg, #EEF7F1 0%, #DAEDE0 100%)',
        accentColor: '#1E683A',
        badgeBg: '#E7F5EC',
      },
      {
        id: 'cat-native-spices',
        name: 'Native Spices',
        teluguName: 'దేశవాళీ మసాలాలు & సుగంధ ద్రవ్యాలు',
        slug: 'native-spices',
        badge: 'Stone-Ground',
        description: 'Lakadong turmeric, whole spices, country blends.',
        imageUrl: '/category-spices.jpg',
        iconSrc: '/icons/icon-spices.png',
        themeGradient: 'linear-gradient(135deg, #FFF3EB 0%, #FEDECC 100%)',
        accentColor: '#BA4616',
        badgeBg: '#FFE9DE',
      },
      {
        id: 'cat-raw-honey',
        name: 'Raw Wild Honey',
        teluguName: 'స్వచ్ఛమైన అటవీ తేనె',
        slug: 'raw-honey',
        badge: 'Forest Apiary',
        description: 'Pure unprocessed multi-flora forest honey.',
        imageUrl: '/category-honey.jpg',
        iconSrc: '/icons/icon-honey.png',
        themeGradient: 'linear-gradient(135deg, #FFF8E6 0%, #FEEBC2 100%)',
        accentColor: '#A36800',
        badgeBg: '#FFF3D4',
      },
      {
        id: 'cat-traditional-rice',
        name: 'Rice & Millets',
        teluguName: 'సాంప్రదాయ బియ్యం & చిరుధాన్యాలు',
        slug: 'traditional-rice-millets',
        badge: 'Heritage Paddy',
        description: 'Unpolished Sona Masoori & rainfed millets.',
        imageUrl: '/category-rice-millets.jpg',
        iconSrc: '/icons/icon-millets.png',
        themeGradient: 'linear-gradient(135deg, #FAF7E8 0%, #F5ECBF 100%)',
        accentColor: '#8C6712',
        badgeBg: '#FCF5D9',
      },
      {
        id: 'cat-organic-pulses',
        name: 'Organic Pulses',
        teluguName: 'సేంద్రియ దేశవాళీ పప్పులు',
        slug: 'organic-pulses',
        badge: 'Country Dals',
        description: 'Pesticide-free unpolished Toor & Moong dal.',
        imageUrl: '/category-pulses.jpg',
        iconSrc: '/icons/icon-pulses.png',
        themeGradient: 'linear-gradient(135deg, #F8F3EA 0%, #EFE1CB 100%)',
        accentColor: '#884F1F',
        badgeBg: '#F8ECE0',
      },
    ],
  },
  featured: {
    enabled: true,
    badgeText: 'Artisanal Selection',
    heading: 'Our Bestsellers',
    subheading: 'Traditional wood-pressed cold oils extracted slowly in seasoned wooden chekku',
    limit: 4,
  },
  process: {
    enabled: true,
    badgeText: 'The Traditional Craft',
    heading: 'Traditional Wood-Pressed Oils For A Reason',
    description:
      'We press slowly in seasoned Vagai wooden chekku at gentle RPMs at ambient room temperatures.',
    cardTitle: 'Cold-pressed at gentle RPMs.',
    cardDescription:
      'Our slow wooden chekku operates at ambient temperatures, retaining the natural aroma, color, and culinary characteristics of the whole seeds.',
    temperatureNote: 'Wood Chekku Ambient Process: slow rotation without artificial heating',
    imageUrl: '/chekku-press.jpg',
    steps: [
      {
        step: '01',
        title: 'Seed Sourcing',
        desc: 'Whole groundnuts, dried coconut copra, and sesame seeds selected for processing.',
      },
      {
        step: '02',
        title: 'Preparation & Moisture Check',
        desc: 'Seeds are cleaned, graded, and inspected for balanced moisture levels before crushing.',
      },
      {
        step: '03',
        title: 'Wooden Chekku Press',
        desc: 'Crushed slowly in seasoned Vagai timber mortars at low RPMs at ambient room temperature.',
      },
      {
        step: '04',
        title: 'Cotton Cloth Settling',
        desc: 'Allowed to settle naturally in holding containers and filtered through clean cotton cloth.',
      },
    ],
  },
  story: {
    enabled: true,
    tag: 'Our Story',
    heading: 'Sri Krishna Swacch Aaharam',
    paragraphs: [
      'At Sri Krishna Swacch Aaharam, we offer pure cold pressed cooking oils and wholesome natural foods from Macherla.',
      'Serving our community since 2019, our oils are extracted using traditional wooden chekku at ambient temperatures, retaining their authentic aroma and natural taste.',
    ],
    ctaText: 'Explore the Collection',
    ctaLink: '/products',
    imageUrl: '/hero-natural-foods.jpg',
  },
  faqs: {
    enabled: true,
    badgeText: 'Clear Answers',
    heading: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'What is wood-pressed (cold-pressed) oil?',
        a: 'Wood-pressed oil is extracted by crushing whole seeds in a traditional wooden mortar and pestle (chekku) at ambient temperatures, retaining the natural aroma and characteristic flavor of the seeds.',
      },
      {
        q: 'Which oil varieties are currently offered?',
        a: 'We currently offer traditional cold-pressed groundnut, coconut, sesame, and other wholesome culinary oils.',
      },
      {
        q: 'What gives wood-pressed oil its distinct aroma and flavor?',
        a: 'Slow wood-pressing at ambient temperatures allows the oil to retain the natural aroma, color, and culinary nuances of the whole seed.',
      },
      {
        q: 'How should cold-pressed oils be stored?',
        a: 'Store bottles tightly closed in a cool, dry place away from direct sunlight and heat sources. Close the lid firmly after each use.',
      },
    ],
  },
  trust: {
    enabled: true,
    items: [
      { title: 'Free Shipping', sub: 'Standard dispatch; free shipping terms apply per store policy' },
      { title: 'Secure Packaging', sub: 'Tamper-evident food-grade containers' },
      { title: 'Return Assistance', sub: 'Subject to policy verification & sealed condition' },
      { title: 'Wood Chekku Method', sub: 'Extracted slowly in seasoned wooden mortars' },
    ],
  },
  finalCta: {
    enabled: true,
    heading: 'Ready to taste the difference?',
    description:
      'Browse our collection of wood-pressed oils extracted using time-honored artisanal methods.',
    primaryBtnText: 'Browse Catalog',
    primaryBtnLink: '/products',
    secondaryBtnText: 'Create Account',
    secondaryBtnLink: '/register',
  },
  policies: {
    shippingDelivery: {
      title: 'Shipping & Delivery Policy',
      slug: 'shipping-delivery',
      isPublished: true,
      lastUpdated: new Date().toISOString(),
      content:
        'Orders are dispatched within 24 to 48 business hours from our facility. We partner with reliable courier services to ensure prompt delivery across India. Standard delivery timeline is 3-6 business days depending on location. Complimentary delivery is available for orders exceeding ₹999.',
    },
    returns: {
      title: 'Returns Policy',
      slug: 'returns',
      isPublished: true,
      lastUpdated: new Date().toISOString(),
      content:
        'Due to the perishable and consumable nature of edible oils, items are eligible for return or replacement strictly in cases of transit damage, packaging defect, leakage upon arrival, or incorrect item dispatch. Customers must report damage within 48 hours of delivery with photographic evidence.',
    },
    refunds: {
      title: 'Refund Policy',
      slug: 'refunds',
      isPublished: true,
      lastUpdated: new Date().toISOString(),
      content:
        'Approved refunds are initiated through our payment gateway back to the original payment source within 5-7 business working days after operational inspection and approval. Cash on delivery refunds are processed via secure bank NEFT/UPI transfer.',
    },
    cancellations: {
      title: 'Order Cancellation Policy',
      slug: 'cancellations',
      isPublished: true,
      lastUpdated: new Date().toISOString(),
      content:
        'Orders can be cancelled before dispatch directly from your account order dashboard. Once dispatched with an active courier tracking number, orders cannot be cancelled mid-transit and will follow standard return/refusal procedures.',
    },
    terms: {
      title: 'Terms & Conditions',
      slug: 'terms',
      isPublished: true,
      lastUpdated: new Date().toISOString(),
      content:
        'By browsing, accessing, or placing an order on Sri Krishna Swacch Aaharam, you agree to comply with our terms of service, payment agreements, and acceptable use guidelines. All product descriptions and pricing are subject to confirmation at time of order checkout.',
    },
    privacy: {
      title: 'Privacy Policy',
      slug: 'privacy',
      isPublished: true,
      lastUpdated: new Date().toISOString(),
      content:
        'Sri Krishna Swacch Aaharam is committed to protecting your personal data. We collect customer shipping address, phone number, and email strictly for order fulfillment, invoice generation, delivery updates, and support communication. We never sell customer information.',
    },
  },
};

/**
 * Public: Fetch active published storefront content with graceful offline fallback.
 */
export async function getPublicStorefrontContent(): Promise<StorefrontContentDto> {
  try {
    const res = await fetch(`${API_BASE}/content/storefront`, {
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) {
      return DEFAULT_VERIFIED_CONTENT;
    }
    const json = (await res.json()) as { success?: boolean; data?: StorefrontContentDto };
    if (json?.data) {
      return json.data;
    }
    return DEFAULT_VERIFIED_CONTENT;
  } catch {
    return DEFAULT_VERIFIED_CONTENT;
  }
}

/**
 * Admin: Fetch storefront draft, published version, and audit metadata.
 */
export async function getAdminContent(): Promise<StorefrontDraftDto> {
  const res = await apiClient.get<StorefrontDraftDto>('/admin/content');
  return res.data;
}

/**
 * Admin: Save a modified storefront draft.
 */
export async function saveAdminDraft(draft: StorefrontContentDto): Promise<StorefrontDraftDto> {
  const res = await apiClient.put<StorefrontDraftDto>('/admin/content/draft', draft);
  return res.data;
}

/**
 * Admin: Publish the draft content to production storefront.
 */
export async function publishAdminDraft(): Promise<StorefrontDraftDto> {
  const res = await apiClient.post<StorefrontDraftDto>('/admin/content/publish');
  return res.data;
}

/**
 * Admin: Revert draft to currently published state.
 */
export async function revertAdminDraft(): Promise<StorefrontDraftDto> {
  const res = await apiClient.post<StorefrontDraftDto>('/admin/content/revert');
  return res.data;
}
