import type {
  ApiResponse,
  AuthResponse,
  LoginCredentials,
  RegisterCredentials,
  PhoneOtpVerifyPayload,
} from '@vishkaraa/types';
import { apiClient, refreshAccessToken } from './client';

/**
 * Authentication API service.
 * Wraps all auth-related API calls.
 */
export const authApi = {
  login: (credentials: LoginCredentials): Promise<ApiResponse<AuthResponse>> =>
    apiClient.post<AuthResponse>('/auth/login', credentials),

  register: (data: RegisterCredentials): Promise<ApiResponse<AuthResponse>> =>
    apiClient.post<AuthResponse>('/auth/register', data),

  requestPhoneOtp: (phone: string): Promise<ApiResponse<{ message: string; expiresInSeconds: number }>> =>
    apiClient.post<{ message: string; expiresInSeconds: number }>('/auth/phone-otp/request', { phone }),

  verifyPhoneOtp: (data: PhoneOtpVerifyPayload): Promise<ApiResponse<AuthResponse>> =>
    apiClient.post<AuthResponse>('/auth/phone-otp/verify', data),

  loginWithGoogle: (idToken: string): Promise<ApiResponse<AuthResponse>> =>
    apiClient.post<AuthResponse>('/auth/google', { idToken }),

  logout: (): Promise<ApiResponse<void>> => apiClient.post<void>('/auth/logout'),

  refreshToken: async (): Promise<ApiResponse<{ accessToken: string; expiresIn: number }>> => {
    const token = await refreshAccessToken();
    return {
      success: true,
      data: { accessToken: token, expiresIn: 900 },
    };
  },

  getProfile: (): Promise<ApiResponse<AuthResponse['user']>> =>
    apiClient.get<AuthResponse['user']>('/auth/profile'),
};
