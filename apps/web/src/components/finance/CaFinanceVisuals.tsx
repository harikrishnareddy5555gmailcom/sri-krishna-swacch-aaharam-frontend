import React from 'react';
import {
  ArtisanalFoliageCorner,
  ArtisanalLedgerIcon,
  ArtisanalCoinPouchIcon,
  ArtisanalFinanceIcon,
  ArtisanalBottlesIcon,
  ArtisanalTruckIcon,
  ArtisanalShieldIcon,
} from '../ArtisanalIcons.js';
import { useTheme } from '../../context/ThemeContext.js';

export function formatIndianCurrency(paise: number, currency = 'INR'): string {
  const isNegative = paise < 0;
  const abs = Math.abs(paise);
  const formatted = (abs / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${isNegative ? '-' : ''}₹${formatted}`;
}

export interface CaMetricCardProps {
  title: string;
  amountPaise: number;
  subtitle?: string;
  formula?: string;
  variant?: 'gold' | 'green' | 'amber' | 'coral' | 'neutral';
  iconType?: 'ledger' | 'pouch' | 'finance' | 'bottles' | 'truck' | 'shield';
  badgeText?: string;
  onClick?: () => void;
}

export function CaMetricCard({
  title,
  amountPaise,
  subtitle,
  formula,
  variant = 'neutral',
  iconType = 'ledger',
  badgeText,
  onClick,
}: CaMetricCardProps): React.ReactElement {
  const isClickable = Boolean(onClick);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Variant palette mappings
  const variantStyles = isDark
    ? {
        gold: {
          border: '1.5px solid #6B4E1B',
          bg: 'linear-gradient(180deg, #1A1F16 0%, #141A12 100%)',
          accentColor: '#F3C55C',
          badgeBg: '#2A200B',
          badgeBorder: '#6B4E1B',
          badgeColor: '#FDE68A',
        },
        green: {
          border: '1.5px solid #1B5E3B',
          bg: 'linear-gradient(180deg, #0F291C 0%, #0B1F15 100%)',
          accentColor: '#44DB93',
          badgeBg: '#123824',
          badgeBorder: '#1B5E3B',
          badgeColor: '#6EE7B7',
        },
        amber: {
          border: '1.5px solid #634311',
          bg: 'linear-gradient(180deg, #1F1D14 0%, #17160F 100%)',
          accentColor: '#FBBF24',
          badgeBg: '#2E2008',
          badgeBorder: '#634311',
          badgeColor: '#FDE68A',
        },
        coral: {
          border: '1.5px solid #6E2222',
          bg: 'linear-gradient(180deg, #241515 0%, #1A0F0F 100%)',
          accentColor: '#F87171',
          badgeBg: '#381414',
          badgeBorder: '#6E2222',
          badgeColor: '#FCA5A5',
        },
        neutral: {
          border: '1.5px solid #204735',
          bg: 'linear-gradient(180deg, #132D21 0%, #0D2218 100%)',
          accentColor: '#FAF6ED',
          badgeBg: '#1A382B',
          badgeBorder: '#275640',
          badgeColor: '#CAD6CF',
        },
      }[variant]
    : {
        gold: {
          border: '1.5px solid #E5C378',
          bg: 'linear-gradient(180deg, #FFFFFF 0%, #FDF9F0 100%)',
          accentColor: '#9B6B10',
          badgeBg: '#FBF5E8',
          badgeBorder: '#E5C378',
          badgeColor: '#7D5508',
        },
        green: {
          border: '1.5px solid #B8DEC8',
          bg: 'linear-gradient(180deg, #FFFFFF 0%, #F4FAF6 100%)',
          accentColor: '#073327',
          badgeBg: '#EBF5EE',
          badgeBorder: '#B8DEC8',
          badgeColor: '#0F5132',
        },
        amber: {
          border: '1.5px solid #F0DAA4',
          bg: 'linear-gradient(180deg, #FFFFFF 0%, #FCF9F2 100%)',
          accentColor: '#8C5E09',
          badgeBg: '#FDF7E7',
          badgeBorder: '#F0DAA4',
          badgeColor: '#8C5E09',
        },
        coral: {
          border: '1.5px solid #F1BCB9',
          bg: 'linear-gradient(180deg, #FFFFFF 0%, #FDF6F5 100%)',
          accentColor: '#9E2A2B',
          badgeBg: '#FBECEB',
          badgeBorder: '#F1BCB9',
          badgeColor: '#9E2A2B',
        },
        neutral: {
          border: '1.5px solid #E8DFD1',
          bg: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
          accentColor: '#2C352E',
          badgeBg: '#F4EFEA',
          badgeBorder: '#E8DFD1',
          badgeColor: '#5C554D',
        },
      }[variant];

  const renderIcon = () => {
    switch (iconType) {
      case 'pouch':
        return <ArtisanalCoinPouchIcon size={22} />;
      case 'finance':
        return <ArtisanalFinanceIcon size={22} />;
      case 'bottles':
        return <ArtisanalBottlesIcon size={22} />;
      case 'truck':
        return <ArtisanalTruckIcon size={22} />;
      case 'shield':
        return <ArtisanalShieldIcon size={22} />;
      case 'ledger':
      default:
        return <ArtisanalLedgerIcon size={22} />;
    }
  };

  return (
    <div
      onClick={onClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      style={{
        position: 'relative',
        borderRadius: '16px',
        border: variantStyles.border,
        background: variantStyles.bg,
        padding: 'clamp(0.9rem, 2.5vw, 1.25rem)',
        boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: isClickable ? 'pointer' : 'default',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      <ArtisanalFoliageCorner size={26} opacity={0.16} />

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.85)',
                border: isDark ? '1px solid rgba(229, 172, 53, 0.3)' : '1px solid rgba(196, 139, 40, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)',
                flexShrink: 0,
              }}
            >
              {renderIcon()}
            </div>
            <span style={{ fontSize: '0.825rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#5C5549', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {title}
            </span>
          </div>

          {badgeText && (
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '0.2rem 0.55rem',
                borderRadius: '9999px',
                background: variantStyles.badgeBg,
                border: `1px solid ${variantStyles.badgeBorder}`,
                color: variantStyles.badgeColor,
                whiteSpace: 'nowrap',
              }}
            >
              {badgeText}
            </span>
          )}
        </div>

        <div style={{ fontSize: 'clamp(1.3rem, 3.2vw, 1.65rem)', fontWeight: 800, color: variantStyles.accentColor, letterSpacing: '-0.02em', margin: '0.2rem 0', wordBreak: 'break-word' }}>
          {formatIndianCurrency(amountPaise)}
        </div>

        {formula && (
          <div style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: isDark ? '#8E9F95' : '#8A8275', marginTop: '0.2rem' }}>
            {formula}
          </div>
        )}
      </div>

      {subtitle && (
        <div style={{ fontSize: '0.78rem', color: isDark ? '#CAD6CF' : '#5C5549', marginTop: '0.75rem', borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(232, 223, 209, 0.6)', paddingTop: '0.5rem' }}>
          {subtitle}
        </div>
      )}
    </div>
  );
}

export interface WaterfallBarItem {
  key: string;
  label: string;
  amountPaise: number;
  type: 'gross' | 'inflow' | 'deduction' | 'expense' | 'net';
  description: string;
}

export function CaReconciliationBarChart({
  items,
}: {
  items: WaterfallBarItem[];
}): React.ReactElement {
  const { theme } = useTheme();
  const [viewMode, setViewMode] = React.useState<'chart' | 'flow'>('chart');
  const isDark = theme === 'dark';
  const maxPaise = Math.max(...items.map((i) => Math.abs(i.amountPaise)), 1);

  const getColorForType = (type: WaterfallBarItem['type']) => {
    if (isDark) {
      switch (type) {
        case 'gross':
          return { bar: 'linear-gradient(180deg, #F3C55C 0%, #D49F2B 100%)', text: '#F3C55C', border: '#FBBF24' };
        case 'inflow':
          return { bar: 'linear-gradient(180deg, #44DB93 0%, #156639 100%)', text: '#44DB93', border: '#2EB875' };
        case 'deduction':
          return { bar: 'linear-gradient(180deg, #F87171 0%, #C2410C 100%)', text: '#F87171', border: '#FB7185' };
        case 'expense':
          return { bar: 'linear-gradient(180deg, #FBBF24 0%, #B45309 100%)', text: '#FBBF24', border: '#F59E0B' };
        case 'net':
          return { bar: 'linear-gradient(180deg, #34D399 0%, #059669 100%)', text: '#34D399', border: '#10B981' };
      }
    }
    switch (type) {
      case 'gross':
        return { bar: 'linear-gradient(180deg, #D49F2B 0%, #B8851E 100%)', text: '#9B6B10', border: '#C48B28' };
      case 'inflow':
        return { bar: 'linear-gradient(180deg, #106347 0%, #073327 100%)', text: '#073327', border: '#0F5132' };
      case 'deduction':
        return { bar: 'linear-gradient(180deg, #E06D53 0%, #C2410C 100%)', text: '#9E2A2B', border: '#EA580C' };
      case 'expense':
        return { bar: 'linear-gradient(180deg, #E69D35 0%, #B45309 100%)', text: '#8C5E09', border: '#D97706' };
      case 'net':
        return { bar: 'linear-gradient(180deg, #15803D 0%, #0D5627 100%)', text: '#15803D', border: '#16A34A' };
    }
  };

  return (
    <div
      style={{
        background: isDark ? '#0D2218' : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        borderRadius: '16px',
        border: isDark ? '1.5px solid #1B3C2D' : '1.5px solid #E8DFD1',
        padding: 'clamp(1rem, 2.5vw, 1.5rem)',
        boxShadow: isDark ? '0 6px 24px rgba(0, 0, 0, 0.45)' : '0 4px 16px rgba(7, 51, 39, 0.04)',
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100%',
        overflowX: 'hidden',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ maxWidth: '520px', minWidth: 0 }}>
          <h3 style={{ margin: 0, fontSize: 'clamp(0.95rem, 3.5vw, 1.125rem)', fontWeight: 700, color: isDark ? '#FAF6ED' : '#073327' }}>
            Financial Reconciliation Waterfall (Turnover &amp; Deductions)
          </h3>
          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: isDark ? '#CAD6CF' : '#6B7260', lineHeight: 1.4 }}>
            Authoritative breakdown from Gross Order Book (GMV) to Retained Net Surplus
          </p>
        </div>

        {/* View mode toggle */}
        <div
          style={{
            display: 'inline-flex',
            padding: '0.2rem',
            borderRadius: '9999px',
            background: isDark ? '#132D21' : '#F5EFE6',
            border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('chart')}
            style={{
              padding: '0.25rem 0.65rem',
              borderRadius: '9999px',
              fontSize: '0.72rem',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              background: viewMode === 'chart' ? (isDark ? '#1F4D36' : '#FFFFFF') : 'transparent',
              color: viewMode === 'chart' ? (isDark ? '#FAF6ED' : '#073327') : (isDark ? '#CAD6CF' : '#6B7260'),
              boxShadow: viewMode === 'chart' ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            📊 Bar Chart
          </button>
          <button
            type="button"
            onClick={() => setViewMode('flow')}
            style={{
              padding: '0.25rem 0.65rem',
              borderRadius: '9999px',
              fontSize: '0.72rem',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              background: viewMode === 'flow' ? (isDark ? '#1F4D36' : '#FFFFFF') : 'transparent',
              color: viewMode === 'flow' ? (isDark ? '#FAF6ED' : '#073327') : (isDark ? '#CAD6CF' : '#6B7260'),
              boxShadow: viewMode === 'flow' ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            📋 Step Flow
          </button>
        </div>
      </div>

      {/* Legend strip (wraps cleanly on mobile) */}
      <div style={{ display: 'flex', gap: '0.4rem 0.75rem', flexWrap: 'wrap', fontSize: '0.74rem', fontWeight: 600, marginBottom: '1.25rem' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: isDark ? '#F3C55C' : '#9B6B10', whiteSpace: 'nowrap' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: isDark ? '#F3C55C' : '#D49F2B' }} /> Gross GMV
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: isDark ? '#44DB93' : '#073327', whiteSpace: 'nowrap' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: isDark ? '#44DB93' : '#073327' }} /> Realized
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: isDark ? '#F87171' : '#9E2A2B', whiteSpace: 'nowrap' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: isDark ? '#F87171' : '#C2410C' }} /> Deductions
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: isDark ? '#34D399' : '#15803D', whiteSpace: 'nowrap' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: isDark ? '#34D399' : '#15803D' }} /> Net Surplus
        </span>
      </div>

      {viewMode === 'flow' ? (
        /* ── Step-by-Step Flow List (Mobile-friendly sequential breakdown) ── */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {items.map((item, idx) => {
            const styling = getColorForType(item.type);
            const isDeduction = item.type === 'deduction' || item.type === 'expense';
            const percent = Math.min(100, Math.max(8, Math.round((Math.abs(item.amountPaise) / maxPaise) * 100)));

            return (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(7, 51, 39, 0.02)',
                  border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1',
                  gap: '0.45rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.875rem', fontWeight: 700, color: isDark ? '#FAF6ED' : '#1B2A20' }}>
                      {idx + 1}. {item.label}
                    </span>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '0.15rem 0.5rem',
                        borderRadius: '9999px',
                        background: isDeduction ? (isDark ? '#381414' : '#FBECEB') : (isDark ? '#123824' : '#EBF5EE'),
                        color: isDeduction ? (isDark ? '#F87171' : '#9E2A2B') : (isDark ? '#44DB93' : '#0F5132'),
                        border: `1px solid ${isDeduction ? (isDark ? '#6E2222' : '#F1BCB9') : (isDark ? '#1B5E3B' : '#B8DEC8')}`,
                      }}
                    >
                      {isDeduction ? '− Deduction' : (item.type === 'net' ? '= Net Profit' : '+ Inflow')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: styling.text }}>
                    {isDeduction && item.amountPaise > 0 ? '-' : ''}
                    {formatIndianCurrency(item.amountPaise)}
                  </div>
                </div>

                {/* Relative scale bar */}
                <div style={{ height: '7px', width: '100%', borderRadius: '9999px', background: isDark ? '#1B3C2D' : '#EAE3D5', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${percent}%`,
                      background: styling.bar,
                      borderRadius: '9999px',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>

                <div style={{ fontSize: '0.72rem', color: isDark ? '#CAD6CF' : '#6B7260' }}>
                  {item.description}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── Bar Chart View (Fully responsive with no cutoff) ── */
        <div style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch', paddingBottom: '0.25rem' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${items.length}, 1fr)`,
              width: '100%',
              minWidth: '0',
              gap: 'clamp(0.25rem, 1.5vw, 0.75rem)',
              alignItems: 'flex-end',
              minHeight: '210px',
              padding: '1rem 0.25rem 0.5rem 0.25rem',
              borderBottom: isDark ? '2px solid #1B3C2D' : '2px solid #E8DFD1',
              boxSizing: 'border-box',
            }}
          >
            {items.map((item) => {
              const heightPercent = Math.min(100, Math.max(12, Math.round((Math.abs(item.amountPaise) / maxPaise) * 100)));
              const styling = getColorForType(item.type);
              const isDeduction = item.type === 'deduction' || item.type === 'expense';

              return (
                <div
                  key={item.key}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    height: '100%',
                    justifyContent: 'flex-end',
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      fontSize: 'clamp(0.64rem, 1.6vw, 0.78rem)',
                      fontWeight: 700,
                      color: styling.text,
                      marginBottom: '0.35rem',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                      textAlign: 'center',
                    }}
                  >
                    {isDeduction && item.amountPaise > 0 ? '-' : ''}
                    {formatIndianCurrency(item.amountPaise)}
                  </div>

                  <div
                    style={{
                      width: '100%',
                      maxWidth: '56px',
                      height: `${heightPercent}%`,
                      background: styling.bar,
                      borderRadius: '8px 8px 3px 3px',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
                      border: `1px solid ${styling.border}`,
                      transition: 'height 0.4s ease',
                      position: 'relative',
                    }}
                    title={`${item.label}: ${formatIndianCurrency(item.amountPaise)} (${item.description})`}
                  />

                  <div
                    style={{
                      marginTop: '0.55rem',
                      fontSize: 'clamp(0.66rem, 1.7vw, 0.75rem)',
                      fontWeight: 700,
                      color: isDark ? '#FAF6ED' : '#2C352E',
                      textAlign: 'center',
                      lineHeight: 1.2,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                    }}
                  >
                    {item.label}
                  </div>
                  <div
                    style={{
                      fontSize: '0.64rem',
                      color: isDark ? '#8E9F95' : '#8A8275',
                      textAlign: 'center',
                      marginTop: '0.15rem',
                      lineHeight: 1.2,
                    }}
                  >
                    {item.description}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export interface DonutSegment {
  key: string;
  label: string;
  value: number;
  color: string;
}

export function CaDonutDistributionChart({
  title,
  subtitle,
  segments,
  centerLabel,
  centerValue,
}: {
  title: string;
  subtitle?: string;
  segments: DonutSegment[];
  centerLabel?: string;
  centerValue?: string;
}): React.ReactElement {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  // Map segment colors in dark mode for vibrant visibility
  const adjustedSegments = segments.map((seg) => {
    if (!isDark) return seg;
    let darkColor = seg.color;
    if (seg.color === '#073327') darkColor = '#2EB875';
    else if (seg.color === '#C48B28') darkColor = '#E5AC35';
    else if (seg.color === '#C2410C') darkColor = '#F87171';
    return { ...seg, color: darkColor };
  });

  // Calculate cumulative angles for SVG donut
  let cumulativeAngle = 0;
  const radius = 64;
  const strokeWidth = 22;
  const center = 80;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      style={{
        background: isDark ? '#0D2218' : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        borderRadius: '16px',
        border: isDark ? '1.5px solid #1B3C2D' : '1.5px solid #E8DFD1',
        padding: 'clamp(1rem, 2.5vw, 1.5rem)',
        boxShadow: isDark ? '0 6px 24px rgba(0, 0, 0, 0.45)' : '0 4px 16px rgba(7, 51, 39, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100%',
      }}
    >
      <div style={{ marginBottom: '1rem' }}>
        <h4 style={{ margin: 0, fontSize: 'clamp(0.95rem, 3vw, 1rem)', fontWeight: 700, color: isDark ? '#FAF6ED' : '#073327' }}>{title}</h4>
        {subtitle && <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: isDark ? '#CAD6CF' : '#6B7260' }}>{subtitle}</p>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', width: '100%' }}>
        <div style={{ position: 'relative', width: '140px', height: '140px', flexShrink: 0, margin: '0 auto' }}>
          <svg width="140" height="140" viewBox="0 0 160 160" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
            {total === 0 ? (
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={isDark ? '#1B3C2D' : '#E8DFD1'}
                strokeWidth={strokeWidth}
              />
            ) : (
              adjustedSegments.map((seg) => {
                if (seg.value <= 0) return null;
                const ratio = seg.value / total;
                const strokeDasharray = `${ratio * circumference} ${circumference}`;
                const strokeDashoffset = -cumulativeAngle * circumference;
                cumulativeAngle += ratio;

                return (
                  <circle
                    key={seg.key}
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="butt"
                    style={{ transition: 'stroke-dasharray 0.3s ease' }}
                  />
                );
              })
            )}
          </svg>

          {(centerLabel || centerValue) && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
              }}
            >
              {centerValue && (
                <span style={{ fontSize: '1rem', fontWeight: 800, color: isDark ? '#FAF6ED' : '#073327', letterSpacing: '-0.02em', textAlign: 'center', padding: '0 0.5rem' }}>
                  {centerValue}
                </span>
              )}
              {centerLabel && (
                <span style={{ fontSize: '0.64rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#8A8275', textTransform: 'uppercase' }}>
                  {centerLabel}
                </span>
              )}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', width: '100%' }}>
          {adjustedSegments.map((seg) => {
            const percent = total > 0 ? ((seg.value / total) * 100).toFixed(1) : '0.0';
            return (
              <div
                key={seg.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.8rem',
                  padding: '0.35rem 0.5rem',
                  borderRadius: '8px',
                  background: isDark ? 'rgba(255, 255, 255, 0.02)' : 'rgba(7, 51, 39, 0.02)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: seg.color, flexShrink: 0 }} />
                  <span style={{ color: isDark ? '#FAF6ED' : '#2C352E', fontWeight: 600 }}>{seg.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 700, color: isDark ? '#44DB93' : '#073327' }}>{percent}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CaExpenseCategoryDistribution({
  categoryTotals,
}: {
  categoryTotals: Array<{ category: string; amountPaise: number; count: number }>;
}): React.ReactElement {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const totalPaise = categoryTotals.reduce((sum, c) => sum + c.amountPaise, 0);
  const maxPaise = Math.max(...categoryTotals.map((c) => c.amountPaise), 1);

  const formatCategoryName = (raw: string) => {
    return raw
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  return (
    <div
      style={{
        background: isDark ? '#0D2218' : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        borderRadius: '16px',
        border: isDark ? '1.5px solid #1B3C2D' : '1.5px solid #E8DFD1',
        padding: 'clamp(1rem, 2.5vw, 1.5rem)',
        boxShadow: isDark ? '0 6px 24px rgba(0, 0, 0, 0.45)' : '0 4px 16px rgba(7, 51, 39, 0.04)',
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100%',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: isDark ? '#FAF6ED' : '#073327' }}>
            Expense Categorization Matrix
          </h4>
          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: isDark ? '#CAD6CF' : '#6B7260' }}>
            Departmental allocation across operational procurement, packaging, and logistics
          </p>
        </div>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#F3C55C' : '#073327' }}>
          Total OpEx: {formatIndianCurrency(totalPaise)}
        </div>
      </div>

      {categoryTotals.length === 0 ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: isDark ? '#8E9F95' : '#8A8275', fontSize: '0.85rem' }}>
          No expense categorization data available for this period.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {categoryTotals.map((item) => {
            const percentOfTotal = totalPaise > 0 ? ((item.amountPaise / totalPaise) * 100).toFixed(1) : '0.0';
            const barWidthPercent = Math.min(100, Math.max(4, Math.round((item.amountPaise / maxPaise) * 100)));

            return (
              <div key={item.category}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span style={{ fontWeight: 600, color: isDark ? '#FAF6ED' : '#1B2A20' }}>{formatCategoryName(item.category)}</span>
                    <span style={{ fontSize: '0.72rem', color: isDark ? '#CAD6CF' : '#8A8275' }}>({item.count} items)</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontWeight: 700, color: isDark ? '#44DB93' : '#073327' }}>{formatIndianCurrency(item.amountPaise)}</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: isDark ? '#F3C55C' : '#C48B28', minWidth: '40px', textAlign: 'right' }}>
                      {percentOfTotal}%
                    </span>
                  </div>
                </div>

                <div style={{ height: '7px', width: '100%', backgroundColor: isDark ? '#1B3C2D' : '#EFE9DF', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${barWidthPercent}%`,
                      background: isDark ? 'linear-gradient(90deg, #E5AC35 0%, #2EB875 100%)' : 'linear-gradient(90deg, #C48B28 0%, #073327 100%)',
                      borderRadius: '9999px',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
