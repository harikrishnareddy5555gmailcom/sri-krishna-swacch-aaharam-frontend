import React from 'react';
import { Badge, type BadgeVariant } from './Badge.js';

/**
 * StatusBadge — Renders a semantic colored badge for entity statuses.
 *
 * Reuses the shared Badge component.
 * Supports order statuses, admin orders, invoices, shipments, and expenses.
 * Handles unknown statuses safely with fallback formatting.
 */

export type StatusValue = string;

interface StatusConfig {
  variant: BadgeVariant;
  label?: string;
  styleOverride?: React.CSSProperties;
}

const STATUS_MAP: Record<string, StatusConfig> = {
  // Order statuses
  CONFIRMED: {
    variant: 'info',
    styleOverride: {
      backgroundColor: 'hsl(204, 100%, 94%)',
      color: 'hsl(204, 80%, 30%)',
      border: '1px solid hsl(204, 80%, 80%)',
    },
  },
  PROCESSING: {
    variant: 'accent',
    styleOverride: {
      backgroundColor: 'hsl(270, 80%, 95%)',
      color: 'hsl(270, 60%, 40%)',
      border: '1px solid hsl(270, 60%, 80%)',
    },
  },
  SHIPPED: {
    variant: 'warning',
    styleOverride: {
      backgroundColor: 'hsl(38, 100%, 93%)',
      color: 'hsl(32, 90%, 38%)',
      border: '1px solid hsl(38, 80%, 75%)',
    },
  },
  DELIVERED: {
    variant: 'success',
  },
  CANCELLED: {
    variant: 'error',
  },
  REFUNDED: {
    variant: 'info',
  },
  PARTIALLY_REFUNDED: {
    variant: 'warning',
  },
  PENDING_PAYMENT: {
    variant: 'warning',
  },
  PAYMENT_FAILED: {
    variant: 'error',
  },

  // Invoice statuses
  DRAFT: {
    variant: 'neutral',
  },
  ISSUED: {
    variant: 'info',
  },
  PAID: {
    variant: 'success',
  },
  OVERDUE: {
    variant: 'error',
  },

  // Shipment statuses
  CREATED: {
    variant: 'neutral',
  },
  DISPATCHED: {
    variant: 'info',
  },
  IN_TRANSIT: {
    variant: 'warning',
  },
  OUT_FOR_DELIVERY: {
    variant: 'accent',
  },

  // Expense statuses
  PENDING: {
    variant: 'warning',
  },
  APPROVED: {
    variant: 'success',
  },
  REJECTED: {
    variant: 'error',
  },

  // User / general
  ACTIVE: {
    variant: 'success',
  },
  INACTIVE: {
    variant: 'neutral',
  },
  SUSPENDED: {
    variant: 'error',
  },
};

const DISPLAY_LABELS: Record<string, string> = {
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
  PARTIALLY_REFUNDED: 'Partially Refunded',
  PENDING_PAYMENT: 'Pending Payment',
  PAYMENT_FAILED: 'Payment Failed',
  DRAFT: 'Draft',
  ISSUED: 'Issued',
  PAID: 'Paid',
  OVERDUE: 'Overdue',
  CREATED: 'Created',
  DISPATCHED: 'Dispatched',
  IN_TRANSIT: 'In Transit',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  SUSPENDED: 'Suspended',
};

function formatUnknownStatus(status: string): string {
  if (!status) return 'Unknown';
  return status
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: StatusValue;
  /** Override the display label */
  label?: string;
  size?: 'sm' | 'md';
}

export function StatusBadge({
  status,
  label,
  size = 'sm',
  className = '',
  style,
  ...restProps
}: StatusBadgeProps): React.ReactElement {
  const normalizedKey = (status || '').toUpperCase().trim();
  const config = STATUS_MAP[normalizedKey] ?? {
    variant: 'neutral' as BadgeVariant,
  };

  const displayLabel = label ?? DISPLAY_LABELS[normalizedKey] ?? formatUnknownStatus(status);

  return (
    <Badge
      variant={config.variant}
      size={size}
      className={`status-badge ${className}`.trim()}
      style={{
        letterSpacing: '0.01em',
        ...(config.styleOverride || {}),
        ...style,
      }}
      {...restProps}
    >
      {displayLabel}
    </Badge>
  );
}
