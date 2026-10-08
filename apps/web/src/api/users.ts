import { apiClient } from './client.js';
import { AddressLabel } from '@vishkaraa/types';
import type { ApiResponse, UserRole, UserStatus, UserAddress } from '@vishkaraa/types';
export { AddressLabel };
export type { UserAddress };

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: UserStatus;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserDetail extends UserProfile {
  orderCount: number;
}

export interface PaginatedUsersResponse {
  users: UserProfile[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface QueryUsersParams {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: UserRole;
  status?: UserStatus;
}

export interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface DeactivateUserPayload {
  reason: string;
}

export interface ReactivateUserPayload {
  reason?: string;
}

export interface CreateAddressPayload {
  recipientName?: string | undefined;
  fullName?: string | undefined;
  phone?: string | undefined;
  phoneNumber?: string | undefined;
  line1?: string | undefined;
  addressLine1?: string | undefined;
  line2?: string | undefined;
  addressLine2?: string | undefined;
  city: string;
  state: string;
  postalCode: string;
  country?: string | undefined;
  landmark?: string | undefined;
  label?: AddressLabel | undefined;
  isDefault?: boolean | undefined;
}

export interface UpdateAddressPayload {
  recipientName?: string | undefined;
  fullName?: string | undefined;
  phone?: string | undefined;
  phoneNumber?: string | undefined;
  line1?: string | undefined;
  addressLine1?: string | undefined;
  line2?: string | undefined;
  addressLine2?: string | undefined;
  city?: string | undefined;
  state?: string | undefined;
  postalCode?: string | undefined;
  country?: string | undefined;
  landmark?: string | undefined;
  label?: AddressLabel | undefined;
  isDefault?: boolean | undefined;
}


export const usersApi = {

  // Self-service profile operations
  getProfile: (): Promise<ApiResponse<UserProfile>> =>
    apiClient.get<UserProfile>('/users/me'),

  updateProfile: (
    data: UpdateProfilePayload,
  ): Promise<ApiResponse<UserProfile>> =>
    apiClient.patch<UserProfile>('/users/me', data),

  changePassword: (
    data: ChangePasswordPayload,
  ): Promise<ApiResponse<{ message: string }>> =>
    apiClient.post<{ message: string }>('/users/change-password', data),

  // Administrative user management operations
  getAdminUsers: (
    params: QueryUsersParams = {},
  ): Promise<ApiResponse<PaginatedUsersResponse>> => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.pageSize) query.set('pageSize', String(params.pageSize));
    if (params.search) query.set('search', params.search);
    if (params.role) query.set('role', params.role);
    if (params.status) query.set('status', params.status);

    const queryString = query.toString();
    const url = queryString ? `/admin/users?${queryString}` : '/admin/users';
    return apiClient.get<PaginatedUsersResponse>(url);
  },

  getAdminUserDetail: (id: string): Promise<ApiResponse<AdminUserDetail>> =>
    apiClient.get<AdminUserDetail>(`/admin/users/${id}`),

  adminUpdateUser: (
    id: string,
    data: UpdateProfilePayload,
  ): Promise<ApiResponse<UserProfile>> =>
    apiClient.patch<UserProfile>(`/admin/users/${id}`, data),

  deactivateUser: (
    id: string,
    reason: string,
  ): Promise<ApiResponse<UserProfile>> =>
    apiClient.post<UserProfile>(`/admin/users/${id}/deactivate`, { reason }),

  reactivateUser: (
    id: string,
    reason?: string,
  ): Promise<ApiResponse<UserProfile>> =>
    apiClient.post<UserProfile>(`/admin/users/${id}/reactivate`, { reason }),

  // Saved delivery address operations (Phase 20D.8.2B)
  getAddresses: (): Promise<ApiResponse<UserAddress[]>> =>
    apiClient.get<UserAddress[]>('/users/me/addresses'),

  createAddress: (
    data: CreateAddressPayload,
  ): Promise<ApiResponse<UserAddress>> =>
    apiClient.post<UserAddress>('/users/me/addresses', data),

  updateAddress: (
    id: string,
    data: UpdateAddressPayload,
  ): Promise<ApiResponse<UserAddress>> =>
    apiClient.put<UserAddress>(`/users/me/addresses/${id}`, data),

  deleteAddress: (id: string): Promise<ApiResponse<{ message: string }>> =>
    apiClient.delete<{ message: string }>(`/users/me/addresses/${id}`),

  setDefaultAddress: (id: string): Promise<ApiResponse<UserAddress>> =>
    apiClient.patch<UserAddress>(`/users/me/addresses/${id}/default`),
};

