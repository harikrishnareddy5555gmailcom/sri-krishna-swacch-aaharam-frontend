import { apiClient } from './client.js';
import type {
  ApiResponse,
  FeatureDefinition,
  FeatureKey,
  FeatureStatus,
  PermissionDefinition,
  PermissionEffect,
} from '@vishkaraa/types';

export interface UpdateFeatureStatusPayload {
  status: FeatureStatus;
  reason?: string;
}

export interface GrantPermissionPayload {
  targetUserId: string;
  permissionKey: string;
  effect?: PermissionEffect;
  reason?: string;
}

export interface RevokePermissionPayload {
  targetUserId: string;
  permissionKey: string;
  reason?: string;
}

export interface UserPermissionsDetail {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  allowed: string[];
  denied: string[];
  isSuperAdmin: boolean;
  overrides: Array<{ permissionKey: string; effect: PermissionEffect }>;
}

export const permissionsApi = {
  /** List all system permissions */
  getAllPermissions: async (): Promise<PermissionDefinition[]> => {
    const res = await apiClient.get<PermissionDefinition[]>('/admin/permissions');
    return (res as unknown as { data?: PermissionDefinition[] }).data ?? (res as unknown as PermissionDefinition[]) ?? [];
  },

  /** List all platform features and statuses */
  getAllFeatures: async (): Promise<FeatureDefinition[]> => {
    const res = await apiClient.get<FeatureDefinition[]>('/admin/features');
    return (res as unknown as { data?: FeatureDefinition[] }).data ?? (res as unknown as FeatureDefinition[]) ?? [];
  },

  /** Get specific user effective permissions and explicit overrides */
  getUserPermissions: async (userId: string): Promise<UserPermissionsDetail> => {
    const res = await apiClient.get<UserPermissionsDetail>(
      `/admin/users/${encodeURIComponent(userId)}/permissions`,
    );
    return (res as unknown as { data?: UserPermissionsDetail }).data ?? (res as unknown as UserPermissionsDetail);
  },

  /** Update feature flag status (ACTIVE, BETA, INACTIVE) */
  updateFeatureStatus: async (
    key: FeatureKey,
    payload: UpdateFeatureStatusPayload,
  ): Promise<ApiResponse<FeatureDefinition>> => {
    return apiClient.patch<FeatureDefinition>(
      `/admin/features/${encodeURIComponent(key)}/status`,
      payload,
    );
  },

  /** Grant or explicitly deny a permission to a user */
  grantPermission: async (
    payload: GrantPermissionPayload,
  ): Promise<ApiResponse<{ targetUserId: string; permissionKey: string; effect: PermissionEffect }>> => {
    return apiClient.post('/admin/permissions/grant', payload);
  },

  /** Revoke a permission grant/denial override from a user */
  revokePermission: async (
    payload: RevokePermissionPayload,
  ): Promise<ApiResponse<{ targetUserId: string; permissionKey: string; revoked: boolean }>> => {
    return apiClient.post('/admin/permissions/revoke', payload);
  },
};
