/**
 * System Settings API Client
 *
 * For Administrator and Super Administrator system configuration.
 */
import { apiClient } from './client.js';

export interface SettingItem {
  key: string;
  value: unknown;
  description?: string | null;
  updatedBy?: string | null;
  updatedAt: string;
}

export const settingsApi = {
  async getAllSettings(): Promise<SettingItem[]> {
    const res = await apiClient.get<SettingItem[]>('/admin/settings');
    return res.data;
  },

  async getPublicFeatureFlags(): Promise<{
    enablePhoneOtp: boolean;
    enableGoogleAuth: boolean;
    enableCoupons: boolean;
    enableReturns: boolean;
  }> {
    const res = await apiClient.get<{
      enablePhoneOtp: boolean;
      enableGoogleAuth: boolean;
      enableCoupons: boolean;
      enableReturns: boolean;
    }>('/settings/public-flags');
    return res.data;
  },

  async updateSetting(key: string, value: unknown, description?: string): Promise<SettingItem> {
    const res = await apiClient.patch<SettingItem>(`/admin/settings/${encodeURIComponent(key)}`, {
      value,
      description,
    });
    return res.data;
  },
};
