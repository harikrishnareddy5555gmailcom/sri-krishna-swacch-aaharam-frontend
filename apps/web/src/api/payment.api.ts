import { apiClient } from './client.js';
import type { PaymentAttemptDto, CreatePaymentAttemptInput } from '@vishkaraa/types';

export const paymentApi = {
  createPaymentAttempt: async (input: CreatePaymentAttemptInput): Promise<PaymentAttemptDto> => {
    const res = await apiClient.post<PaymentAttemptDto>('/payments', input);
    if (!res.data) {
      throw new Error('Failed to create payment attempt: missing response data');
    }
    return res.data;
  },

  getPaymentAttempt: async (attemptId: string): Promise<PaymentAttemptDto> => {
    const res = await apiClient.get<PaymentAttemptDto>(`/payments/${attemptId}`);
    if (!res.data) {
      throw new Error('Failed to fetch payment attempt: missing response data');
    }
    return res.data;
  },

  verifyPayment: async (data: {
    paymentAttemptId: string;
    razorpayPaymentId: string;
    razorpayOrderId: string;
    razorpaySignature: string;
  }): Promise<{ payment: PaymentAttemptDto; order?: unknown }> => {
    const res = await apiClient.post<{ payment: PaymentAttemptDto; order?: unknown }>(
      '/payments/verify',
      data,
    );
    if (!res.data) {
      throw new Error('Failed to verify payment: missing response data');
    }
    return res.data;
  },
};

