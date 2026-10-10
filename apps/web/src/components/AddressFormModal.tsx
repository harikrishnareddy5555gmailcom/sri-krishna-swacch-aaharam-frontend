import React, { useState, useEffect } from 'react';
import { AddressLabel } from '@vishkaraa/types';
import { Modal } from './Modal.js';
import { usersApi } from '../api/users.js';
import type { UserAddress, CreateAddressPayload } from '../api/users.js';
import { lookupPincode } from '../api/pincode.js';

export interface AddressFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (address: UserAddress) => void;
  addressToEdit?: UserAddress | null;
}

export function AddressFormModal({
  isOpen,
  onClose,
  onSuccess,
  addressToEdit,
}: AddressFormModalProps): React.ReactElement | null {
  const [label, setLabel] = useState<AddressLabel>(AddressLabel.HOME);
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('IN');
  const [isDefault, setIsDefault] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDetectingPincode, setIsDetectingPincode] = useState(false);
  const [detectedPincodeInfo, setDetectedPincodeInfo] = useState<string | null>(null);
  const [detectedAreas, setDetectedAreas] = useState<string[]>([]);

  useEffect(() => {
    if (addressToEdit) {
      setLabel(addressToEdit.label || AddressLabel.HOME);
      setRecipientName(addressToEdit.recipientName || addressToEdit.fullName || '');
      setPhone(addressToEdit.phone || '');
      setLine1(addressToEdit.line1 || '');
      setLine2(addressToEdit.line2 || '');
      setLandmark(addressToEdit.landmark || '');
      setCity(addressToEdit.city || '');
      setState(addressToEdit.state || '');
      setPostalCode(addressToEdit.postalCode || '');
      setCountry(addressToEdit.country || 'IN');
      setIsDefault(Boolean(addressToEdit.isDefault));
    } else {
      setLabel(AddressLabel.HOME);
      setRecipientName('');
      setPhone('');
      setLine1('');
      setLine2('');
      setLandmark('');
      setCity('');
      setState('');
      setPostalCode('');
      setCountry('IN');
      setIsDefault(false);
    }
    setFieldErrors({});
    setApiError(null);
    setDetectedPincodeInfo(null);
  }, [addressToEdit, isOpen]);

  // Auto-detect City, State, and Areas using India Postal Directory API
  useEffect(() => {
    const clean = postalCode.trim().replace(/\D/g, '');
    if (clean.length === 6) {
      let active = true;
      setIsDetectingPincode(true);
      lookupPincode(clean)
        .then((res) => {
          if (!active) return;
          setIsDetectingPincode(false);
          if (res.success && res.district && res.state) {
            setCity((prev) => (!prev.trim() || prev === res.district ? res.district! : prev));
            setState((prev) => (!prev.trim() || prev === res.state ? res.state! : prev));
            const areaNames = res.areas || [];
            setDetectedAreas(areaNames);
            const areaPrefix = res.primaryArea ? `${res.primaryArea}, ` : '';
            setDetectedPincodeInfo(`${areaPrefix}${res.district}, ${res.state}`);

            // If line2 (area) is empty and we have a primary area, auto-fill it
            if (res.primaryArea && !line2.trim()) {
              setLine2(res.primaryArea);
            }

            setFieldErrors((prev) => {
              const updated = { ...prev };
              delete updated.postalCode;
              delete updated.city;
              delete updated.state;
              return updated;
            });
          } else {
            setDetectedPincodeInfo(null);
            setDetectedAreas([]);
          }
        })
        .catch(() => {
          if (active) {
            setIsDetectingPincode(false);
            setDetectedAreas([]);
          }
        });
      return () => {
        active = false;
      };
    } else {
      setDetectedPincodeInfo(null);
      setDetectedAreas([]);
    }
  }, [postalCode]);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!recipientName.trim()) {
      errs.recipientName = 'Recipient name is required';
    } else if (recipientName.trim().length > 100) {
      errs.recipientName = 'Recipient name cannot exceed 100 characters';
    }

    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (!phone.trim()) {
      errs.phone = 'Phone number is required';
    } else if (cleanPhone.length < 10) {
      errs.phone = 'Please enter a valid 10-digit mobile number';
    }

    if (!line1.trim()) {
      errs.line1 = 'Address line 1 is required';
    }

    if (!city.trim()) {
      errs.city = 'City is required';
    }

    if (!state.trim()) {
      errs.state = 'State is required';
    }

    const cleanPostal = postalCode.trim();
    if (!cleanPostal) {
      errs.postalCode = 'Postal / PIN code is required';
    } else if (!/^\d{6}$/.test(cleanPostal)) {
      errs.postalCode = 'PIN code must be a 6-digit number';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!validate()) return;

    try {
      setIsSubmitting(true);
      setApiError(null);

      const payload: CreateAddressPayload = {
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        line1: line1.trim(),
        line2: line2.trim() || undefined,
        landmark: landmark.trim() || undefined,
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
        country: country.trim() || 'IN',
        label,
        isDefault,
      };

      let saved: UserAddress;
      if (addressToEdit) {
        const res = await usersApi.updateAddress(addressToEdit.id, payload);
        saved = res.data;
      } else {
        const res = await usersApi.createAddress(payload);
        saved = res.data;
      }

      onSuccess(saved);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save address';
      setApiError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = addressToEdit ? 'Edit Delivery Address' : 'Add New Delivery Address';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="560px">
      <form
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        noValidate
        style={{ padding: '0.5rem 0' }}
      >
        {apiError && (
          <div
            data-testid="address-form-error"
            style={{
              padding: '0.75rem 1rem',
              backgroundColor: '#fee2e2',
              color: '#991b1b',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              marginBottom: '1rem',
              border: '1px solid #fecaca',
            }}
          >
            {apiError}
          </div>
        )}

        {/* Address Label Selector */}
        <div style={{ marginBottom: '1.25rem' }}>
          <label
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: 600,
              color: '#374151',
              marginBottom: '0.5rem',
            }}
          >
            Address Label
          </label>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {[
              { val: AddressLabel.HOME, label: '🏠 Home' },
              { val: AddressLabel.WORK, label: '🏢 Work' },
              { val: AddressLabel.OTHER, label: '📍 Other' },
            ].map((item) => (
              <button
                key={item.val}
                type="button"
                data-testid={`label-option-${item.val}`}
                onClick={() => setLabel(item.val)}
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: label === item.val ? 600 : 400,
                  borderRadius: '0.375rem',
                  border: label === item.val ? '2px solid #059669' : '1px solid #d1d5db',
                  backgroundColor: label === item.val ? '#ecfdf5' : '#ffffff',
                  color: label === item.val ? '#065f46' : '#374151',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease-in-out',
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Recipient Name & Phone */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label
              htmlFor="address-recipient-name"
              style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.35rem' }}
            >
              Recipient Full Name *
            </label>
            <input
              id="address-recipient-name"
              data-testid="input-recipient-name"
              type="text"
              required
              value={recipientName}
              onChange={(e) => {
                setRecipientName(e.target.value);
                if (fieldErrors.recipientName) {
                  setFieldErrors((prev) => ({ ...prev, recipientName: '' }));
                }
              }}
              placeholder="e.g. Ananya Sharma"
              style={{
                width: '100%',
                padding: '0.625rem',
                border: fieldErrors.recipientName ? '1px solid #dc2626' : '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                boxSizing: 'border-box',
              }}
            />
            {fieldErrors.recipientName && (
              <p data-testid="error-recipient-name" style={{ color: '#dc2626', fontSize: '0.75rem', margin: '0.25rem 0 0 0' }}>
                {fieldErrors.recipientName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="address-phone"
              style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.35rem' }}
            >
              Contact Phone Number *
            </label>
            <input
              id="address-phone"
              data-testid="input-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) {
                  setFieldErrors((prev) => ({ ...prev, phone: '' }));
                }
              }}
              placeholder="10-digit mobile number"
              style={{
                width: '100%',
                padding: '0.625rem',
                border: fieldErrors.phone ? '1px solid #dc2626' : '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                boxSizing: 'border-box',
              }}
            />
            {fieldErrors.phone && (
              <p data-testid="error-phone" style={{ color: '#dc2626', fontSize: '0.75rem', margin: '0.25rem 0 0 0' }}>
                {fieldErrors.phone}
              </p>
            )}
          </div>
        </div>

        {/* Address Line 1 */}
        <div style={{ marginBottom: '1rem' }}>
          <label
            htmlFor="address-line1"
            style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.35rem' }}
          >
            Address Line 1 (Flat, House no., Building, Street) *
          </label>
          <input
            id="address-line1"
            data-testid="input-line1"
            type="text"
            required
            value={line1}
            onChange={(e) => {
              setLine1(e.target.value);
              if (fieldErrors.line1) {
                setFieldErrors((prev) => ({ ...prev, line1: '' }));
              }
            }}
            placeholder="e.g. Flat 402, Green Meadows"
            style={{
              width: '100%',
              padding: '0.625rem',
              border: fieldErrors.line1 ? '1px solid #dc2626' : '1px solid #d1d5db',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              boxSizing: 'border-box',
            }}
          />
          {fieldErrors.line1 && (
            <p data-testid="error-line1" style={{ color: '#dc2626', fontSize: '0.75rem', margin: '0.25rem 0 0 0' }}>
              {fieldErrors.line1}
            </p>
          )}
        </div>

        {/* Address Line 2 & Landmark */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label
              htmlFor="address-line2"
              style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.35rem' }}
            >
              Address Line 2 (Area, Colony, Road) <span style={{ color: '#6b7280' }}>(Optional)</span>
            </label>
            <input
              id="address-line2"
              data-testid="input-line2"
              type="text"
              value={line2}
              onChange={(e) => setLine2(e.target.value)}
              placeholder="e.g. 14th Main, HSR Layout"
              style={{
                width: '100%',
                padding: '0.625rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label
              htmlFor="address-landmark"
              style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.35rem' }}
            >
              Landmark <span style={{ color: '#6b7280' }}>(Optional)</span>
            </label>
            <input
              id="address-landmark"
              data-testid="input-landmark"
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g. Near BDA Complex"
              style={{
                width: '100%',
                padding: '0.625rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        {/* City, State & PIN Code */}
        <div className="address-form-modal-location-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div>
            <label
              htmlFor="address-city"
              style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.35rem' }}
            >
              City *
            </label>
            <input
              id="address-city"
              data-testid="input-city"
              type="text"
              required
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                if (fieldErrors.city) {
                  setFieldErrors((prev) => ({ ...prev, city: '' }));
                }
              }}
              placeholder="e.g. Bengaluru"
              style={{
                width: '100%',
                padding: '0.625rem',
                border: fieldErrors.city ? '1px solid #dc2626' : '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                boxSizing: 'border-box',
              }}
            />
            {fieldErrors.city && (
              <p data-testid="error-city" style={{ color: '#dc2626', fontSize: '0.75rem', margin: '0.25rem 0 0 0' }}>
                {fieldErrors.city}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="address-state"
              style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.35rem' }}
            >
              State *
            </label>
            <input
              id="address-state"
              data-testid="input-state"
              type="text"
              required
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                if (fieldErrors.state) {
                  setFieldErrors((prev) => ({ ...prev, state: '' }));
                }
              }}
              placeholder="e.g. Karnataka"
              style={{
                width: '100%',
                padding: '0.625rem',
                border: fieldErrors.state ? '1px solid #dc2626' : '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                boxSizing: 'border-box',
              }}
            />
            {fieldErrors.state && (
              <p data-testid="error-state" style={{ color: '#dc2626', fontSize: '0.75rem', margin: '0.25rem 0 0 0' }}>
                {fieldErrors.state}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="address-postal"
              style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, color: '#374151', marginBottom: '0.35rem' }}
            >
              PIN Code *
            </label>
            <input
              id="address-postal"
              data-testid="input-postal-code"
              type="text"
              required
              maxLength={6}
              value={postalCode}
              onChange={(e) => {
                setPostalCode(e.target.value);
                if (fieldErrors.postalCode) {
                  setFieldErrors((prev) => ({ ...prev, postalCode: '' }));
                }
              }}
              placeholder="6-digit PIN"
              style={{
                width: '100%',
                padding: '0.625rem',
                border: fieldErrors.postalCode ? '1px solid #dc2626' : '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                boxSizing: 'border-box',
              }}
            />
            {fieldErrors.postalCode && (
              <p data-testid="error-postal-code" style={{ color: '#dc2626', fontSize: '0.75rem', margin: '0.25rem 0 0 0' }}>
                {fieldErrors.postalCode}
              </p>
            )}
            {isDetectingPincode && (
              <p style={{ color: '#C48B28', fontSize: '0.72rem', margin: '0.25rem 0 0 0', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <span>Detecting location...</span>
              </p>
            )}
            {detectedPincodeInfo && !isDetectingPincode && (
              <p style={{ color: '#073327', fontSize: '0.72rem', fontWeight: 600, margin: '0.25rem 0 0 0', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <span>✓ Auto-detected: {detectedPincodeInfo}</span>
              </p>
            )}
            {detectedAreas.length > 1 && (
              <div style={{ marginTop: '0.35rem', display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.7rem', color: '#6b7280' }}>Localities:</span>
                {detectedAreas.slice(0, 4).map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setLine2(area)}
                    title={`Click to set ${area} as Area / Colony`}
                    style={{
                      fontSize: '0.7rem',
                      padding: '0.15rem 0.45rem',
                      borderRadius: '4px',
                      backgroundColor: line2 === area ? '#d1fae5' : '#f3f4f6',
                      color: line2 === area ? '#065f46' : '#374151',
                      border: line2 === area ? '1px solid #10b981' : '1px solid #d1d5db',
                      cursor: 'pointer',
                    }}
                  >
                    {area}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Default Checkbox */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <input
            id="address-is-default"
            data-testid="checkbox-is-default"
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            style={{ width: '1rem', height: '1rem', accentColor: '#059669', cursor: 'pointer' }}
          />
          <label htmlFor="address-is-default" style={{ fontSize: '0.875rem', color: '#374151', cursor: 'pointer' }}>
            Set as default delivery address
          </label>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button
            type="button"
            data-testid="btn-cancel-address"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: '0.625rem 1.25rem',
              backgroundColor: '#ffffff',
              color: '#374151',
              border: '1px solid #d1d5db',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              fontWeight: 500,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            data-testid="btn-submit-address"
            disabled={isSubmitting}
            style={{
              padding: '0.625rem 1.5rem',
              backgroundColor: '#059669',
              color: '#ffffff',
              border: 'none',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.7 : 1,
            }}
          >
            {isSubmitting ? 'Saving Address...' : addressToEdit ? 'Update Address' : 'Save Address'}
          </button>
        </div>

        <style>{`
          @media (max-width: 640px) {
            .address-form-modal-location-grid {
              grid-template-columns: 1fr !important;
              gap: 0.85rem !important;
            }
          }
        `}</style>
      </form>
    </Modal>
  );
}
