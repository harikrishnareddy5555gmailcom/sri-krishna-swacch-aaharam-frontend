import React from 'react';
import { AddressLabel } from '@vishkaraa/types';
import type { UserAddress } from '../api/users.js';

export interface AddressCardProps {
  address: UserAddress;
  isSelected?: boolean;
  onSelect?: (address: UserAddress) => void;
  onEdit?: (address: UserAddress) => void;
  onDelete?: (address: UserAddress, targetElement?: HTMLElement) => void;
  onSetDefault?: (address: UserAddress) => void;
  isActionLoading?: boolean;
  selectable?: boolean;
}

export function AddressCard({
  address,
  isSelected = false,
  onSelect,
  onEdit,
  onDelete,
  onSetDefault,
  isActionLoading = false,
  selectable = false,
}: AddressCardProps): React.ReactElement {
  const getLabelBadge = (label: AddressLabel) => {
    switch (label) {
      case AddressLabel.WORK:
        return { text: '🏢 Work', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
      case AddressLabel.OTHER:
        return { text: '📍 Other', bg: '#f3f4f6', color: '#374151', border: '#e5e7eb' };
      case AddressLabel.HOME:
      default:
        return { text: '🏠 Home', bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' };
    }
  };

  const badgeStyle = getLabelBadge(address.label || AddressLabel.HOME);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (selectable && onSelect && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onSelect(address);
    }
  };

  return (
    <div
      data-testid={`address-card-${address.id}`}
      tabIndex={selectable ? 0 : undefined}
      role={selectable ? 'radio' : undefined}
      aria-checked={selectable ? isSelected : undefined}
      aria-label={`${address.label} address for ${address.recipientName}`}
      onClick={() => {
        if (selectable && onSelect) {
          onSelect(address);
        }
      }}
      onKeyDown={handleKeyDown}
      style={{
        backgroundColor: isSelected ? 'var(--color-primary-50, #f0fdf4)' : '#ffffff',
        border: isSelected
          ? '2px solid var(--color-primary-600, #059669)'
          : '1px solid var(--color-border, #e5e7eb)',
        borderRadius: '0.75rem',
        padding: '1.25rem',
        transition: 'all 0.15s ease-in-out',
        cursor: selectable ? 'pointer' : 'default',
        boxShadow: isSelected
          ? '0 4px 12px rgba(5, 150, 105, 0.12)'
          : '0 1px 3px rgba(0, 0, 0, 0.05)',
        position: 'relative',
        outline: 'none',
      }}
    >
      {/* Top Bar: Labels & Selection Indicator */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              padding: '0.2rem 0.6rem',
              borderRadius: '9999px',
              backgroundColor: badgeStyle.bg,
              color: badgeStyle.color,
              border: `1px solid ${badgeStyle.border}`,
            }}
          >
            {badgeStyle.text}
          </span>
          {address.isDefault && (
            <span
              data-testid={`default-badge-${address.id}`}
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                padding: '0.2rem 0.6rem',
                borderRadius: '9999px',
                backgroundColor: '#ecfdf5',
                color: '#065f46',
                border: '1px solid #a7f3d0',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
            >
              ✓ Default
            </span>
          )}
        </div>

        {selectable && (
          <div
            style={{
              width: '1.25rem',
              height: '1.25rem',
              borderRadius: '50%',
              border: isSelected ? '5px solid #059669' : '2px solid #9ca3af',
              backgroundColor: '#ffffff',
              transition: 'all 0.15s ease-in-out',
            }}
            aria-hidden="true"
          />
        )}
      </div>

      {/* Recipient Details */}
      <div style={{ marginBottom: '0.5rem' }}>
        <strong
          style={{
            fontSize: '1rem',
            color: '#111827',
            display: 'block',
            fontWeight: 600,
          }}
        >
          {address.recipientName}
        </strong>
        <span
          style={{
            fontSize: '0.875rem',
            color: '#4b5563',
            display: 'inline-block',
            marginTop: '0.15rem',
          }}
        >
          📞 {address.phone}
        </span>
      </div>

      {/* Street & Postal Address */}
      <div
        style={{
          fontSize: '0.875rem',
          color: '#374151',
          lineHeight: '1.45',
          marginBottom: '1rem',
        }}
      >
        <p style={{ margin: 0 }}>
          {address.line1}
          {address.line2 ? `, ${address.line2}` : ''}
        </p>
        {address.landmark && (
          <p style={{ margin: '0.2rem 0', color: '#6b7280', fontSize: '0.825rem' }}>
            Landmark: {address.landmark}
          </p>
        )}
        <p style={{ margin: 0, fontWeight: 500, color: '#1f2937' }}>
          {address.city}, {address.state} — {address.postalCode}
        </p>
      </div>

      {/* Actions Bar */}
      {(onEdit || onDelete || onSetDefault) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            paddingTop: '0.875rem',
            borderTop: '1px solid #f3f4f6',
            flexWrap: 'wrap',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {!address.isDefault && onSetDefault && (
            <button
              type="button"
              data-testid={`btn-set-default-${address.id}`}
              disabled={isActionLoading}
              onClick={() => onSetDefault(address)}
              style={{
                minHeight: '44px',
                minWidth: '44px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.5rem 0.75rem',
                background: 'none',
                border: '1px solid transparent',
                borderRadius: '0.375rem',
                color: '#059669',
                fontSize: '0.8125rem',
                fontWeight: 600,
                cursor: isActionLoading ? 'not-allowed' : 'pointer',
                textDecoration: 'underline',
              }}
            >
              Set as Default
            </button>
          )}

          {onEdit && (
            <button
              type="button"
              data-testid={`btn-edit-address-${address.id}`}
              disabled={isActionLoading}
              onClick={() => onEdit(address)}
              style={{
                minHeight: '44px',
                minWidth: '44px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.5rem 0.85rem',
                backgroundColor: '#f3f4f6',
                border: '1px solid #e5e7eb',
                color: '#374151',
                fontSize: '0.8125rem',
                fontWeight: 500,
                cursor: isActionLoading ? 'not-allowed' : 'pointer',
                borderRadius: '0.375rem',
              }}
            >
              ✏️ Edit
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              data-testid={`btn-delete-address-${address.id}`}
              disabled={isActionLoading}
              onClick={(e) => onDelete(address, e.currentTarget)}
              style={{
                minHeight: '44px',
                minWidth: '44px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.5rem 0.85rem',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#dc2626',
                fontSize: '0.8125rem',
                fontWeight: 600,
                cursor: isActionLoading ? 'not-allowed' : 'pointer',
                borderRadius: '0.375rem',
                marginLeft: 'auto',
              }}
            >
              🗑️ Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
}
