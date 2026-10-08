import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import AdminFinanceReportsPage from '../pages/admin/AdminFinanceReportsPage.js';
import { financeApi } from '../api/finance.js';
import { orderApi } from '../api/orders.js';
import { expensesApi } from '../api/expenses.js';
import { OrderStatus } from '@vishkaraa/types';

// Mock Auth & Permissions
const { mockState } = vi.hoisted(() => ({
  mockState: {
    allowedPermissions: ['FINANCE.VIEW'],
    featuresEnabled: [{ key: 'FINANCE', isEnabled: true }],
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
        email: 'ca-admin@vishkaraa.local',
        firstName: 'Chartered',
        lastName: 'Accountant',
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

vi.mock('../api/finance', () => ({
  financeApi: {
    getTrialBalance: vi.fn(),
    getProfitLoss: vi.fn(),
    getBalanceSheet: vi.fn(),
    getAccountDrillDown: vi.fn(),
    getControlsReport: vi.fn(),
    downloadTrialBalanceCsv: vi.fn(),
    downloadTrialBalancePdf: vi.fn(),
    downloadProfitLossCsv: vi.fn(),
    downloadProfitLossPdf: vi.fn(),
    downloadBalanceSheetCsv: vi.fn(),
    downloadBalanceSheetPdf: vi.fn(),
    downloadAccountDrillDownCsv: vi.fn(),
  },
}));

vi.mock('../api/orders', () => ({
  orderApi: {
    adminGetOrders: vi.fn(),
  },
}));

vi.mock('../api/expenses', () => ({
  expensesApi: {
    listExpenses: vi.fn(),
  },
}));

const mockTrialBalance = {
  asOf: '2026-10-01T10:00:00.000Z',
  period: { preset: 'all_time' },
  accounts: [],
  totalDebitPaise: 500000,
  totalCreditPaise: 500000,
  isBalanced: true,
};

const mockProfitLoss = {
  period: { startDate: '2026-01-01', endDate: '2026-10-01', preset: 'all_time' },
  revenue: {
    accounts: [
      {
        account: { id: 'acc-3000', code: '3000', name: 'Sales Revenue', type: 'REVENUE', normalBalance: 'CREDIT' as const },
        totalDebitPaise: 0,
        totalCreditPaise: 300000,
        balancePaise: 300000,
      },
      {
        account: { id: 'acc-3100', code: '3100', name: 'Shipping Revenue', type: 'REVENUE', normalBalance: 'CREDIT' as const },
        totalDebitPaise: 0,
        totalCreditPaise: 20000,
        balancePaise: 20000,
      },
    ],
    totalRevenuePaise: 320000,
  },
  expenses: {
    accounts: [
      {
        account: { id: 'acc-5000', code: '5000', name: 'Operating Expenses', type: 'EXPENSE', normalBalance: 'DEBIT' as const },
        totalDebitPaise: 80000,
        totalCreditPaise: 0,
        balancePaise: 80000,
      },
    ],
    totalExpensePaise: 80000,
  },
  netIncomePaise: 240000,
  isProfitable: true,
};

const mockControlsReport = {
  summary: {
    status: 'CLEAN' as const,
    totalChecksRun: 100,
    passedCount: 100,
    failedCount: 0,
    criticalCount: 0,
    warningCount: 0,
    ledgerIntegrity: { status: 'PASSED' as const, transactionsChecked: 50, violationsCount: 0 },
    domainReconciliations: {
      orders: { checked: 20, matched: 20, mismatched: 0, missing: 0, duplicates: 0 },
      payments: { checked: 20, matched: 20, mismatched: 0, missing: 0, duplicates: 0 },
      refunds: { checked: 2, matched: 2, mismatched: 0, missing: 0, duplicates: 0 },
      expenses: { checked: 10, matched: 10, mismatched: 0, missing: 0, duplicates: 0 },
    },
    period: { preset: 'all_time' },
    executionTimeMs: 15,
    executedAt: '2026-10-01T10:00:00.000Z',
  },
  findings: [],
};

const mockOrders = [
  {
    id: 'ord-1',
    orderNumber: 'VN-2026-001',
    createdAt: '2026-10-01T08:00:00.000Z',
    customer: { firstName: 'Ravi', lastName: 'Kumar', email: 'ravi@example.com' },
    shippingCity: 'Hyderabad',
    shippingState: 'Telangana',
    itemCount: 2,
    totalAmount: 150000, // ₹1,500
    status: OrderStatus.DELIVERED,
  },
  {
    id: 'ord-2',
    orderNumber: 'VN-2026-002',
    createdAt: '2026-10-02T09:00:00.000Z',
    customer: { firstName: 'Priya', lastName: 'Sharma', email: 'priya@example.com' },
    shippingCity: 'Bangalore',
    shippingState: 'Karnataka',
    itemCount: 1,
    totalAmount: 100000, // ₹1,000
    status: OrderStatus.CONFIRMED,
  },
  {
    id: 'ord-3',
    orderNumber: 'VN-2026-003',
    createdAt: '2026-10-03T10:00:00.000Z',
    customer: { firstName: 'Amit', lastName: 'Verma', email: 'amit@example.com' },
    shippingCity: 'Chennai',
    shippingState: 'Tamil Nadu',
    itemCount: 1,
    totalAmount: 50000, // ₹500
    status: OrderStatus.CANCELLED,
  },
];

const mockExpenses = [
  {
    id: 'exp-1',
    expenseNumber: 'EXP-001',
    vendor: 'EcoPackaging Ltd',
    category: 'PACKAGING',
    description: 'Cold-pressed bottle containers',
    amountPaise: 30000, // ₹300
    currency: 'INR',
    expenseDate: '2026-10-01T10:00:00.000Z',
    status: 'POSTED',
    isPaid: true,
  },
  {
    id: 'exp-2',
    expenseNumber: 'EXP-002',
    vendor: 'Organic Farm Seeds',
    category: 'RAW_MATERIALS',
    description: 'Sesame & Peanut raw crop procurement',
    amountPaise: 50000, // ₹500
    currency: 'INR',
    expenseDate: '2026-10-02T11:00:00.000Z',
    status: 'POSTED',
    isPaid: true,
  },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <PermissionProvider>
          <AdminFinanceReportsPage />
        </PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('CA & Ministerial Financial Engine (Phase 21: CA Reconciliation & Visuals)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(financeApi.getTrialBalance).mockResolvedValue(mockTrialBalance as any);
    vi.mocked(financeApi.getProfitLoss).mockResolvedValue(mockProfitLoss as any);
    vi.mocked(financeApi.getControlsReport).mockResolvedValue(mockControlsReport as any);
    vi.mocked(orderApi.adminGetOrders).mockResolvedValue({
      orders: mockOrders as any,
      total: mockOrders.length,
      page: 1,
      limit: 100,
    });
    vi.mocked(expensesApi.listExpenses).mockResolvedValue({
      items: mockExpenses as any,
      total: mockExpenses.length,
      page: 1,
      limit: 100,
      totalPages: 1,
    });
  });

  it('1. renders CA Executive tab button and switches to CA Executive & Orders Engine view', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('tab-executive')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('tab-executive'));

    await waitFor(() => {
      expect(screen.getByTestId('ca-executive-view')).toBeInTheDocument();
      expect(screen.getByText(/Chartered Accountant & Financial Minister Engine/i)).toBeInTheDocument();
      expect(screen.getByText(/General Ledger Balanced/i)).toBeInTheDocument();
    });
  });

  it('2. calculates Gross GMV, Realized Money Received, Deductions, and Net Surplus accurately', async () => {
    renderPage();

    const tabBtn = await screen.findByTestId('tab-executive');
    fireEvent.click(tabBtn);

    await waitFor(() => {
      expect(screen.getByTestId('ca-executive-view')).toBeInTheDocument();
      // Gross GMV: 1500 + 1000 + 500 = ₹3,000.00
      expect(screen.getAllByText('₹3,000.00').length).toBeGreaterThanOrEqual(1);
      // Realized Inflow: 1500 + 1000 = ₹2,500.00
      expect(screen.getAllByText('₹2,500.00').length).toBeGreaterThanOrEqual(1);
      // Deductions: Cancelled 500 = ₹500.00
      expect(screen.getAllByText('₹500.00').length).toBeGreaterThanOrEqual(1);
      // Operating Expenses: 300 + 500 = ₹800.00
      expect(screen.getAllByText('₹800.00').length).toBeGreaterThanOrEqual(1);
      // Net Surplus: 2500 - 800 = ₹1,700.00
      expect(screen.getAllByText('₹1,700.00').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('3. renders interactive visual graphs (reconciliation waterfall, cashflow donut, and category distribution)', async () => {
    renderPage();

    const tabBtn = await screen.findByTestId('tab-executive');
    fireEvent.click(tabBtn);

    await waitFor(() => {
      expect(screen.getByText(/Financial Reconciliation Waterfall/i)).toBeInTheDocument();
      expect(screen.getByText('Cash Flow Composition')).toBeInTheDocument();
      expect(screen.getByText('Expense Categorization Matrix')).toBeInTheDocument();
      expect(screen.getAllByText(/Packaging/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Raw Materials/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('4. renders order lifecycle audit table and filters rows by search query', async () => {
    renderPage();

    const tabBtn = await screen.findByTestId('tab-executive');
    fireEvent.click(tabBtn);

    await waitFor(() => {
      expect(screen.getByText(/Order Lifecycle & Returns Reconciliation Ledger/i)).toBeInTheDocument();
      expect(screen.getAllByText('DELIVERED').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('CANCELLED').length).toBeGreaterThanOrEqual(1);
    });

    const searchInput = screen.getByPlaceholderText(/Search order status/i);
    fireEvent.change(searchInput, { target: { value: 'DELIVERED' } });

    expect(screen.getAllByText('DELIVERED').length).toBeGreaterThanOrEqual(1);
    // When filtered by DELIVERED, CANCELLED row is hidden from table rows (only the dropdown option may remain)
    const table = screen.getByRole('table');
    expect(table).toHaveTextContent('DELIVERED');
    expect(table).not.toHaveTextContent('CANCELLED');
  });
});
