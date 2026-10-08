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

  // Variant palette mappings
  const variantStyles = {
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
        padding: '1.25rem',
        boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: isClickable ? 'pointer' : 'default',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        overflow: 'hidden',
      }}
    >
      <ArtisanalFoliageCorner size={26} opacity={0.16} />

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.65rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255, 255, 255, 0.85)',
                border: '1px solid rgba(196, 139, 40, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)',
              }}
            >
              {renderIcon()}
            </div>
            <span style={{ fontSize: '0.825rem', fontWeight: 600, color: '#5C5549', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {title}
            </span>
          </div>

          {badgeText && (
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '0.15rem 0.55rem',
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

        <div style={{ fontSize: '1.65rem', fontWeight: 800, color: variantStyles.accentColor, letterSpacing: '-0.02em', margin: '0.2rem 0' }}>
          {formatIndianCurrency(amountPaise)}
        </div>

        {formula && (
          <div style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: '#8A8275', marginTop: '0.2rem' }}>
            {formula}
          </div>
        )}
      </div>

      {subtitle && (
        <div style={{ fontSize: '0.78rem', color: '#5C5549', marginTop: '0.75rem', borderTop: '1px solid rgba(232, 223, 209, 0.6)', paddingTop: '0.5rem' }}>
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
  const maxPaise = Math.max(...items.map((i) => Math.abs(i.amountPaise)), 1);

  const getColorForType = (type: WaterfallBarItem['type']) => {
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
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        borderRadius: '16px',
        border: '1.5px solid #E8DFD1',
        padding: '1.5rem',
        boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#073327' }}>
            Financial Reconciliation Waterfall (Turnover &amp; Deductions)
          </h3>
          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem', color: '#6B7260' }}>
            Authoritative breakdown from Gross Order Book (GMV) to Retained Net Surplus
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', fontWeight: 600 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#9B6B10' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#D49F2B' }} /> Gross GMV
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#073327' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#073327' }} /> Realized
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#9E2A2B' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#C2410C' }} /> Deductions
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#15803D' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#15803D' }} /> Net Surplus
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${items.length}, 1fr)`,
          gap: '1rem',
          alignItems: 'flex-end',
          minHeight: '220px',
          padding: '1rem 0.5rem 0.5rem 0.5rem',
          borderBottom: '2px solid #E8DFD1',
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
              }}
            >
              <div
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: styling.text,
                  marginBottom: '0.4rem',
                  whiteSpace: 'nowrap',
                }}
              >
                {isDeduction && item.amountPaise > 0 ? '-' : ''}
                {formatIndianCurrency(item.amountPaise)}
              </div>

              <div
                style={{
                  width: '100%',
                  maxWidth: '72px',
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
                  marginTop: '0.65rem',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#2C352E',
                  textAlign: 'center',
                  lineHeight: 1.2,
                }}
              >
                {item.label}
              </div>
              <div
                style={{
                  fontSize: '0.68rem',
                  color: '#8A8275',
                  textAlign: 'center',
                  marginTop: '0.15rem',
                }}
              >
                {item.description}
              </div>
            </div>
          );
        })}
      </div>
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
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  // Calculate cumulative angles for SVG donut
  let cumulativeAngle = 0;
  const radius = 64;
  const strokeWidth = 22;
  const center = 80;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      style={{
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        borderRadius: '16px',
        border: '1.5px solid #E8DFD1',
        padding: '1.5rem',
        boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ marginBottom: '1rem' }}>
        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#073327' }}>{title}</h4>
        {subtitle && <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#6B7260' }}>{subtitle}</p>}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.5rem', flexWrap: 'wrap', flex: 1 }}>
        <div style={{ position: 'relative', width: '160px', height: '160px', flexShrink: 0 }}>
          <svg width="160" height="160" viewBox="0 0 160 160" style={{ transform: 'rotate(-90deg)' }}>
            {total === 0 ? (
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#E8DFD1"
                strokeWidth={strokeWidth}
              />
            ) : (
              segments.map((seg) => {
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
                <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#073327', letterSpacing: '-0.02em' }}>
                  {centerValue}
                </span>
              )}
              {centerLabel && (
                <span style={{ fontSize: '0.65rem', fontWeight: 600, color: '#8A8275', textTransform: 'uppercase' }}>
                  {centerLabel}
                </span>
              )}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1, minWidth: '150px' }}>
          {segments.map((seg) => {
            const percent = total > 0 ? ((seg.value / total) * 100).toFixed(1) : '0.0';
            return (
              <div key={seg.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: seg.color }} />
                  <span style={{ color: '#2C352E', fontWeight: 500 }}>{seg.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 700, color: '#073327' }}>{percent}%</span>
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
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        borderRadius: '16px',
        border: '1.5px solid #E8DFD1',
        padding: '1.5rem',
        boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#073327' }}>
            Expense Categorization Matrix
          </h4>
          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#6B7260' }}>
            Departmental allocation across operational procurement, packaging, and logistics
          </p>
        </div>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#073327' }}>
          Total OpEx: {formatIndianCurrency(totalPaise)}
        </div>
      </div>

      {categoryTotals.length === 0 ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#8A8275', fontSize: '0.85rem' }}>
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
                    <span style={{ fontWeight: 600, color: '#1B2A20' }}>{formatCategoryName(item.category)}</span>
                    <span style={{ fontSize: '0.72rem', color: '#8A8275' }}>({item.count} items)</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontWeight: 700, color: '#073327' }}>{formatIndianCurrency(item.amountPaise)}</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#C48B28', minWidth: '40px', textAlign: 'right' }}>
                      {percentOfTotal}%
                    </span>
                  </div>
                </div>

                <div style={{ height: '7px', width: '100%', backgroundColor: '#EFE9DF', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${barWidthPercent}%`,
                      background: 'linear-gradient(90deg, #C48B28 0%, #073327 100%)',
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
