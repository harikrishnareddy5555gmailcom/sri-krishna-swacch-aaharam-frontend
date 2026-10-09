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
        marginTop: '0.85rem',
        marginBottom: '1rem',
        padding: '0.75rem 1rem',
        backgroundColor: advisory.isCrystallizationRange ? '#F0FDF4' : '#FAF8F4',
        border: advisory.isCrystallizationRange ? '1px solid #BBF7D0' : '1px solid #E8DFD1',
        borderRadius: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.35rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
        <span style={{ fontSize: '1rem' }}>
          {advisory.isCrystallizationRange ? '❄️' : '🌡️'}
        </span>
        <span
          style={{
            fontSize: '0.825rem',
            fontWeight: 700,
            color: advisory.isCrystallizationRange ? '#166534' : '#073327',
            letterSpacing: '0.01em',
          }}
        >
          {advisory.headline}
        </span>
      </div>

      <p style={{ margin: 0, fontSize: '0.775rem', color: '#5C554D', lineHeight: 1.45 }}>
        {isCoconutOil && advisory.isCrystallizationRange
          ? advisory.advice
          : advisory.advice}
      </p>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.3rem',
          fontSize: '0.725rem',
          color: advisory.isCrystallizationRange ? '#15803D' : '#92400E',
          fontWeight: 600,
          marginTop: '0.1rem',
        }}
      >
        <span>✦</span>
        <span>{advisory.purityNotice}</span>
      </div>
    </div>
  );
}
