import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  type FeatureKey,
  type UserFeatureAccess,
  type UserEffectivePermissions,
  UserRole,
} from '@vishkaraa/types';
import { DEFAULT_ROLE_PERMISSIONS, canPerform } from '@vishkaraa/shared';
import { useAuth } from '../auth/AuthContext';
import { apiClient } from '../api/client';

interface PermissionContextValue {
  permissions: string[];
  deniedPermissions: string[];
  features: UserFeatureAccess[];
  loading: boolean;
  can: (permissionKey: string) => boolean;
  canAll: (permissionKeys: string[]) => boolean;
  canAny: (permissionKeys: string[]) => boolean;
  isFeatureEnabled: (featureKey: FeatureKey) => boolean;
  refreshPermissions: () => Promise<void>;
}

const PermissionContext = createContext<PermissionContextValue | null>(null);

export const PermissionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [permissions, setPermissions] = useState<string[]>([]);
  const [deniedPermissions, setDeniedPermissions] = useState<string[]>([]);
  const [features, setFeatures] = useState<UserFeatureAccess[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchEffectiveAccess = useCallback(async (): Promise<void> => {
    if (!isAuthenticated || !user) {
      setPermissions([]);
      setDeniedPermissions([]);
      setFeatures([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const [permRes, featRes] = await Promise.all([
        apiClient.get<UserEffectivePermissions>('/me/permissions').catch(() => null),
        apiClient.get<UserFeatureAccess[]>('/me/features').catch(() => null),
      ]);

      if (permRes?.data) {
        setPermissions(permRes.data.allowed);
        setDeniedPermissions(permRes.data.denied);
      } else {
        // Fallback to default role permissions
        const fallback = DEFAULT_ROLE_PERMISSIONS[user.role] || [];
        setPermissions(fallback);
      }

      if (featRes?.data) {
        setFeatures(featRes.data);
      }
    } catch {
      // In case of network error, fall back to safe client role defaults
      const fallback = DEFAULT_ROLE_PERMISSIONS[user.role] || [];
      setPermissions(fallback);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    void fetchEffectiveAccess();
  }, [fetchEffectiveAccess]);

  const can = useCallback(
    (permissionKey: string): boolean => {
      if (!user) return false;
      if (user.role === UserRole.SUPER_ADMIN) return true;
      return canPerform(permissions, permissionKey);
    },
    [user, permissions],
  );

  const canAll = useCallback(
    (permissionKeys: string[]): boolean => {
      return permissionKeys.every((k) => can(k));
    },
    [can],
  );

  const canAny = useCallback(
    (permissionKeys: string[]): boolean => {
      return permissionKeys.some((k) => can(k));
    },
    [can],
  );

  const isFeatureEnabled = useCallback(
    (featureKey: FeatureKey): boolean => {
      const feat = features.find((f) => f.key === featureKey);
      return feat ? feat.isEnabled : true;
    },
    [features],
  );

  const value = useMemo(
    () => ({
      permissions,
      deniedPermissions,
      features,
      loading,
      can,
      canAll,
      canAny,
      isFeatureEnabled,
      refreshPermissions: fetchEffectiveAccess,
    }),
    [
      permissions,
      deniedPermissions,
      features,
      loading,
      can,
      canAll,
      canAny,
      isFeatureEnabled,
      fetchEffectiveAccess,
    ],
  );

  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
};

export const usePermission = (): PermissionContextValue => {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error('usePermission must be used within a PermissionProvider');
  }
  return context;
};

export const usePermissions = usePermission;
