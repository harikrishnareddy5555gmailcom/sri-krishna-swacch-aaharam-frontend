import React, { useState, useEffect } from 'react';
import { fetchAmbientOilAdvisory, WeatherAdvisoryResult } from '../api/weatherAdvisory.js';

export interface ColdPressedAdvisoryWidgetProps {
  productName: string;
  categoryName?: string;
}

export function ColdPressedAdvisoryWidget({
  productName,
  categoryName,
}: ColdPressedAdvisoryWidgetProps): React.ReactElement | null {
  const [advisory, setAdvisory] = useState<WeatherAdvisoryResult | null>(null);
  const [loading, setLoading] = useState(true);

  const isCoconutOil =
    productName.toLowerCase().includes('coconut') ||
    categoryName?.toLowerCase().includes('coconut');

  useEffect(() => {
    let active = true;

    // Optional browser geolocation if granted without prompt annoyance
    if (navigator?.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!active) return;
          fetchAmbientOilAdvisory(pos.coords.latitude, pos.coords.longitude).then((data) => {
            if (active) {
              setAdvisory(data);
              setLoading(false);
            }
          });
        },
        () => {
          // Geolocation denied or unavailable -> use regional default
          if (!active) return;
          fetchAmbientOilAdvisory().then((data) => {
            if (active) {
              setAdvisory(data);
              setLoading(false);
            }
          });
        },
        { timeout: 3000 }
      );
    } else {
      fetchAmbientOilAdvisory().then((data) => {
        if (active) {
          setAdvisory(data);
          setLoading(false);
        }
      });
    }

    return () => {
      active = false;
    };
  }, []);

  if (loading || !advisory) {
    return null;
  }

  return (
    <div
      id="pdp-weather-advisory"
      style={{
        marginTop: '1.25rem',
        marginBottom: '1.25rem',
        padding: '0.95rem 1.15rem',
        backgroundColor: advisory.isCrystallizationRange ? '#F0FDF4' : '#FBF9F4',
        border: advisory.isCrystallizationRange ? '1px solid #BBF7D0' : '1px solid #E6DBC9',
        borderRadius: 'var(--radius-xl, 12px)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.4rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.1rem' }}>
            {advisory.isCrystallizationRange ? '❄️' : '🌡️'}
          </span>
          <span
            style={{
              fontSize: '0.85rem',
              fontWeight: 700,
              color: advisory.isCrystallizationRange ? '#166534' : '#073327',
              letterSpacing: '0.01em',
            }}
          >
            {advisory.headline}
          </span>
        </div>
        <span
          style={{
            fontSize: '0.72rem',
            fontWeight: 600,
            color: '#C48B28',
            backgroundColor: '#FFFBEB',
            padding: '0.15rem 0.5rem',
            borderRadius: '999px',
            border: '1px solid #FDE68A',
          }}
        >
          Free Open-Meteo Advisory
        </span>
      </div>

      <p style={{ margin: 0, fontSize: '0.8rem', color: '#4B5563', lineHeight: 1.45 }}>
        {isCoconutOil && advisory.isCrystallizationRange
          ? advisory.advice
          : advisory.advice}
      </p>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          fontSize: '0.75rem',
          color: advisory.isCrystallizationRange ? '#15803D' : '#92400E',
          fontWeight: 600,
          marginTop: '0.2rem',
        }}
      >
        <span>✦</span>
        <span>{advisory.purityNotice}</span>
      </div>
    </div>
  );
}
