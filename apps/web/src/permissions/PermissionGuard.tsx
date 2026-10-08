import React from 'react';
import type { FeatureKey } from '@vishkaraa/types';
import { usePermission } from './PermissionContext';

interface PermissionGuardProps {
  permission: string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

interface FeatureGuardProps {
  feature: FeatureKey;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * UI Visibility Guard for Granular Permissions.
 *
 * NOTE: This is for UX convenience only (showing/hiding buttons, links).
 * It is NOT the security boundary. The backend independently enforces permissions.
 */
export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  permission,
  fallback = null,
  children,
}) => {
  const { can } = usePermission();

  if (!can(permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

/**
 * UI Visibility Guard for Feature Flags.
 */
export const FeatureGuard: React.FC<FeatureGuardProps> = ({
  feature,
  fallback = null,
  children,
}) => {
  const { isFeatureEnabled } = usePermission();

  if (!isFeatureEnabled(feature)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
