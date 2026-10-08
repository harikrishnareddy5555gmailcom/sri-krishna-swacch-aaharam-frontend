import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { settingsApi, type SettingItem } from '../../api/settings.js';
import { shippingApi } from '../../api/shipping.js';
import { lookupPincode, type PincodeLookupResult } from '../../api/pincode.js';
import { useAuth } from '../../auth/AuthContext.js';
import { UserRole, type CourierPartnerDto, type BlacklistedPincodeDto } from '@vishkaraa/types';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';

export default function AdminSettingsPage(): React.ReactElement {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === UserRole.SUPER_ADMIN;

  const [_settings, setSettings] = useState<SettingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Local state for settings values
  const [values, setValues] = useState<Record<string, unknown>>({});

  // Multi-Courier Logistics State (Phase 20D.9)
  const [couriers, setCouriers] = useState<CourierPartnerDto[]>([]);
  const [blacklistedPins, setBlacklistedPins] = useState<BlacklistedPincodeDto[]>([]);
  const [newPin, setNewPin] = useState('');
  const [newPinReason, setNewPinReason] = useState('');
  const [addingPin, setAddingPin] = useState(false);
  const [togglingCourierId, setTogglingCourierId] = useState<string | null>(null);

  // PIN Code & Locality Intelligence Inspector State
  const [inspectPin, setInspectPin] = useState('');
  const [inspectingPin, setInspectingPin] = useState(false);
  const [inspectedResult, setInspectedResult] = useState<PincodeLookupResult | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, courierList, pinList] = await Promise.all([
        settingsApi.getAllSettings(),
        shippingApi.adminGetCouriers().catch(() => []),
        shippingApi.adminGetBlacklistedPincodes().catch(() => []),
      ]);
      setSettings(data);
      setCouriers(courierList);
      setBlacklistedPins(pinList);
      const valMap: Record<string, unknown> = {};
      data.forEach((s) => {
        valMap[s.key] = s.value;
      });
      setValues(valMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load system settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleToggleCourier = async (c: CourierPartnerDto) => {
    if (!isSuperAdmin) {
      alert('Only SUPER_ADMIN users can modify courier partners.');
      return;
    }
    setTogglingCourierId(c.id);
    try {
      const updated = await shippingApi.adminUpdateCourier(c.id, { isActive: !c.isActive });
      setCouriers((prev) => prev.map((item) => (item.id === c.id ? updated : item)));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update courier partner');
    } finally {
      setTogglingCourierId(null);
    }
  };

  const handleAddBlacklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin || !newPin.trim()) return;
    setAddingPin(true);
    try {
      const added = await shippingApi.adminAddBlacklistedPincode({
        pincode: newPin.trim(),
        reason: newPinReason.trim() || 'Logistics service suspended',
      });
      setBlacklistedPins((prev) => [added, ...prev.filter((p) => p.pincode !== added.pincode)]);
      setNewPin('');
      setNewPinReason('');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to add blacklisted PIN');
    } finally {
      setAddingPin(false);
    }
  };

  const handleRemoveBlacklist = async (pin: string) => {
    if (!isSuperAdmin) {
      alert('Only SUPER_ADMIN users can modify blacklisted PIN codes.');
      return;
    }
    try {
      await shippingApi.adminRemoveBlacklistedPincode(pin);
      setBlacklistedPins((prev) => prev.filter((p) => p.pincode !== pin));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to remove blacklisted PIN');
    }
  };

  const handleUpdate = async (key: string, value: unknown, description?: string) => {
    if (!isSuperAdmin) {
      alert('Only SUPER_ADMIN users can modify system settings.');
      return;
    }
    setSavingKey(key);
    setSaveSuccess(null);
    setSaveError(null);
    try {
      await settingsApi.updateSetting(key, value, description);
      setValues((prev) => ({ ...prev, [key]: value }));
      setSaveSuccess(`Setting "${key}" updated successfully.`);
      setTimeout(() => setSaveSuccess(null), 3000);
      void loadSettings();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to update setting');
    } finally {
      setSavingKey(null);
    }
  };

  const handleInspectPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inspectPin.trim().replace(/\D/g, '');
    if (clean.length !== 6) {
      setInspectError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    setInspectingPin(true);
    setInspectError(null);
    setInspectedResult(null);
    try {
      const res = await lookupPincode(clean);
      if (res && res.success) {
        setInspectedResult(res);
      } else {
        setInspectError(res?.error || 'Unable to inspect this PIN code.');
      }
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : 'Inspection query failed.');
    } finally {
      setInspectingPin(false);
    }
  };

  return (
    <div
      id="admin-settings-page"
      style={{ maxWidth: '960px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '0.5rem 0' }}
    >
      <div>
        <div style={{ marginBottom: '0.75rem' }}>
          <Link
            to="/admin"
            id="settings-back-to-dashboard"
            aria-label="Return to Admin Dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: '#073327',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '0.875rem',
              transition: 'color 0.15s ease',
            }}
          >
            ← Back to Admin Dashboard
          </Link>
        </div>
        <h1
          style={{
            fontSize: '1.75rem',
            fontWeight: 800,
            color: '#073327',
            margin: 0,
            fontFamily: 'serif',
          }}
        >
          System &amp; Store Settings
        </h1>
        <p
          style={{
            fontSize: '0.875rem',
            color: '#7C7267',
            marginTop: '0.375rem',
            marginBottom: 0,
          }}
        >
          Configure operational policies, order rules, cancellation windows, and platform parameters.
        </p>
      </div>

      {/* Role Notice */}
      {!isSuperAdmin && (
        <div
          style={{
            backgroundColor: '#FBF5E8',
            border: '1px solid #F1E3CD',
            borderRadius: '0.75rem',
            padding: '1rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <span style={{ fontSize: '1.25rem' }}>ℹ️</span>
          <div>
            <strong style={{ color: '#9A6A15', fontSize: '0.9rem' }}>Read-Only Mode</strong>
            <p style={{ margin: 0, color: '#7C7267', fontSize: '0.825rem' }}>
              You are currently viewing settings as an ADMIN. Modifying configuration requires SUPER_ADMIN authority.
            </p>
          </div>
        </div>
      )}

      {/* Status Alerts */}
      {saveSuccess && (
        <div
          role="status"
          style={{
            backgroundColor: '#EBF5EE',
            border: '1px solid #B8DEC8',
            borderRadius: '0.75rem',
            padding: '0.85rem 1.25rem',
            color: '#0F5132',
            fontSize: '0.875rem',
            fontWeight: 700,
          }}
        >
          ✓ {saveSuccess}
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          style={{
            backgroundColor: '#FBECEB',
            border: '1px solid #F1BCB9',
            borderRadius: '0.75rem',
            padding: '0.85rem 1.25rem',
            color: '#8A2525',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          ✕ {saveError}
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            backgroundColor: '#FBECEB',
            border: '1px solid #F1BCB9',
            borderRadius: '0.75rem',
            padding: '1.5rem',
            color: '#8A2525',
          }}
        >
          <h3 style={{ margin: '0 0 0.5rem 0', fontFamily: 'serif' }}>Failed to load settings</h3>
          <p style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {loading ? (
        <div
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '1rem',
            padding: '3rem',
            textAlign: 'center',
            color: '#7C7267',
            border: '1px solid #E8DFD1',
            boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
          }}
        >
          Loading system settings...
        </div>
      ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Section 0: Master Feature Flags (Super Admin Control) */}
            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1px solid #E8DFD1',
                borderRadius: '1rem',
                padding: '1.5rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={28} opacity={0.2} />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#073327', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', fontFamily: 'serif' }}>
                  🚀 Master Feature Flags (Platform Switches)
                </h2>
                <span
                  style={{
                    backgroundColor: '#FAF0DC',
                    color: '#9A6A15',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    padding: '0.25rem 0.65rem',
                    borderRadius: '9999px',
                    border: '1px solid #F1E3CD',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  Super Admin
                </span>
              </div>
              <p style={{ fontSize: '0.825rem', color: '#7C7267', margin: '0 0 1.25rem 0', lineHeight: '1.45' }}>
                Dynamic real-time feature switches. Toggle authentication providers, coupons, and returns on and off for the entire store.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Flag 1: Mobile Phone OTP */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '0.625rem',
                    border: '1px solid #E8DFD1',
                  }}
                >
                  <div style={{ maxWidth: '75%' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#073327', display: 'block', fontWeight: 700 }}>
                      📱 Customer Phone OTP Login &amp; Registration
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#7C7267' }}>
                      Allows customers to authenticate using 10-digit Indian mobile numbers and secure 6-digit SMS OTP verification (Zero-cost tier).
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      disabled={!isSuperAdmin || savingKey === 'features.auth.phone_otp'}
                      onClick={() =>
                        void handleUpdate(
                          'features.auth.phone_otp',
                          values['features.auth.phone_otp'] === false ? true : false,
                          'Enables mobile phone number + 6-digit OTP authentication & registration on customer portal.'
                        )
                      }
                      style={{
                        padding: '0.45rem 1.15rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        borderRadius: '9999px',
                        border: values['features.auth.phone_otp'] !== false ? 'none' : '1px solid #E8DFD1',
                        cursor: isSuperAdmin ? 'pointer' : 'not-allowed',
                        background: values['features.auth.phone_otp'] !== false ? 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)' : '#FAF8F4',
                        color: values['features.auth.phone_otp'] !== false ? '#ffffff' : '#7C7267',
                        transition: 'all 0.15s ease',
                        boxShadow: values['features.auth.phone_otp'] !== false ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                      }}
                    >
                      {savingKey === 'features.auth.phone_otp' ? 'Updating...' : values['features.auth.phone_otp'] !== false ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>

                {/* Flag 2: Google 1-Tap / Social Auth */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '0.625rem',
                    border: '1px solid #E8DFD1',
                  }}
                >
                  <div style={{ maxWidth: '75%' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#073327', display: 'block', fontWeight: 700 }}>
                      🌐 Google 1-Tap &amp; Social Sign-In
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#7C7267' }}>
                      Allows instant customer login and auto-registration with verified Google OAuth profiles.
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      disabled={!isSuperAdmin || savingKey === 'features.auth.google'}
                      onClick={() =>
                        void handleUpdate(
                          'features.auth.google',
                          values['features.auth.google'] === false ? true : false,
                          'Enables Google 1-Tap & OAuth Social Sign-In for customers.'
                        )
                      }
                      style={{
                        padding: '0.45rem 1.15rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        borderRadius: '9999px',
                        border: values['features.auth.google'] !== false ? 'none' : '1px solid #E8DFD1',
                        cursor: isSuperAdmin ? 'pointer' : 'not-allowed',
                        background: values['features.auth.google'] !== false ? 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)' : '#FAF8F4',
                        color: values['features.auth.google'] !== false ? '#ffffff' : '#7C7267',
                        transition: 'all 0.15s ease',
                        boxShadow: values['features.auth.google'] !== false ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                      }}
                    >
                      {savingKey === 'features.auth.google' ? 'Updating...' : values['features.auth.google'] !== false ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>

                {/* Flag 3: Coupon Codes */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '0.625rem',
                    border: '1px solid #E8DFD1',
                  }}
                >
                  <div style={{ maxWidth: '75%' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#073327', display: 'block', fontWeight: 700 }}>
                      🏷️ Promotional Coupon Discounts
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#7C7267' }}>
                      Enables coupon promo code input, validation, and percentage/flat discounts in cart and checkout.
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      disabled={!isSuperAdmin || savingKey === 'features.ecommerce.coupons'}
                      onClick={() =>
                        void handleUpdate(
                          'features.ecommerce.coupons',
                          values['features.ecommerce.coupons'] === false ? true : false,
                          'Enables promotional discount codes & coupon application in cart and checkout.'
                        )
                      }
                      style={{
                        padding: '0.45rem 1.15rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        borderRadius: '9999px',
                        border: values['features.ecommerce.coupons'] !== false ? 'none' : '1px solid #E8DFD1',
                        cursor: isSuperAdmin ? 'pointer' : 'not-allowed',
                        background: values['features.ecommerce.coupons'] !== false ? 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)' : '#FAF8F4',
                        color: values['features.ecommerce.coupons'] !== false ? '#ffffff' : '#7C7267',
                        transition: 'all 0.15s ease',
                        boxShadow: values['features.ecommerce.coupons'] !== false ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                      }}
                    >
                      {savingKey === 'features.ecommerce.coupons' ? 'Updating...' : values['features.ecommerce.coupons'] !== false ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>

                {/* Flag 4: Customer Return / Claim Desk */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '0.625rem',
                    border: '1px solid #E8DFD1',
                  }}
                >
                  <div style={{ maxWidth: '75%' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#073327', display: 'block', fontWeight: 700 }}>
                      🔄 Self-Service Return &amp; Replacement Desk
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#7C7267' }}>
                      Enables customer order return/replacement requests with damage photo verification within 48h of delivery.
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      disabled={!isSuperAdmin || savingKey === 'features.ecommerce.returns'}
                      onClick={() =>
                        void handleUpdate(
                          'features.ecommerce.returns',
                          values['features.ecommerce.returns'] === false ? true : false,
                          'Enables customer-facing self-service return & replacement claim desk.'
                        )
                      }
                      style={{
                        padding: '0.45rem 1.15rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        borderRadius: '9999px',
                        border: values['features.ecommerce.returns'] !== false ? 'none' : '1px solid #E8DFD1',
                        cursor: isSuperAdmin ? 'pointer' : 'not-allowed',
                        background: values['features.ecommerce.returns'] !== false ? 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)' : '#FAF8F4',
                        color: values['features.ecommerce.returns'] !== false ? '#ffffff' : '#7C7267',
                        transition: 'all 0.15s ease',
                        boxShadow: values['features.ecommerce.returns'] !== false ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                      }}
                    >
                      {savingKey === 'features.ecommerce.returns' ? 'Updating...' : values['features.ecommerce.returns'] !== false ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 1: Order Cancellation Rules */}
            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1px solid #E8DFD1',
                borderRadius: '1rem',
                padding: '1.5rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={28} opacity={0.2} />
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', margin: '0 0 0.5rem 0', fontFamily: 'serif' }}>
                📦 Order Cancellation &amp; Customer Desk Rules
              </h2>
              <p style={{ fontSize: '0.825rem', color: '#7C7267', margin: '0 0 1.25rem 0', lineHeight: '1.45' }}>
                Control how customer cancellation requests are evaluated and processed by the system.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Rule 1: Require Approval */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '0.625rem',
                    border: '1px solid #E8DFD1',
                  }}
                >
                  <div style={{ maxWidth: '75%' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#073327', display: 'block', fontWeight: 700 }}>
                      Require Administrator Approval
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#7C7267' }}>
                      When enabled, customer cancellation requests must be verified and approved at the admin desk before order status changes to CANCELLED.
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      disabled={!isSuperAdmin || savingKey === 'order.cancellation.require_approval'}
                      onClick={() =>
                        void handleUpdate(
                          'order.cancellation.require_approval',
                          !values['order.cancellation.require_approval'],
                        )
                      }
                      style={{
                        padding: '0.45rem 1.15rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        borderRadius: '9999px',
                        border: values['order.cancellation.require_approval'] ? 'none' : '1px solid #E8DFD1',
                        cursor: isSuperAdmin ? 'pointer' : 'not-allowed',
                        background: values['order.cancellation.require_approval'] ? 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)' : '#FAF8F4',
                        color: values['order.cancellation.require_approval'] ? '#ffffff' : '#7C7267',
                        transition: 'all 0.15s ease',
                        boxShadow: values['order.cancellation.require_approval'] ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                      }}
                    >
                      {values['order.cancellation.require_approval'] ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>

                {/* Rule 2: Allowed Before Packed */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '0.625rem',
                    border: '1px solid #E8DFD1',
                  }}
                >
                  <div style={{ maxWidth: '75%' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#073327', display: 'block', fontWeight: 700 }}>
                      Restrict to Pre-Dispatch Orders
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#7C7267' }}>
                      Automatically blocks customer cancellation if an order has already entered PACKED, READY_TO_SHIP, or SHIPPED status.
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      disabled={!isSuperAdmin || savingKey === 'order.cancellation.allowed_before_packed'}
                      onClick={() =>
                        void handleUpdate(
                          'order.cancellation.allowed_before_packed',
                          !values['order.cancellation.allowed_before_packed'],
                        )
                      }
                      style={{
                        padding: '0.45rem 1.15rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        borderRadius: '9999px',
                        border: values['order.cancellation.allowed_before_packed'] ? 'none' : '1px solid #E8DFD1',
                        cursor: isSuperAdmin ? 'pointer' : 'not-allowed',
                        background: values['order.cancellation.allowed_before_packed'] ? 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)' : '#FAF8F4',
                        color: values['order.cancellation.allowed_before_packed'] ? '#ffffff' : '#7C7267',
                        transition: 'all 0.15s ease',
                        boxShadow: values['order.cancellation.allowed_before_packed'] ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                      }}
                    >
                      {values['order.cancellation.allowed_before_packed'] ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>

                {/* Rule 3: Time Window Hours */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '0.625rem',
                    border: '1px solid #E8DFD1',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ maxWidth: '70%' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#073327', display: 'block', fontWeight: 700 }}>
                      Cancellation Window (Hours)
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#7C7267' }}>
                      Maximum elapsed time in hours following order placement during which cancellation can be requested.
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="number"
                      min="1"
                      max="72"
                      value={Number(values['order.cancellation.time_window_hours'] ?? 2)}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          ['order.cancellation.time_window_hours']: parseInt(e.target.value, 10) || 1,
                        }))
                      }
                      disabled={!isSuperAdmin}
                      style={{
                        width: '70px',
                        padding: '0.45rem 0.5rem',
                        borderRadius: '0.375rem',
                        border: '1px solid #E8DFD1',
                        backgroundColor: '#FFFFFF',
                        color: '#2A2521',
                        fontSize: '0.85rem',
                        textAlign: 'center',
                        outline: 'none',
                      }}
                    />
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleUpdate(
                            'order.cancellation.time_window_hours',
                            values['order.cancellation.time_window_hours'],
                          )
                        }
                        style={{
                          padding: '0.45rem 0.85rem',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          background: 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)',
                          color: '#ffffff',
                          borderRadius: '0.375rem',
                          border: 'none',
                          cursor: 'pointer',
                          boxShadow: '0 2px 4px rgba(7, 51, 39, 0.15)',
                        }}
                      >
                        Save
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Returns & Quality Inspection */}
            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1px solid #E8DFD1',
                borderRadius: '1rem',
                padding: '1.5rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={28} opacity={0.2} />
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', margin: '0 0 0.5rem 0', fontFamily: 'serif' }}>
                🛡️ Quality Guarantee &amp; Returns Policy
              </h2>
              <p style={{ fontSize: '0.825rem', color: '#7C7267', margin: '0 0 1.25rem 0', lineHeight: '1.45' }}>
                Cold-pressed oils are perishable items with stringent food-safety transit standards.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '0.625rem',
                    border: '1px solid #E8DFD1',
                  }}
                >
                  <div style={{ maxWidth: '75%' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#073327', display: 'block', fontWeight: 700 }}>
                      Require Photographic Evidence
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#7C7267' }}>
                      Mandates customer upload of bottle seal or transit damage photo before replacement review.
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      disabled={!isSuperAdmin || savingKey === 'order.returns.require_evidence'}
                      onClick={() =>
                        void handleUpdate(
                          'order.returns.require_evidence',
                          !values['order.returns.require_evidence'],
                        )
                      }
                      style={{
                        padding: '0.45rem 1.15rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        borderRadius: '9999px',
                        border: values['order.returns.require_evidence'] ? 'none' : '1px solid #E8DFD1',
                        cursor: isSuperAdmin ? 'pointer' : 'not-allowed',
                        background: values['order.returns.require_evidence'] ? 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)' : '#FAF8F4',
                        color: values['order.returns.require_evidence'] ? '#ffffff' : '#7C7267',
                        transition: 'all 0.15s ease',
                        boxShadow: values['order.returns.require_evidence'] ? '0 2px 6px rgba(7, 51, 39, 0.15)' : 'none',
                      }}
                    >
                      {values['order.returns.require_evidence'] ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    backgroundColor: '#FAF8F4',
                    borderRadius: '0.625rem',
                    border: '1px solid #E8DFD1',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ maxWidth: '70%' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#073327', display: 'block', fontWeight: 700 }}>
                      Transit Damage Reporting Window (Hours)
                    </strong>
                    <span style={{ fontSize: '0.8rem', color: '#7C7267' }}>
                      Time allowed after courier delivery timestamp to report leakage or broken glass.
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="number"
                      min="12"
                      max="168"
                      value={Number(values['order.returns.time_limit_hours'] ?? 48)}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          ['order.returns.time_limit_hours']: parseInt(e.target.value, 10) || 24,
                        }))
                      }
                      disabled={!isSuperAdmin}
                      style={{
                        width: '70px',
                        padding: '0.45rem 0.5rem',
                        borderRadius: '0.375rem',
                        border: '1px solid #E8DFD1',
                        backgroundColor: '#FFFFFF',
                        color: '#2A2521',
                        fontSize: '0.85rem',
                        textAlign: 'center',
                        outline: 'none',
                      }}
                    />
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleUpdate(
                            'order.returns.time_limit_hours',
                            values['order.returns.time_limit_hours'],
                          )
                        }
                        style={{
                          padding: '0.45rem 0.85rem',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          background: 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)',
                          color: '#ffffff',
                          borderRadius: '0.375rem',
                          border: 'none',
                          cursor: 'pointer',
                          boxShadow: '0 2px 4px rgba(7, 51, 39, 0.15)',
                        }}
                      >
                        Save
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 4: Multi-Courier Logistics & Routing Engine */}
            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                border: '1px solid #E8DFD1',
                borderRadius: '1rem',
                padding: '1.5rem',
                boxShadow: '0 4px 16px rgba(7, 51, 39, 0.04)',
                overflow: 'hidden',
              }}
            >
              <ArtisanalFoliageCorner size={28} opacity={0.2} />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#073327', margin: 0, fontFamily: 'serif' }}>
                  🚚 Multi-Courier Logistics &amp; Dynamic Carrier Routing
                </h2>
                <span
                  style={{
                    backgroundColor: '#EBF5EE',
                    color: '#0F5132',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '0.25rem 0.65rem',
                    borderRadius: '9999px',
                    border: '1px solid #B8DEC8',
                  }}
                >
                  100% Online Prepaid Only
                </span>
              </div>
              <p style={{ fontSize: '0.825rem', color: '#7C7267', margin: '0 0 1.25rem 0', lineHeight: '1.45' }}>
                Carrier rate-shopping engine rankings: (Courier Cost × 0.6) + (Transit Hours × 0.4). Orders ≥ 5 kg automatically switch to Heavy Surface Logistics. Cash on Delivery (COD) is strictly disabled across the platform.
              </p>

              {/* Carrier Partners List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <strong style={{ fontSize: '0.9rem', color: '#073327', fontWeight: 700 }}>Active Carriers &amp; Gateways</strong>
                {couriers.length === 0 ? (
                  <div style={{ fontSize: '0.825rem', color: '#7C7267' }}>Loading courier partners...</div>
                ) : (
                  couriers.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.85rem 1rem',
                        backgroundColor: '#FAF8F4',
                        borderRadius: '0.625rem',
                        border: '1px solid #E8DFD1',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <strong style={{ fontSize: '0.875rem', color: '#073327', fontWeight: 700 }}>{c.name}</strong>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '0.15rem 0.45rem',
                              borderRadius: '0.25rem',
                              backgroundColor: c.isSurfaceHeavy ? '#EDF4F8' : '#EBF5EE',
                              color: c.isSurfaceHeavy ? '#15465E' : '#0F5132',
                              border: `1px solid ${c.isSurfaceHeavy ? '#C4DDE9' : '#B8DEC8'}`,
                            }}
                          >
                            {c.isSurfaceHeavy ? 'Heavy Surface (≥ 5 kg)' : 'Express Parcel (< 5 kg)'}
                          </span>
                        </div>
                        <span style={{ fontSize: '0.775rem', color: '#7C7267' }}>
                          Code: {c.code} • Priority: #{c.priority}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!isSuperAdmin || togglingCourierId === c.id}
                        onClick={() => void handleToggleCourier(c)}
                        style={{
                          padding: '0.45rem 1rem',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          borderRadius: '9999px',
                          border: c.isActive ? 'none' : '1px solid #E8DFD1',
                          cursor: isSuperAdmin ? 'pointer' : 'not-allowed',
                          background: c.isActive ? 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)' : '#FAF8F4',
                          color: c.isActive ? '#ffffff' : '#7C7267',
                          transition: 'all 0.15s ease',
                          boxShadow: c.isActive ? '0 2px 4px rgba(7, 51, 39, 0.15)' : 'none',
                        }}
                      >
                        {togglingCourierId === c.id ? 'Updating…' : c.isActive ? 'Active' : 'Disabled'}
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Blacklisted Non-Serviceable Pincodes */}
              <div style={{ borderTop: '1px solid #E8DFD1', paddingTop: '1.25rem' }}>
                <strong style={{ fontSize: '0.9rem', color: '#073327', display: 'block', marginBottom: '0.5rem', fontWeight: 700 }}>
                  Restricted / Blacklisted PIN Codes
                </strong>
                <p style={{ fontSize: '0.775rem', color: '#7C7267', margin: '0 0 0.85rem 0' }}>
                  Orders to these PIN codes are immediately blocked at the estimator with an informative explanation.
                </p>

                {isSuperAdmin && (
                  <form onSubmit={(e) => void handleAddBlacklist(e)} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="6-digit PIN"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      style={{
                        padding: '0.45rem 0.65rem',
                        fontSize: '0.85rem',
                        border: '1px solid #E8DFD1',
                        borderRadius: '0.375rem',
                        backgroundColor: '#FFFFFF',
                        color: '#2A2521',
                        width: '120px',
                        outline: 'none',
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Reason for restriction"
                      value={newPinReason}
                      onChange={(e) => setNewPinReason(e.target.value)}
                      style={{
                        padding: '0.45rem 0.65rem',
                        fontSize: '0.85rem',
                        border: '1px solid #E8DFD1',
                        borderRadius: '0.375rem',
                        backgroundColor: '#FFFFFF',
                        color: '#2A2521',
                        flex: 1,
                        minWidth: '180px',
                        outline: 'none',
                      }}
                    />
                    <button
                      type="submit"
                      disabled={addingPin || newPin.trim().length !== 6}
                      style={{
                        padding: '0.45rem 0.85rem',
                        backgroundColor: '#8A2525',
                        color: '#ffffff',
                        fontSize: '0.825rem',
                        fontWeight: 700,
                        border: 'none',
                        borderRadius: '0.375rem',
                        cursor: addingPin || newPin.trim().length !== 6 ? 'not-allowed' : 'pointer',
                        opacity: addingPin || newPin.trim().length !== 6 ? 0.65 : 1,
                        boxShadow: '0 2px 4px rgba(138, 37, 37, 0.2)',
                      }}
                    >
                      {addingPin ? 'Adding…' : '+ Add Restriction'}
                    </button>
                  </form>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {blacklistedPins.length === 0 ? (
                    <span style={{ fontSize: '0.8rem', color: '#7C7267' }}>No PIN codes are currently blacklisted. Universal pan-India service active.</span>
                  ) : (
                    blacklistedPins.map((bp) => (
                      <div
                        key={bp.pincode}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          backgroundColor: '#FBECEB',
                          border: '1px solid #F1BCB9',
                          borderRadius: '0.375rem',
                          padding: '0.35rem 0.65rem',
                          fontSize: '0.8rem',
                        }}
                      >
                        <strong style={{ color: '#8A2525' }}>{bp.pincode}</strong>
                        <span style={{ color: '#8A2525' }}>({bp.reason})</span>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveBlacklist(bp.pincode)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#8A2525',
                              cursor: 'pointer',
                              fontWeight: 700,
                              padding: 0,
                              marginLeft: '0.25rem',
                            }}
                            title="Remove restriction"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Inspector Sub-tool: PIN Code & Locality Intelligence */}
              <div
                id="admin-pincode-inspector"
                style={{
                  marginTop: '1.5rem',
                  padding: '1.25rem',
                  backgroundColor: '#FAF8F4',
                  borderRadius: '0.75rem',
                  border: '1px solid #E8DFD1',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '1.15rem' }}>🔍</span>
                  <strong style={{ fontSize: '0.95rem', color: '#073327', fontFamily: 'serif', fontWeight: 800 }}>
                    PIN Code &amp; Locality Intelligence Inspector
                  </strong>
                </div>
                <p style={{ fontSize: '0.8rem', color: '#7C7267', margin: '0 0 1rem 0', lineHeight: '1.45' }}>
                  Test and inspect real-time postal area coverage, state/circle detection, classification zone, and courier serviceability across any 6-digit Indian PIN code.
                </p>

                <form onSubmit={handleInspectPin} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="Enter 6-digit PIN (e.g. 560102)"
                    value={inspectPin}
                    onChange={(e) => setInspectPin(e.target.value)}
                    style={{
                      padding: '0.5rem 0.85rem',
                      borderRadius: '0.5rem',
                      border: '1px solid #E8DFD1',
                      fontSize: '0.875rem',
                      width: '240px',
                      backgroundColor: '#FFFFFF',
                      color: '#2A2521',
                      outline: 'none',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={inspectingPin || inspectPin.trim().length !== 6}
                    style={{
                      padding: '0.5rem 1.15rem',
                      background: 'linear-gradient(135deg, #073327 0%, #0D4E3A 100%)',
                      color: '#ffffff',
                      fontSize: '0.825rem',
                      fontWeight: 700,
                      border: 'none',
                      borderRadius: '0.5rem',
                      cursor: inspectingPin || inspectPin.trim().length !== 6 ? 'not-allowed' : 'pointer',
                      opacity: inspectingPin || inspectPin.trim().length !== 6 ? 0.65 : 1,
                      boxShadow: '0 2px 4px rgba(7, 51, 39, 0.15)',
                    }}
                  >
                    {inspectingPin ? 'Inspecting…' : 'Inspect PIN Code'}
                  </button>
                </form>

                {inspectError && (
                  <div style={{ color: '#8A2525', fontSize: '0.825rem', marginBottom: '0.75rem', fontWeight: 600 }}>
                    ⚠️ {inspectError}
                  </div>
                )}

                {inspectedResult && (
                  <div
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #E8DFD1',
                      borderRadius: '0.625rem',
                      padding: '1.15rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.65rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <strong style={{ fontSize: '1rem', color: '#073327' }}>
                          PIN {inspectedResult.pincode}: {inspectedResult.district}, {inspectedResult.state}
                        </strong>
                        {inspectedResult.circle && (
                          <span style={{ fontSize: '0.8rem', color: '#7C7267', marginLeft: '0.5rem' }}>
                            ({inspectedResult.circle} Circle)
                          </span>
                        )}
                      </div>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '999px',
                          backgroundColor: inspectedResult.zoneType === 'METRO' ? '#EDF4F8' : '#EBF5EE',
                          color: inspectedResult.zoneType === 'METRO' ? '#15465E' : '#0F5132',
                          border: `1px solid ${inspectedResult.zoneType === 'METRO' ? '#C4DDE9' : '#B8DEC8'}`,
                        }}
                      >
                        Zone: {inspectedResult.zoneType || 'Standard'}
                      </span>
                    </div>

                    {inspectedResult.areas && inspectedResult.areas.length > 0 && (
                      <div>
                        <span style={{ fontSize: '0.775rem', color: '#5C554D', fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>
                          Constituent Localities &amp; Branch Post Offices ({inspectedResult.areas.length}):
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                          {inspectedResult.areas.map((a) => (
                            <span
                              key={a}
                              style={{
                                fontSize: '0.75rem',
                                padding: '0.2rem 0.5rem',
                                backgroundColor: '#FAF8F4',
                                color: '#5C554D',
                                borderRadius: '4px',
                                border: '1px solid #E8DFD1',
                              }}
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.8rem', marginTop: '0.25rem', paddingTop: '0.5rem', borderTop: '1px solid #E8DFD1' }}>
                      <span style={{ color: inspectedResult.isBlacklisted ? '#8A2525' : '#0F5132', fontWeight: 700 }}>
                        {inspectedResult.isBlacklisted ? '✕ Blacklisted from Delivery' : '✓ Active & Serviceable for Delivery'}
                      </span>
                      {isSuperAdmin && !inspectedResult.isBlacklisted && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewPin(inspectedResult.pincode);
                            setNewPinReason('Admin restricted');
                          }}
                          style={{
                            fontSize: '0.75rem',
                            color: '#8A2525',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            textDecoration: 'underline',
                            fontWeight: 600,
                          }}
                        >
                          Add to blacklist
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
  );
}
