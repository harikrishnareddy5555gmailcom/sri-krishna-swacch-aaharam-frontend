import React, { useState, useEffect, useCallback } from 'react';
import { shippingApi } from '../api/shipping.js';
import { lookupPincode } from '../api/pincode.js';
import type { ServiceabilityResponse } from '@vishkaraa/types';

interface DeliveryEstimatorWidgetProps {
  weightGrams?: number;
  isBulk?: boolean;
  className?: string;
}

const PINCODE_STORAGE_KEY = 'vishkaraa_shipping_pincode';

export default function DeliveryEstimatorWidget({
  weightGrams = 500,
  isBulk = false,
  className = '',
}: DeliveryEstimatorWidgetProps): React.ReactElement {
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(false);
  const [estimate, setEstimate] = useState<ServiceabilityResponse | null>(null);
  const [detectedArea, setDetectedArea] = useState<string | null>(null);
  const [detectedLocalities, setDetectedLocalities] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const checkPincode = useCallback(
    async (pin: string) => {
      const cleanPin = pin.trim();
      if (!/^[1-9]\d{5}$/.test(cleanPin)) {
        setError('Please enter a valid 6-digit Indian PIN code');
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const [res, pinData] = await Promise.all([
          shippingApi.estimateDelivery({
            pincode: cleanPin,
            weightGrams,
            isBulk: isBulk || weightGrams >= 5000,
          }),
          lookupPincode(cleanPin),
        ]);
        setEstimate(res);
        if (pinData && pinData.success) {
          setDetectedArea(pinData.primaryArea || pinData.district || null);
          setDetectedLocalities(pinData.areas || []);
        } else {
          setDetectedArea(null);
          setDetectedLocalities([]);
        }
        try {
          localStorage.setItem(PINCODE_STORAGE_KEY, cleanPin);
        } catch {
          // ignore storage errors
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to check delivery serviceability.');
      } finally {
        setLoading(false);
      }
    },
    [weightGrams, isBulk],
  );

  // Auto-load remembered pincode on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PINCODE_STORAGE_KEY);
      if (saved && /^[1-9]\d{5}$/.test(saved)) {
        setPincode(saved);
        void checkPincode(saved);
      }
    } catch {
      // ignore storage access errors
    }
  }, [checkPincode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void checkPincode(pincode);
  };

  return (
    <div
      className={`delivery-estimator-widget ${className}`}
      id="pdp-delivery-estimator"
      style={{
        backgroundColor: '#fbfbf8',
        border: '1px solid #e7ede8',
        borderRadius: 'var(--radius-xl, 1rem)',
        padding: '1.25rem 1.5rem',
        marginTop: '1.25rem',
        marginBottom: '1.5rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.15rem' }}>📍</span>
          <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#073327' }}>
            Delivery &amp; Serviceability Check
          </span>
        </div>
        {estimate?.isServiceable && (
          <span
            style={{
              backgroundColor: '#ecfdf5',
              color: '#065f46',
              fontSize: '0.75rem',
              fontWeight: 700,
              padding: '0.2rem 0.6rem',
              borderRadius: '9999px',
              border: '1px solid #a7f3d0',
            }}
          >
            ✓ Serviceable
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.85rem' }}>
        <input
          type="text"
          id="pincode-input"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          placeholder="Enter 6-digit PIN Code"
          value={pincode}
          onChange={(e) => {
            const val = e.target.value.replace(/\D/g, '').slice(0, 6);
            setPincode(val);
            if (val.length === 6) {
              void checkPincode(val);
            }
          }}
          disabled={loading}
          style={{
            flex: 1,
            padding: '0.65rem 0.85rem',
            borderRadius: '0.5rem',
            border: '1px solid #cbd5e1',
            fontSize: '0.9rem',
            backgroundColor: '#ffffff',
            color: '#1e293b',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          id="pincode-check-btn"
          disabled={loading || pincode.trim().length !== 6}
          style={{
            padding: '0.65rem 1.15rem',
            backgroundColor: '#073327',
            color: '#ffffff',
            border: 'none',
            borderRadius: '0.5rem',
            fontSize: '0.85rem',
            fontWeight: 700,
            cursor: loading || pincode.trim().length !== 6 ? 'not-allowed' : 'pointer',
            opacity: loading || pincode.trim().length !== 6 ? 0.65 : 1,
            transition: 'background-color 0.15s ease',
            whiteSpace: 'nowrap',
          }}
        >
          {loading ? 'Checking…' : 'Check'}
        </button>
      </form>

      {error && (
        <div style={{ color: '#be123c', fontSize: '0.825rem', marginTop: '0.25rem', marginBottom: '0.5rem' }}>
          ⚠️ {error}
        </div>
      )}

      {estimate && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.5rem' }}>
          {estimate.isServiceable ? (
            <>
              {/* Destination Area & City Banner */}
              <div
                id="estimator-destination-area"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.825rem',
                  color: '#073327',
                  backgroundColor: '#f0fdf4',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '0.4rem',
                  border: '1px solid #bbf7d0',
                }}
              >
                <span>📍</span>
                <span>
                  Delivering to:{' '}
                  <strong>
                    {detectedArea ? `${detectedArea}, ` : ''}
                    {estimate.district || estimate.city || 'Regional Hub'}, {estimate.state || 'India'}
                  </strong>{' '}
                  (PIN {estimate.pincode})
                </span>
              </div>

              {detectedLocalities.length > 1 && (
                <div style={{ fontSize: '0.72rem', color: '#64748b', display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, color: '#475569' }}>Localities:</span>
                  <span style={{ color: '#334155' }}>{detectedLocalities.slice(0, 5).join(' • ')}</span>
                </div>
              )}

              {/* Delivery ETA & Days */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.85rem',
                  backgroundColor: '#ffffff',
                  borderRadius: '0.5rem',
                  border: '1px solid #e2e8f0',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <span style={{ fontSize: '0.825rem', color: '#64748b', display: 'block' }}>Estimated Arrival</span>
                  <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>
                    {estimate.estimatedDeliveryDate || '3 - 4 Business Days'}
                  </strong>
                  <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginLeft: '0.35rem' }}>
                    ({estimate.estimatedDaysRange})
                  </span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      backgroundColor: estimate.routingType === 'SURFACE_HEAVY' ? '#eff6ff' : '#f0fdf4',
                      color: estimate.routingType === 'SURFACE_HEAVY' ? '#1d4ed8' : '#15803d',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.2rem 0.5rem',
                      borderRadius: '0.35rem',
                    }}
                  >
                    {estimate.routingType === 'SURFACE_HEAVY' ? '🚛 Heavy Surface Cargo' : '⚡ Express Route'}
                  </span>
                </div>
              </div>

              {/* Carrier Route info */}
              <div style={{ fontSize: '0.8rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span>Routed via:</span>
                <strong style={{ color: '#0f172a' }}>{estimate.selectedCarrier}</strong>
                {estimate.city && estimate.state && (
                  <span style={{ color: '#64748b' }}>
                    → {estimate.city}, {estimate.state}
                  </span>
                )}
              </div>

              {/* Shipping fee & Free Delivery threshold notice */}
              <div style={{ fontSize: '0.8rem', color: '#166534', fontWeight: 600 }}>
                ✓ Complimentary Delivery on all orders above ₹999
              </div>

              {/* MANDATORY PREPAID-ONLY POLICY BADGE */}
              <div
                id="prepaid-policy-banner"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #bbf7d0',
                  padding: '0.55rem 0.85rem',
                  borderRadius: '0.5rem',
                  marginTop: '0.25rem',
                }}
              >
                <span style={{ fontSize: '1rem' }}>🔒</span>
                <div>
                  <strong style={{ fontSize: '0.8rem', color: '#065f46', display: 'block' }}>
                    {estimate.prepaidNotice || '100% Online Payment | Secure Prepaid Delivery'}
                  </strong>
                  <span style={{ fontSize: '0.725rem', color: '#047857' }}>
                    No Cash on Delivery (COD) • Verified UPI, Cards, NetBanking &amp; Instant Razorpay
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div
              style={{
                padding: '0.75rem',
                backgroundColor: '#fff1f2',
                border: '1px solid #fecdd3',
                borderRadius: '0.5rem',
                color: '#be123c',
                fontSize: '0.85rem',
              }}
            >
              <strong>Delivery Unavailable</strong>
              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.775rem' }}>
                {estimate.message || 'Delivery is currently not supported for this PIN code.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Static Fallback badge when user hasn't typed PIN yet */}
      {!estimate && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            padding: '0.5rem 0.75rem',
            borderRadius: '0.5rem',
            marginTop: '0.25rem',
          }}
        >
          <span style={{ fontSize: '0.9rem' }}>🛡️</span>
          <span style={{ fontSize: '0.75rem', color: '#475569' }}>
            <strong>100% Online Payment | Secure Prepaid Delivery</strong> • Fast dispatch via Delhivery, Blue Dart &amp; India Post
          </span>
        </div>
      )}
    </div>
  );
}
