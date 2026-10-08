import type { ApiResponse, HealthCheckResponse } from '@vishkaraa/types';
import { apiClient } from './client';

/**
 * Health check API service.
 * Used to verify that the backend is reachable.
 */
export const healthApi = {
  check: (): Promise<ApiResponse<HealthCheckResponse>> =>
    apiClient.get<HealthCheckResponse>('/health'),
};
