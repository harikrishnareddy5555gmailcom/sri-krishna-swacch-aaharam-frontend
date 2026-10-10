import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { HeroBanner } from './home/HeroBanner.js';
import { StoryCategoryBar } from './home/StoryCategoryBar.js';
import { CategoryShowcase } from './home/CategoryShowcase.js';
import { FeaturedProductCarousel, type CarouselProduct } from './home/FeaturedProductCarousel.js';
import { ProductionStory } from './home/ProductionStory.js';
import { WhyVishkaraa } from './home/WhyVishkaraa.js';
import { AdditionalCollection } from './home/AdditionalCollection.js';
import { FaqSection } from './home/FaqSection.js';
import { FinalCtaSection } from './home/FinalCtaSection.js';
import { getPublicProducts } from '../api/catalog.js';
import { getPublicStorefrontContent, DEFAULT_VERIFIED_CONTENT } from '../api/content.js';
import type { StorefrontContentDto } from '@vishkaraa/types';

/* ─── Real product fallback based on actual catalog ──────── */
const STATIC_FEATURED: CarouselProduct[] = [
  {
    id: '1',
    name: 'Sesame Oil',
    slug: 'sesame-oil',
    tagline: 'Traditional wood-pressed sesame gingelly oil from Macherla.',
    price: 450,
    unit: '1L',
    imageUrl: '/category-sesame.jpg',
  },
  {
    id: '2',
    name: 'Coconut Oil',
    slug: 'coconut-oil',
    tagline: 'Pure wood-pressed coconut oil extracted from sun-dried copra.',
    price: 380,
    unit: '1L',
    imageUrl: '/hero-natural-foods.jpg',
  },
  {
    id: '3',
    name: 'Groundnut Oil',
    slug: 'groundnut-oil',
    tagline: 'Pure wood-pressed groundnut oil with authentic natural aroma.',
    price: 320,
    unit: '1L',
    imageUrl: '/category-groundnut.jpg',
  },
];

/* ─── Main HomePage Component ────────────────────────────────────────────── */
export default function HomePage(): React.ReactElement {
  const location = useLocation();
  const [content, setContent] = useState<StorefrontContentDto>(DEFAULT_VERIFIED_CONTENT);
  const [featuredProducts, setFeaturedProducts] = useState<CarouselProduct[]>(STATIC_FEATURED);

  useEffect(() => {
    if (location.hash) {
      const elementId = location.hash.replace('#', '');
      const timer = setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [location.hash]);

  useEffect(() => {
    let mounted = true;

    // Fetch dynamic published storefront configuration
    getPublicStorefrontContent()
      .then((res) => {
        if (mounted && res) {
          setContent(res);
        }
      })
      .catch(() => {
        // graceful fallback to DEFAULT_VERIFIED_CONTENT
      });

    // Fetch live catalog products
    getPublicProducts({ limit: 8 })
      .then((res) => {
        if (mounted && res?.data && res.data.length > 0) {
          const mapped: CarouselProduct[] = res.data.map((item) => {
            const productObj: CarouselProduct = {
              id: item.id,
              name: item.name,
              slug: item.slug,
              tagline: item.shortDescription ?? '',
              price: item.fromPrice != null ? Math.round(item.fromPrice / 100) : 0,
              unit: '500ml',
              variantId: item.id,
            };
            if (item.fromCompareAtPrice != null) {
              productObj.compareAtPrice = Math.round(item.fromCompareAtPrice / 100);
            }
            const sLower = item.slug.toLowerCase();
            if (sLower.includes('ground') || sLower.includes('peanut')) {
              productObj.imageUrl = '/category-groundnut.jpg';
            } else if (sLower.includes('sesame') || sLower.includes('gingelly')) {
              productObj.imageUrl = '/category-sesame.jpg';
            } else if (sLower.includes('coconut')) {
              productObj.imageUrl = '/hero-natural-foods.jpg';
            } else if (item.primaryImage?.url) {
              productObj.imageUrl = item.primaryImage.url;
            } else {
              productObj.imageUrl = '/hero-oil.jpg';
            }
            return productObj;
          });
          setFeaturedProducts(mapped);
        }
      })
      .catch(() => {
        // graceful fallback to STATIC_FEATURED
      });

    return () => {
      mounted = false;
    };
  }, []);

  // ─── Real-Time Stock & Price Sync ──────────────────────────────────────────
  useEffect(() => {
    const handleStockUpdate = () => {
      getPublicProducts({ limit: 8 })
        .then((res) => {
          if (res?.data && res.data.length > 0) {
            const mapped: CarouselProduct[] = res.data.map((item) => {
              const productObj: CarouselProduct = {
                id: item.id,
                name: item.name,
                slug: item.slug,
                tagline: item.shortDescription ?? '',
                price: item.fromPrice != null ? Math.round(item.fromPrice / 100) : 0,
                unit: '500ml',
                variantId: item.id,
              };
              if (item.fromCompareAtPrice != null) {
                productObj.compareAtPrice = Math.round(item.fromCompareAtPrice / 100);
              }
              const sLower = item.slug.toLowerCase();
              if (sLower.includes('ground') || sLower.includes('peanut')) {
                productObj.imageUrl = '/category-groundnut.jpg';
              } else if (sLower.includes('sesame') || sLower.includes('gingelly')) {
                productObj.imageUrl = '/category-sesame.jpg';
              } else if (sLower.includes('coconut')) {
                productObj.imageUrl = '/hero-natural-foods.jpg';
              } else if (item.primaryImage?.url) {
                productObj.imageUrl = item.primaryImage.url;
              } else {
                productObj.imageUrl = '/hero-oil.jpg';
              }
              return productObj;
            });
            setFeaturedProducts(mapped);
          }
        })
        .catch(() => {});
    };
    window.addEventListener('catalog:stock-updated', handleStockUpdate);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'sksa_stock_last_updated') {
        handleStockUpdate();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('catalog:stock-updated', handleStockUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return (
    <div className="page-root">
      {/* 1. Announcement Bar & 2. Premium Responsive Header */}
      <Header />

      {/* Main Content Area */}
      <main id="home-page" className="page-main" tabIndex={-1}>
        {/* 3. Hero Banner */}
        <HeroBanner hero={content.hero} />

        {/* 3b. Quick Category Stories Bar (Anveshan Style) */}
        <StoryCategoryBar />

        {/* 4. Oil Category Showcase */}
        <CategoryShowcase categoriesConfig={content.categories} />

        {/* 5. Featured Product Carousel */}
        <FeaturedProductCarousel products={featuredProducts} featuredConfig={content.featured} />

        {/* 6. Traditional Production Story */}
        <ProductionStory storyConfig={content.story} processConfig={content.process} />

        {/* 7. Why Sri Krishna Swacch Aaharam (4 Authentic Pillars) */}
        <WhyVishkaraa />

        {/* 8. Additional Product Collection */}
        <AdditionalCollection />

        {/* 9. Frequently Asked Questions & Trust Guarantees */}
        <FaqSection faqsConfig={content.faqs} trustConfig={content.trust} />

        {/* Final Call to Action */}
        <FinalCtaSection finalCtaConfig={content.finalCta} />
      </main>

      {/* 10. Footer */}
      <Footer />
    </div>
  );
}
