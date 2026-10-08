import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { FeatureKey } from '@vishkaraa/types';
import { PermissionGuard, FeatureGuard } from '../permissions/PermissionGuard';
import * as PermissionContextModule from '../permissions/PermissionContext';

describe('Frontend Permission Guards & Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('PermissionGuard component', () => {
    it('renders children when user possesses the required permission', () => {
      vi.spyOn(PermissionContextModule, 'usePermission').mockReturnValue({
        permissions: ['ORDERS.VIEW'],
        deniedPermissions: [],
        features: [],
        loading: false,
        can: (perm: string) => perm === 'ORDERS.VIEW',
        canAll: vi.fn(),
        canAny: vi.fn(),
        isFeatureEnabled: vi.fn(),
        refreshPermissions: vi.fn(),
      });

      render(
        <PermissionGuard permission="ORDERS.VIEW" fallback={<span>Access Denied</span>}>
          <button id="view-orders-btn">View Orders</button>
        </PermissionGuard>,
      );

      expect(screen.getByText('View Orders')).toBeTruthy();
      expect(screen.queryByText('Access Denied')).toBeNull();
    });

    it('renders fallback when user lacks the required permission', () => {
      vi.spyOn(PermissionContextModule, 'usePermission').mockReturnValue({
        permissions: ['ORDERS.VIEW'],
        deniedPermissions: [],
        features: [],
        loading: false,
        can: (perm: string) => perm === 'ORDERS.VIEW',
        canAll: vi.fn(),
        canAny: vi.fn(),
        isFeatureEnabled: vi.fn(),
        refreshPermissions: vi.fn(),
      });

      render(
        <PermissionGuard permission="REFUNDS.APPROVE" fallback={<span>Refund Action Denied</span>}>
          <button id="refund-btn">Approve Refund</button>
        </PermissionGuard>,
      );

      expect(screen.queryByText('Approve Refund')).toBeNull();
      expect(screen.getByText('Refund Action Denied')).toBeTruthy();
    });
  });

  describe('FeatureGuard component', () => {
    it('renders children when the feature is enabled', () => {
      vi.spyOn(PermissionContextModule, 'usePermission').mockReturnValue({
        permissions: [],
        deniedPermissions: [],
        features: [],
        loading: false,
        can: vi.fn(),
        canAll: vi.fn(),
        canAny: vi.fn(),
        isFeatureEnabled: (feat: FeatureKey) => feat === FeatureKey.ORDERS,
        refreshPermissions: vi.fn(),
      });

      render(
        <FeatureGuard feature={FeatureKey.ORDERS} fallback={<span>Feature Disabled</span>}>
          <div id="orders-module">Orders Dashboard</div>
        </FeatureGuard>,
      );

      expect(screen.getByText('Orders Dashboard')).toBeTruthy();
      expect(screen.queryByText('Feature Disabled')).toBeNull();
    });

    it('renders fallback when the feature is disabled', () => {
      vi.spyOn(PermissionContextModule, 'usePermission').mockReturnValue({
        permissions: [],
        deniedPermissions: [],
        features: [],
        loading: false,
        can: vi.fn(),
        canAll: vi.fn(),
        canAny: vi.fn(),
        isFeatureEnabled: (feat: FeatureKey) => feat !== FeatureKey.INVOICES,
        refreshPermissions: vi.fn(),
      });

      render(
        <FeatureGuard feature={FeatureKey.INVOICES} fallback={<span>Invoices Coming Soon</span>}>
          <div id="invoices-module">Invoice Generator</div>
        </FeatureGuard>,
      );

      expect(screen.queryByText('Invoice Generator')).toBeNull();
      expect(screen.getByText('Invoices Coming Soon')).toBeTruthy();
    });
  });
});
