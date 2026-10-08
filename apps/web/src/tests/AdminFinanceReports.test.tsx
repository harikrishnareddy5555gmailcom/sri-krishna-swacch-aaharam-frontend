/**
 * Admin Finance Reports UI Tests — Phase 16A
 *
 * Covers:
 *  1. Renders Trial Balance report with debits, credits, and balanced badge
 *  2. Changing period preset triggers API call with updated period parameter
 *  3. Switches to Profit & Loss tab and renders revenue, expenses, and net profit
 *  4. Switches to Balance Sheet tab and renders assets, liabilities, equity, and reconciliation note
 *  5. Clicking "Drill Down" opens the drill-down modal showing entries and closing balance
 *  6. Closes the drill-down modal when close button is clicked
 *  7. Renders error state with retry button on API failure
 *  8. Renders loading state while data is being fetched
 *  9. Enforces permission guard: displays Access Denied when user lacks FINANCE.VIEW
 * 10. Enforces feature flag guard: displays Feature Inactive when FINANCE feature is disabled
 */

import React from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import AdminFinanceReportsPage from '../pages/admin/AdminFinanceReportsPage.js';
import {
  financeApi,
  type TrialBalanceReport,
  type ProfitLossReport,
  type BalanceSheetReport,
  type AccountDrillDownReport,
  type FinanceControlsReportDto,
} from '../api/finance.js';

// ─── Global Mock State ────────────────────────────────────────────────────────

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
        email: 'finance-admin@vishkaraa.local',
        firstName: 'Finance',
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

vi.mock('../api/finance', () => ({
  financeApi: {
    getTrialBalance: vi.fn(),
    getProfitLoss: vi.fn(),
    getBalanceSheet: vi.fn(),
    getAccountDrillDown: vi.fn(),
    downloadTrialBalanceCsv: vi.fn(),
    downloadTrialBalancePdf: vi.fn(),
    downloadProfitLossCsv: vi.fn(),
    downloadProfitLossPdf: vi.fn(),
    downloadBalanceSheetCsv: vi.fn(),
    downloadBalanceSheetPdf: vi.fn(),
    downloadAccountDrillDownCsv: vi.fn(),
    getControlsReport: vi.fn(),
  },
}));

// ─── Mock Report Data ──────────────────────────────────────────────────────────

const mockTrialBalance: TrialBalanceReport = {
  asOf: '2026-10-01T10:00:00.000Z',
  period: { preset: 'all_time' },
  accounts: [
    {
      account: { id: 'acc-1', code: '1000', name: 'Cash & Bank', type: 'ASSET', normalBalance: 'DEBIT' },
      totalDebitPaise: 100000,
      totalCreditPaise: 20000,
      balancePaise: 80000,
    },
    {
      account: { id: 'acc-2', code: '3000', name: 'Sales Revenue', type: 'REVENUE', normalBalance: 'CREDIT' },
      totalDebitPaise: 0,
      totalCreditPaise: 100000,
      balancePaise: 100000,
    },
    {
      account: { id: 'acc-3', code: '5000', name: 'Operating Expenses', type: 'EXPENSE', normalBalance: 'DEBIT' },
      totalDebitPaise: 20000,
      totalCreditPaise: 0,
      balancePaise: 20000,
    },
  ],
  totalDebitPaise: 120000,
  totalCreditPaise: 120000,
  isBalanced: true,
};

const mockProfitLoss: ProfitLossReport = {
  period: { startDate: '2026-10-01T00:00:00.000Z', endDate: '2026-10-31T23:59:59.999Z', preset: 'monthly' },
  revenue: {
    accounts: [
      {
        account: { id: 'acc-2', code: '3000', name: 'Sales Revenue', type: 'REVENUE', normalBalance: 'CREDIT' },
        totalDebitPaise: 0,
        totalCreditPaise: 100000,
        balancePaise: 100000,
      },
    ],
    totalRevenuePaise: 100000,
  },
  expenses: {
    accounts: [
      {
        account: { id: 'acc-3', code: '5000', name: 'Operating Expenses', type: 'EXPENSE', normalBalance: 'DEBIT' },
        totalDebitPaise: 20000,
        totalCreditPaise: 0,
        balancePaise: 20000,
      },
    ],
    totalExpensePaise: 20000,
  },
  netIncomePaise: 80000,
  isProfitable: true,
};

const mockBalanceSheet: BalanceSheetReport = {
  asOf: '2026-10-01T10:00:00.000Z',
  period: { endDate: '2026-10-01T10:00:00.000Z', preset: 'all_time' },
  assets: {
    accounts: [
      {
        account: { id: 'acc-1', code: '1000', name: 'Cash & Bank', type: 'ASSET', normalBalance: 'DEBIT' },
        totalDebitPaise: 100000,
        totalCreditPaise: 20000,
        balancePaise: 80000,
      },
    ],
    totalAssetsPaise: 80000,
  },
  liabilities: {
    accounts: [],
    totalLiabilitiesPaise: 0,
  },
  equity: {
    accounts: [],
    totalEquityPaise: 0,
  },
  totalLiabilitiesAndEquityPaise: 0,
  balanceDifferencePaise: 80000,
  currentPeriodNetIncomePaise: 80000,
  reconciliationNote: 'The double-entry ledger is balanced across all accounts. Balance Sheet difference reflects unclosed cumulative net earnings.',
  isBalanced: false,
};

const mockDrillDown: AccountDrillDownReport = {
  account: { id: 'acc-1', code: '1000', name: 'Cash & Bank', type: 'ASSET', normalBalance: 'DEBIT' },
  period: {},
  openingBalancePaise: 0,
  periodDebitPaise: 100000,
  periodCreditPaise: 20000,
  closingBalancePaise: 80000,
  entries: [
    {
      id: 'line-1',
      transactionId: 'tx-1',
      transactionType: 'SALE',
      sourceType: 'ORDER',
      sourceId: 'ord-123',
      description: 'Payment collected for Order ord-123',
      postedAt: '2026-10-01T09:00:00.000Z',
      debitPaise: 100000,
      creditPaise: 0,
    },
    {
      id: 'line-2',
      transactionId: 'tx-2',
      transactionType: 'EXPENSE',
      sourceType: 'EXPENSE',
      sourceId: 'exp-456',
      description: 'Office Supplies payment',
      postedAt: '2026-10-01T09:30:00.000Z',
      debitPaise: 0,
      creditPaise: 20000,
    },
  ],
  total: 2,
  page: 1,
  limit: 10,
  totalPages: 1,
};

const mockCleanControlsReport: FinanceControlsReportDto = {
  summary: {
    status: 'CLEAN',
    totalChecksRun: 150,
    passedCount: 150,
    failedCount: 0,
    criticalCount: 0,
    warningCount: 0,
    ledgerIntegrity: {
      status: 'PASSED',
      transactionsChecked: 50,
      violationsCount: 0,
    },
    domainReconciliations: {
      orders: { checked: 40, matched: 40, mismatched: 0, missing: 0, duplicates: 0 },
      payments: { checked: 30, matched: 30, mismatched: 0, missing: 0, duplicates: 0 },
      refunds: { checked: 10, matched: 10, mismatched: 0, missing: 0, duplicates: 0 },
      expenses: { checked: 20, matched: 20, mismatched: 0, missing: 0, duplicates: 0 },
    },
    period: { preset: 'all_time' },
    executionTimeMs: 12,
    executedAt: '2026-10-01T10:00:00.000Z',
  },
  findings: [],
};

const mockIssuesControlsReport: FinanceControlsReportDto = {
  summary: {
    status: 'ISSUES_DETECTED',
    totalChecksRun: 150,
    passedCount: 148,
    failedCount: 2,
    criticalCount: 1,
    warningCount: 1,
    ledgerIntegrity: {
      status: 'FAILED',
      transactionsChecked: 50,
      violationsCount: 1,
    },
    domainReconciliations: {
      orders: { checked: 40, matched: 39, mismatched: 1, missing: 0, duplicates: 0 },
      payments: { checked: 30, matched: 30, mismatched: 0, missing: 0, duplicates: 0 },
      refunds: { checked: 10, matched: 10, mismatched: 0, missing: 0, duplicates: 0 },
      expenses: { checked: 20, matched: 20, mismatched: 0, missing: 0, duplicates: 0 },
    },
    period: { preset: 'all_time' },
    executionTimeMs: 14,
    executedAt: '2026-10-01T10:00:00.000Z',
  },
  findings: [
    {
      id: 'f-1',
      controlType: 'LEDGER_INTEGRITY',
      severity: 'CRITICAL',
      ruleCode: 'LI_UNBALANCED_TRANSACTION',
      transactionId: 'tx-unbal-1',
      expectedAmountPaise: 100000,
      actualAmountPaise: 80000,
      currency: 'INR',
      description: 'Transaction tx-unbal-1 is unbalanced',
      detectedAt: '2026-10-01T10:00:00.000Z',
    },
    {
      id: 'f-2',
      controlType: 'ORDER_RECONCILIATION',
      severity: 'WARNING',
      ruleCode: 'REC_ORDER_CURRENCY_MISMATCH',
      sourceType: 'ORDER',
      sourceId: 'ord-curr-1',
      currency: 'USD',
      description: 'Order currency mismatch',
      detectedAt: '2026-10-01T10:00:00.000Z',
    },
  ],
};

function renderPage(): ReturnType<typeof render> {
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

describe('AdminFinanceReportsPage (Phase 16A & 16C)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState.allowedPermissions = ['FINANCE.VIEW'];
    mockState.featuresEnabled = [{ key: 'FINANCE', isEnabled: true }];
    vi.mocked(financeApi.getTrialBalance).mockResolvedValue(mockTrialBalance);
    vi.mocked(financeApi.getProfitLoss).mockResolvedValue(mockProfitLoss);
    vi.mocked(financeApi.getBalanceSheet).mockResolvedValue(mockBalanceSheet);
    vi.mocked(financeApi.getAccountDrillDown).mockResolvedValue(mockDrillDown);
    vi.mocked(financeApi.getControlsReport).mockResolvedValue(mockCleanControlsReport);
  });

  it('1. renders Trial Balance statement with debits, credits, and balanced indicator', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Financial Reports & Statements')).toBeInTheDocument();
      expect(screen.getByTestId('tb-balanced-badge')).toHaveTextContent('Balanced');
      expect(screen.getByTestId('tb-total-debits')).toHaveTextContent('₹1,200.00');
      expect(screen.getByTestId('tb-total-credits')).toHaveTextContent('₹1,200.00');
    });

    // Check account row
    expect(screen.getByTestId('account-row-1000')).toBeInTheDocument();
    expect(screen.getByText(/Cash & Bank/)).toBeInTheDocument();
    expect(screen.getByText(/Sales Revenue/)).toBeInTheDocument();
  });

  it('2. changing period preset triggers API call with updated period parameter', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('period-select')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByTestId('period-select'), { target: { value: 'monthly' } });

    await waitFor(() => {
      expect(financeApi.getTrialBalance).toHaveBeenCalledWith(
        expect.objectContaining({ period: 'monthly' }),
      );
    });
  });

  it('3. switches to Profit & Loss tab and renders revenue, expenses, and net profit', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('tab-profit-loss')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('tab-profit-loss'));

    await waitFor(() => {
      expect(financeApi.getProfitLoss).toHaveBeenCalled();
      expect(screen.getByTestId('profit-loss-view')).toBeInTheDocument();
      expect(screen.getByTestId('pnl-net-income')).toHaveTextContent('₹800.00');
      expect(screen.getByTestId('pnl-total-revenue')).toHaveTextContent('₹1,000.00');
      expect(screen.getByTestId('pnl-total-expenses')).toHaveTextContent('₹200.00');
    });
  });

  it('4. switches to Balance Sheet tab and renders assets, liabilities, and reconciliation note', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('tab-balance-sheet')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('tab-balance-sheet'));

    await waitFor(() => {
      expect(financeApi.getBalanceSheet).toHaveBeenCalled();
      expect(screen.getByTestId('balance-sheet-view')).toBeInTheDocument();
      expect(screen.getByTestId('bs-total-assets')).toHaveTextContent('₹800.00');
      expect(screen.getByTestId('bs-reconciliation-note')).toHaveTextContent(
        /Balance Sheet difference reflects unclosed cumulative net earnings/i,
      );
    });
  });

  it('5. clicking "Drill Down" on an account row opens the drill-down modal', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('account-row-1000')).toBeInTheDocument();
    });

    const drillDownBtns = screen.getAllByRole('button', { name: /Drill Down/i });
    fireEvent.click(drillDownBtns[0]!);

    await waitFor(() => {
      expect(financeApi.getAccountDrillDown).toHaveBeenCalledWith('acc-1', expect.anything());
      const modal = screen.getByTestId('drill-down-modal');
      expect(modal).toBeInTheDocument();
      expect(within(modal).getByText('Payment collected for Order ord-123')).toBeInTheDocument();
      expect(within(modal).getByText('Office Supplies payment')).toBeInTheDocument();
      expect(within(modal).getByText('₹800.00')).toBeInTheDocument();
    });
  });

  it('6. closes the drill-down modal when close button is clicked', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('account-row-1000')).toBeInTheDocument();
    });

    const drillDownBtns = screen.getAllByRole('button', { name: /Drill Down/i });
    fireEvent.click(drillDownBtns[0]!);

    await waitFor(() => {
      expect(screen.getByTestId('drill-down-modal')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('close-drill-down'));

    await waitFor(() => {
      expect(screen.queryByTestId('drill-down-modal')).not.toBeInTheDocument();
    });
  });

  it('7. displays error banner with retry button on API failure', async () => {
    vi.mocked(financeApi.getTrialBalance).mockRejectedValueOnce(new Error('Network error loading reports'));

    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('report-error')).toHaveTextContent('Network error loading reports');
    });

    // Click retry
    vi.mocked(financeApi.getTrialBalance).mockResolvedValueOnce(mockTrialBalance);
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.queryByTestId('report-error')).not.toBeInTheDocument();
      expect(screen.getByTestId('tb-balanced-badge')).toBeInTheDocument();
    });
  });

  it('8. renders loading state while report is fetching', async () => {
    let resolvePromise: (value: TrialBalanceReport) => void;
    vi.mocked(financeApi.getTrialBalance).mockReturnValue(
      new Promise((resolve) => {
        resolvePromise = resolve;
      }),
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('report-loading')).toBeInTheDocument();
    });

    resolvePromise!(mockTrialBalance);

    await waitFor(() => {
      expect(screen.queryByTestId('report-loading')).not.toBeInTheDocument();
    });
  });

  it('9. blocks access with Access Denied when FINANCE.VIEW permission is missing', async () => {
    mockState.allowedPermissions = [];

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.getByText(/You do not have permission to view financial reports/i)).toBeInTheDocument();
    });
  });

  it('10. displays feature inactive warning when FINANCE feature is disabled', async () => {
    mockState.featuresEnabled = [{ key: 'FINANCE', isEnabled: false }];

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Feature Inactive')).toBeInTheDocument();
      expect(
        screen.getByText(/The Finance & Reporting module is currently disabled for this store/i),
      ).toBeInTheDocument();
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // Phase 16B: Export Tests
  // ───────────────────────────────────────────────────────────────────────────

  it('11. renders Export CSV and Export PDF buttons and triggers downloadTrialBalanceCsv', async () => {
    vi.mocked(financeApi.downloadTrialBalanceCsv).mockResolvedValueOnce(undefined);

    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('export-csv-btn')).toBeInTheDocument();
      expect(screen.getByTestId('export-pdf-btn')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('export-csv-btn'));

    await waitFor(() => {
      expect(financeApi.downloadTrialBalanceCsv).toHaveBeenCalledWith(
        expect.objectContaining({
          period: 'all_time',
        }),
      );
    });
  });

  it('12. switches to Profit & Loss tab and triggers downloadProfitLossPdf with period', async () => {
    vi.mocked(financeApi.downloadProfitLossPdf).mockResolvedValueOnce(undefined);

    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('tab-profit-loss')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('tab-profit-loss'));

    await waitFor(() => {
      expect(screen.getByTestId('pnl-total-revenue')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('export-pdf-btn'));

    await waitFor(() => {
      expect(financeApi.downloadProfitLossPdf).toHaveBeenCalledWith(
        expect.objectContaining({
          period: 'all_time',
        }),
      );
    });
  });

  it('13. triggers downloadAccountDrillDownCsv when clicking Export CSV in drill-down modal', async () => {
    vi.mocked(financeApi.downloadAccountDrillDownCsv).mockResolvedValueOnce(undefined);

    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('account-row-1000')).toBeInTheDocument();
    });

    const drillDownBtns = screen.getAllByRole('button', { name: /Drill Down/i });
    fireEvent.click(drillDownBtns[0]!);

    await waitFor(() => {
      expect(screen.getByTestId('drill-down-modal')).toBeInTheDocument();
      expect(screen.getByTestId('export-drilldown-csv-btn')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('export-drilldown-csv-btn'));

    await waitFor(() => {
      expect(financeApi.downloadAccountDrillDownCsv).toHaveBeenCalledWith(
        'acc-1',
        expect.objectContaining({
          period: 'all_time',
          limit: 1000,
        }),
      );
    });
  });

  it('14. displays export error banner when export download fails', async () => {
    vi.mocked(financeApi.downloadTrialBalanceCsv).mockRejectedValueOnce(
      new Error('Export service unavailable'),
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('export-csv-btn')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('export-csv-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('export-error')).toHaveTextContent('Export service unavailable');
    });
  });

  it('15. switches to Financial Controls tab and renders clean status when no issues exist', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('tab-controls')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('tab-controls'));

    await waitFor(() => {
      expect(financeApi.getControlsReport).toHaveBeenCalledWith(
        expect.objectContaining({ period: 'all_time' }),
      );
      expect(screen.getByTestId('controls-view')).toBeInTheDocument();
      expect(screen.getByTestId('controls-status-banner')).toHaveTextContent('All Accounting Controls Satisfied');
      expect(screen.getByTestId('controls-total-checks')).toHaveTextContent('150');
      expect(screen.getByTestId('controls-passed-count')).toHaveTextContent('150');
      expect(screen.getByTestId('controls-critical-count')).toHaveTextContent('0');
      expect(screen.getByTestId('controls-empty-state')).toHaveTextContent('No Discrepancies Found');
    });
  });

  it('16. renders critical violations, warnings and findings table when issues are detected', async () => {
    vi.mocked(financeApi.getControlsReport).mockResolvedValueOnce(mockIssuesControlsReport);

    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('tab-controls')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('tab-controls'));

    await waitFor(() => {
      expect(screen.getByTestId('controls-view')).toBeInTheDocument();
      expect(screen.getByTestId('controls-status-banner')).toHaveTextContent('Accounting Integrity Discrepancies Detected');
      expect(screen.getByTestId('controls-critical-count')).toHaveTextContent('1');
      expect(screen.getByTestId('controls-warning-count')).toHaveTextContent('1');
      expect(screen.getByTestId('controls-findings-table')).toBeInTheDocument();
      expect(screen.getByText('LI_UNBALANCED_TRANSACTION')).toBeInTheDocument();
      expect(screen.getByText('REC_ORDER_CURRENCY_MISMATCH')).toBeInTheDocument();
    });
  });

  it('17. filtering by severity toggles displayed findings', async () => {
    vi.mocked(financeApi.getControlsReport).mockResolvedValueOnce(mockIssuesControlsReport);

    renderPage();

    await waitFor(() => {
      expect(screen.getByTestId('tab-controls')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('tab-controls'));

    await waitFor(() => {
      expect(screen.getByTestId('controls-findings-table')).toBeInTheDocument();
      expect(screen.getByText('LI_UNBALANCED_TRANSACTION')).toBeInTheDocument();
      expect(screen.getByText('REC_ORDER_CURRENCY_MISMATCH')).toBeInTheDocument();
    });

    // Filter to CRITICAL only
    fireEvent.click(screen.getByRole('button', { name: 'CRITICAL' }));

    await waitFor(() => {
      expect(screen.getByText('LI_UNBALANCED_TRANSACTION')).toBeInTheDocument();
      expect(screen.queryByText('REC_ORDER_CURRENCY_MISMATCH')).not.toBeInTheDocument();
    });

    // Filter to WARNING only
    fireEvent.click(screen.getByRole('button', { name: 'WARNING' }));

    await waitFor(() => {
      expect(screen.queryByText('LI_UNBALANCED_TRANSACTION')).not.toBeInTheDocument();
      expect(screen.getByText('REC_ORDER_CURRENCY_MISMATCH')).toBeInTheDocument();
    });
  });
});

