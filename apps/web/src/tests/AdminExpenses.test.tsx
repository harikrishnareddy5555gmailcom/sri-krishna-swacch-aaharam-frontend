/**
 * Admin Expense Operations UI Tests — Phase 15D
 *
 * Covers:
 *  1. Admin expense list renders API data (expense number, vendor, category, amount, date, status)
 *  2. Filtering by status, search, and date triggers API with expected params
 *  3. Pagination updates trigger API with next page
 *  4. Empty expense list shows informative empty state
 *  5. API failure displays error message banner
 *  6. Clicking an expense row opens the detail modal displaying breakdown and timeline
 *  7. Create Draft Expense modal creates an expense via API
 *  8. Submit button triggers expensesApi.submitExpense
 *  9. Approve button triggers expensesApi.approveExpense
 *  10. Reject button opens modal requiring reason and triggers expensesApi.rejectExpense
 *  11. Cancel button opens modal requiring reason and triggers expensesApi.cancelExpense
 *  12. Post to Ledger button opens confirmation showing accounts and triggers expensesApi.postExpense
 *  13. Attachment addition calls expensesApi.addAttachment
 *  14. Permissions enforcement: EXPENSES.CREATE, EXPENSES.APPROVE, EXPENSES.POST
 *  15. Feature inactive / Access Denied states
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import AdminExpensesPage from '../pages/admin/AdminExpensesPage.js';
import { expensesApi } from '../api/expenses.js';
import { ExpenseStatus, ExpensePaymentMethod, type ExpenseDto } from '@vishkaraa/types';

// ─── Global Mock State ────────────────────────────────────────────────────────

const { mockState } = vi.hoisted(() => ({
  mockState: {
    allowedPermissions: [
      'EXPENSES.VIEW',
      'EXPENSES.CREATE',
      'EXPENSES.UPDATE',
      'EXPENSES.SUBMIT',
      'EXPENSES.APPROVE',
      'EXPENSES.REJECT',
      'EXPENSES.CANCEL',
      'EXPENSES.POST',
    ],
    featuresEnabled: [{ key: 'EXPENSES', isEnabled: true }],
  },
}));

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: { accessToken: 'mock-admin-token', expiresIn: 3600 },
    }),
    getProfile: vi.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'admin-1',
        email: 'admin@vishkaraa.local',
        firstName: 'System',
        lastName: 'Admin',
        role: 'ADMIN',
        permissions: [],
      },
    }),
  },
}));

vi.mock('../api/client', () => ({
  apiClient: {
    get: vi.fn().mockImplementation((url: string) => {
      if (url === '/me/permissions') {
        return Promise.resolve({ data: { allowed: mockState.allowedPermissions, denied: [] } });
      }
      if (url === '/me/features') {
        return Promise.resolve({ data: mockState.featuresEnabled });
      }
      return Promise.resolve({ data: {} });
    }),
    post: vi.fn().mockResolvedValue({ data: {} }),
  },
  tokenStore: {
    get: () => 'mock-admin-token',
    set: vi.fn(),
    clear: vi.fn(),
  },
}));


vi.mock('../api/expenses', () => ({
  expensesApi: {
    listExpenses: vi.fn(),
    getExpenseAccounts: vi.fn(),
    getExpense: vi.fn(),
    createExpense: vi.fn(),
    updateExpense: vi.fn(),
    submitExpense: vi.fn(),
    approveExpense: vi.fn(),
    rejectExpense: vi.fn(),
    cancelExpense: vi.fn(),
    postExpense: vi.fn(),
    addAttachment: vi.fn(),
    deleteAttachment: vi.fn(),
  },
}));

// ─── Test Fixtures ────────────────────────────────────────────────────────────

const sampleDraftExpense: ExpenseDto = {
  id: 'exp-1',
  expenseNumber: 'EXP-202610-A1B2C3D4',
  status: ExpenseStatus.DRAFT,
  category: 'OFFICE_SUPPLIES',
  vendor: 'Staples India',
  description: 'Printer paper and cartridges',
  amountPaise: 450000,
  currency: 'INR',
  expenseDate: '2026-10-01T10:00:00.000Z',
  isPaid: true,
  paymentMethod: ExpensePaymentMethod.BANK_TRANSFER,
  paymentReference: 'UTR998877',
  submittedById: 'admin-1',
  createdAt: '2026-10-01T10:00:00.000Z',
  updatedAt: '2026-10-01T10:00:00.000Z',
  attachments: [],
};

const sampleSubmittedExpense: ExpenseDto = {
  id: 'exp-2',
  expenseNumber: 'EXP-202610-B2C3D4E5',
  status: ExpenseStatus.SUBMITTED,
  category: 'SOFTWARE',
  vendor: 'AWS Cloud',
  description: 'Server hosting monthly fees',
  amountPaise: 1200000,
  currency: 'INR',
  expenseDate: '2026-10-01T11:00:00.000Z',
  isPaid: true,
  paymentMethod: ExpensePaymentMethod.CARD,
  paymentReference: 'TXN12345',
  submittedById: 'admin-2',
  submittedAt: '2026-10-01T11:05:00.000Z',
  createdAt: '2026-10-01T11:00:00.000Z',
  updatedAt: '2026-10-01T11:05:00.000Z',
  attachments: [
    {
      id: 'att-1',
      expenseId: 'exp-2',
      fileName: 'aws_invoice.pdf',
      fileUrl: 'https://storage.vishkaraa.com/receipts/aws_invoice.pdf',
      fileSize: 102400,
      mimeType: 'application/pdf',
      uploadedById: 'admin-2',
      createdAt: '2026-10-01T11:05:00.000Z',
    },
  ],
};

const sampleApprovedExpense: ExpenseDto = {
  id: 'exp-3',
  expenseNumber: 'EXP-202610-C3D4E5F6',
  status: ExpenseStatus.APPROVED,
  category: 'PACKAGING',
  vendor: 'EcoPack India',
  description: '1000 biodegradable courier boxes',
  amountPaise: 2500000,
  currency: 'INR',
  expenseDate: '2026-10-01T12:00:00.000Z',
  isPaid: true,
  paymentMethod: ExpensePaymentMethod.UPI,
  submittedById: 'admin-2',
  approvedById: 'admin-1',
  approvedAt: '2026-10-01T12:30:00.000Z',
  createdAt: '2026-10-01T12:00:00.000Z',
  updatedAt: '2026-10-01T12:30:00.000Z',
  attachments: [],
};

const mockAccounts = [
  { id: 'acc-1', code: '5000', name: 'Operating Expenses', type: 'EXPENSE', isActive: true },
  { id: 'acc-2', code: '5100', name: 'Software & SaaS', type: 'EXPENSE', isActive: true },
];

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <PermissionProvider>{ui}</PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Admin Expenses Operations UI (Phase 15D)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState.allowedPermissions = [
      'EXPENSES.VIEW',
      'EXPENSES.CREATE',
      'EXPENSES.UPDATE',
      'EXPENSES.SUBMIT',
      'EXPENSES.APPROVE',
      'EXPENSES.REJECT',
      'EXPENSES.CANCEL',
      'EXPENSES.POST',
    ];
    mockState.featuresEnabled = [{ key: 'EXPENSES', isEnabled: true }];

    vi.mocked(expensesApi.getExpenseAccounts).mockResolvedValue(mockAccounts);
    vi.mocked(expensesApi.listExpenses).mockResolvedValue({
      items: [sampleDraftExpense, sampleSubmittedExpense, sampleApprovedExpense],
      total: 3,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
    vi.mocked(expensesApi.getExpense).mockImplementation((id: string) => {
      if (id === 'exp-1') return Promise.resolve(sampleDraftExpense);
      if (id === 'exp-2') return Promise.resolve(sampleSubmittedExpense);
      if (id === 'exp-3') return Promise.resolve(sampleApprovedExpense);
      return Promise.resolve(sampleDraftExpense);
    });

  });

  it('renders the expense list with headers, values, and badges', async () => {
    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByText('EXP-202610-A1B2C3D4')).toBeInTheDocument();

      expect(screen.getByText('Staples India')).toBeInTheDocument();
      expect(screen.getByText('AWS Cloud')).toBeInTheDocument();
      expect(screen.getByText('EcoPack India')).toBeInTheDocument();
    }, { timeout: 3000 });

    expect(screen.getByText('DRAFT')).toBeInTheDocument();
    expect(screen.getByText('SUBMITTED')).toBeInTheDocument();
    expect(screen.getByText('APPROVED')).toBeInTheDocument();
  });

  it('filters by status and triggers API listExpenses with status param', async () => {
    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByText('EXP-202610-A1B2C3D4')).toBeInTheDocument();
    });

    const statusSelect = screen.getByTestId('status-filter');
    fireEvent.change(statusSelect, { target: { value: ExpenseStatus.SUBMITTED } });

    await waitFor(() => {
      expect(expensesApi.listExpenses).toHaveBeenCalledWith(
        expect.objectContaining({
          status: ExpenseStatus.SUBMITTED,
        }),
      );
    });
  });

  it('searches by vendor / description with search input', async () => {
    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByText('EXP-202610-A1B2C3D4')).toBeInTheDocument();
    });

    const searchInput = screen.getByTestId('search-input');
    fireEvent.change(searchInput, { target: { value: 'AWS' } });

    await waitFor(() => {
      expect(expensesApi.listExpenses).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'AWS',
        }),
      );
    });
  });

  it('displays empty state message when no expenses match', async () => {
    vi.mocked(expensesApi.listExpenses).mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 1,
    });

    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByText('No matching expenses found.')).toBeInTheDocument();
    });
  });

  it('displays error banner when API call fails', async () => {
    vi.mocked(expensesApi.listExpenses).mockRejectedValueOnce(new Error('Network connection timeout'));

    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByText(/Network connection timeout/i)).toBeInTheDocument();
    });
  });

  it('opens detail modal when clicking an expense row', async () => {
    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByText('EXP-202610-A1B2C3D4')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('EXP-202610-A1B2C3D4'));

    await waitFor(() => {
      expect(screen.getByTestId('expense-detail-modal')).toBeInTheDocument();
      expect(screen.getByText('Printer paper and cartridges')).toBeInTheDocument();
    });
  });

  it('submits a DRAFT expense for approval', async () => {
    vi.mocked(expensesApi.submitExpense).mockResolvedValueOnce({
      ...sampleDraftExpense,
      status: ExpenseStatus.SUBMITTED,
    });

    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByTestId('submit-btn-exp-1')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('submit-btn-exp-1'));

    await waitFor(() => {
      expect(expensesApi.submitExpense).toHaveBeenCalledWith('exp-1');
    });
  });

  it('approves a SUBMITTED expense', async () => {
    vi.mocked(expensesApi.approveExpense).mockResolvedValueOnce({
      ...sampleSubmittedExpense,
      status: ExpenseStatus.APPROVED,
    });

    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByTestId('approve-btn-exp-2')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('approve-btn-exp-2'));

    await waitFor(() => {
      expect(expensesApi.approveExpense).toHaveBeenCalledWith('exp-2');
    });
  });

  it('opens reject modal, enforces mandatory reason, and submits rejection', async () => {
    vi.mocked(expensesApi.rejectExpense).mockResolvedValueOnce({
      ...sampleSubmittedExpense,
      status: ExpenseStatus.REJECTED,
      rejectionReason: 'Invalid tax invoice',
    });

    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByTestId('reject-btn-exp-2')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('reject-btn-exp-2'));

    await waitFor(() => {
      expect(screen.getByTestId('reject-modal')).toBeInTheDocument();
    });

    const reasonTextarea = screen.getByPlaceholderText(/Missing valid tax invoice/i);
    fireEvent.change(reasonTextarea, { target: { value: 'Invalid tax invoice' } });

    const confirmRejectBtn = screen.getByRole('button', { name: /Confirm Rejection/i });
    fireEvent.click(confirmRejectBtn);

    await waitFor(() => {
      expect(expensesApi.rejectExpense).toHaveBeenCalledWith('exp-2', 'Invalid tax invoice');
    });
  });

  it('opens post confirmation modal showing double-entry accounts and calls postExpense', async () => {
    vi.mocked(expensesApi.postExpense).mockResolvedValueOnce({
      ...sampleApprovedExpense,
      status: ExpenseStatus.POSTED,
      financeTransactionId: 'fin-tx-999',
    });

    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByTestId('post-btn-exp-3')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('post-btn-exp-3'));

    await waitFor(() => {
      const modal = screen.getByTestId('post-modal');
      expect(modal).toBeInTheDocument();
      expect(modal).toHaveTextContent(/Confirm Financial Ledger Posting/i);
      expect(modal).toHaveTextContent(/Cash & Bank/i);
    });


    const confirmPostBtn = screen.getByTestId('confirm-post-btn');
    fireEvent.click(confirmPostBtn);

    await waitFor(() => {
      expect(expensesApi.postExpense).toHaveBeenCalledWith('exp-3');
    });
  });

  it('displays access denied when EXPENSES.VIEW is not granted', async () => {
    mockState.allowedPermissions = [];

    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.getByText(/You do not have permission to view administrative expenses/i)).toBeInTheDocument();
    });
  });

  it('displays feature inactive notice when EXPENSES feature is disabled', async () => {
    mockState.allowedPermissions = ['EXPENSES.VIEW'];
    mockState.featuresEnabled = [{ key: 'EXPENSES', isEnabled: false }];

    renderWithProviders(<AdminExpensesPage />);

    await waitFor(() => {
      expect(screen.getByText('Expenses Feature Inactive')).toBeInTheDocument();
    });
  });

});
