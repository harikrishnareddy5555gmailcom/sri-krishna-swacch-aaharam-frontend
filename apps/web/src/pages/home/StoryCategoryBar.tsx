import React from 'react';
import { Link } from 'react-router-dom';

interface CategoryStoryItem {
  id: string;
  name: string;
  to: string;
  image: string;
  badge?: string;
}

const STORY_CATEGORIES: CategoryStoryItem[] = [
  {
    id: 'all',
    name: 'All',
    to: '/products',
    image: '/icons/icon-all.png',
  },
  {
    id: 'cold-pressed-oils',
    name: 'Cold-Pressed Oils',
    to: '/products?category=cold-pressed-oils',
    image: '/icons/icon-all.png',
  },
  {
    id: 'groundnut',
    name: 'Groundnut Oil',
    to: '/products?category=ground-nut-oil',
    image: '/icons/icon-groundnut.png',
  },
  {
    id: 'sesame',
    name: 'Sesame Oil',
    to: '/products?category=sesame-oil',
    image: '/icons/icon-sesame.png',
  },
  {
    id: 'coconut',
    name: 'Coconut Oil',
    to: '/products?category=coconut-oil',
    image: '/icons/icon-coconut.png',
  },
  {
    id: 'natural-foods',
    name: 'Natural Foods',
    to: '/products?category=natural-foods',
    image: '/icons/icon-natural-foods.png',
  },
  {
    id: 'spices',
    name: 'Native Spices',
    to: '/products?category=native-spices',
    image: '/icons/icon-spices.png',
  },
  {
    id: 'honey',
    name: 'Raw Honey',
    to: '/products?category=raw-honey',
    image: '/icons/icon-honey.png',
  },
  {
    id: 'rice',
    name: 'Rice & Millets',
    to: '/products?category=traditional-rice-millets',
    image: '/icons/icon-millets.png',
  },
  {
    id: 'pulses',
    name: 'Pulses & Dals',
    to: '/products?category=organic-pulses',
    image: '/icons/icon-pulses.png',
  },
];

export function StoryCategoryBar(): React.ReactElement {
  return (
    <section
      aria-label="Quick Category Stories"
      className="story-category-bar"
      style={{
        padding: '0.85rem 0.5rem',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div
        className="container"
        style={{
          maxWidth: '1240px',
          margin: '0 auto',
          padding: '0 0.5rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 'clamp(0.75rem, 3vw, 1.5rem)',
            overflowX: 'auto',
            scrollbarWidth: 'none',
            WebkitOverflowScrolling: 'touch',
            padding: '0.25rem 0.25rem 0.5rem',
          }}
        >
          {STORY_CATEGORIES.map((item) => (
            <Link
              key={item.id}
              to={item.to}
              className="story-cat-link"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textDecoration: 'none',
                flexShrink: 0,
                width: '74px',
                gap: '0.4rem',
                position: 'relative',
              }}
            >
              {/* Circular Porcelain Container */}
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #FFFFFF 0%, #FAF5EB 100%)',
                  border: item.id === 'all'
                    ? '2px solid #C48B28'
                    : '1.5px solid rgba(196, 139, 40, 0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '7px',
                  boxShadow: item.id === 'all'
                    ? '0 3px 12px rgba(196, 139, 40, 0.22)'
                    : '0 2px 8px rgba(7, 51, 39, 0.06)',
                  transition: 'transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease',
                  position: 'relative',
                  boxSizing: 'border-box',
                }}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    filter: item.id === 'all'
                      ? 'drop-shadow(0 0 6px rgba(196, 139, 40, 0.45))'
                      : 'drop-shadow(0 1px 3px rgba(0, 0, 0, 0.12))',
                    transition: 'transform 0.22s ease',
                  }}
                  loading="eager"
                />
              </div>

              {/* Label */}
              <span
                style={{
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  color: '#073327',
                  textAlign: 'center',
                  lineHeight: 1.18,
                  maxWidth: '74px',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  height: '1.9rem',
                }}
              >
                {item.name}
              </span>
            </Link>
          ))}
        </div>
      </div>

      <style>{`
        .story-category-bar {
          background: linear-gradient(180deg, #FFFDF9 0%, #FAF6EE 100%);
          border-bottom: 1.5px solid #E8DFD1;
        }
        [data-theme='dark'] .story-category-bar,
        html[data-theme='dark'] .story-category-bar {
          background: #091A12 !important;
          border-bottom-color: #1B3C2D !important;
        }
        [data-theme='dark'] .story-cat-link > div,
        html[data-theme='dark'] .story-cat-link > div {
          background: #132D21 !important;
          border-color: rgba(229, 172, 53, 0.35) !important;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3) !important;
        }
        [data-theme='dark'] .story-cat-link span,
        html[data-theme='dark'] .story-cat-link span {
          color: #FAF6ED !important;
        }
        .story-cat-link:hover div {
          transform: translateY(-2px);
          border-color: #C48B28 !important;
          box-shadow: 0 4px 14px rgba(196, 139, 40, 0.25) !important;
        }
      `}</style>
    </section>
  );
}
