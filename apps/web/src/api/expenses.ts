import { apiClient } from './client.js';
import type { ExpenseDto, ExpenseStatus, ExpenseAttachmentDto } from '@vishkaraa/types';

export interface ExpenseListResponse {
  items: ExpenseDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FinancialAccountDto {
  id: string;
  code: string;
  name: string;
  type: string;
  isActive: boolean;
}

export interface QueryExpensesParams {
  status?: ExpenseStatus | undefined;
  category?: string | undefined;
  vendor?: string | undefined;
  search?: string | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
  minAmountPaise?: number | undefined;
  maxAmountPaise?: number | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export const expensesApi = {
  listExpenses: async (params?: QueryExpensesParams): Promise<ExpenseListResponse> => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.category) query.set('category', params.category);
    if (params?.vendor) query.set('vendor', params.vendor);
    if (params?.search) query.set('search', params.search);
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    if (params?.minAmountPaise !== undefined) query.set('minAmountPaise', String(params.minAmountPaise));
    if (params?.maxAmountPaise !== undefined) query.set('maxAmountPaise', String(params.maxAmountPaise));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    const endpoint = `/admin/expenses${qs ? `?${qs}` : ''}`;
    const res = await apiClient.get<ExpenseListResponse>(endpoint);
    return res.data;
  },

  getExpenseAccounts: async (): Promise<FinancialAccountDto[]> => {
    const res = await apiClient.get<FinancialAccountDto[]>('/admin/expenses/accounts');
    return res.data;
  },

  getExpense: async (id: string): Promise<ExpenseDto> => {
    const res = await apiClient.get<ExpenseDto>(`/admin/expenses/${id}`);
    return res.data;
  },

  createExpense: async (data: Partial<ExpenseDto>): Promise<ExpenseDto> => {
    const res = await apiClient.post<ExpenseDto>('/admin/expenses', data);
    return res.data;
  },

  updateExpense: async (id: string, data: Partial<ExpenseDto>): Promise<ExpenseDto> => {
    const res = await apiClient.patch<ExpenseDto>(`/admin/expenses/${id}`, data);
    return res.data;
  },

  submitExpense: async (id: string): Promise<ExpenseDto> => {
    const res = await apiClient.post<ExpenseDto>(`/admin/expenses/${id}/submit`);
    return res.data;
  },

  approveExpense: async (id: string): Promise<ExpenseDto> => {
    const res = await apiClient.post<ExpenseDto>(`/admin/expenses/${id}/approve`);
    return res.data;
  },

  rejectExpense: async (id: string, rejectionReason: string): Promise<ExpenseDto> => {
    const res = await apiClient.post<ExpenseDto>(`/admin/expenses/${id}/reject`, { rejectionReason });
    return res.data;
  },

  cancelExpense: async (id: string, cancellationReason: string): Promise<ExpenseDto> => {
    const res = await apiClient.post<ExpenseDto>(`/admin/expenses/${id}/cancel`, { cancellationReason });
    return res.data;
  },

  postExpense: async (id: string): Promise<ExpenseDto> => {
    const res = await apiClient.post<ExpenseDto>(`/admin/expenses/${id}/post`);
    return res.data;
  },

  addAttachment: async (
    id: string,
    data: { fileName: string; fileUrl: string; fileSize?: number; mimeType?: string },
  ): Promise<ExpenseAttachmentDto> => {
    const res = await apiClient.post<ExpenseAttachmentDto>(`/admin/expenses/${id}/attachments`, data);
    return res.data;
  },

  deleteAttachment: async (id: string, attachmentId: string): Promise<{ success: boolean; id: string }> => {
    const res = await apiClient.delete<{ success: boolean; id: string }>(
      `/admin/expenses/${id}/attachments/${attachmentId}`,
    );
    return res.data;
  },
};

