import { apiClient, tokenStore } from './client.js';

const API_BASE: string =
  typeof import.meta.env['VITE_API_URL'] === 'string'
    ? import.meta.env['VITE_API_URL']
    : 'http://localhost:3001/api/v1';

async function downloadFile(endpoint: string, defaultFilename: string): Promise<void> {
  const url = `${API_BASE}${endpoint}`;
  const authToken = tokenStore.get();
  const headers: Record<string, string> = {};
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(url, { headers, credentials: 'include' });
  if (!response.ok) {
    const errorJson = (await response.json().catch(() => ({}))) as {
      error?: { message?: string };
      message?: string;
    };
    const message =
      errorJson?.error?.message ??
      errorJson?.message ??
      `Failed to download export (status ${response.status})`;
    throw new Error(message);
  }

  // Parse filename from Content-Disposition header if available
  const disposition = response.headers.get('Content-Disposition');
  let filename = defaultFilename;
  if (disposition && disposition.includes('filename=')) {
    const match = disposition.match(/filename="?([^"]+)"?/);
    if (match && match[1]) {
      filename = match[1];
    }
  }

  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(blobUrl);
}

export interface AccountSummary {
  id: string;
  code: string;
  name: string;
  type: string;
  normalBalance: 'DEBIT' | 'CREDIT';
}

export interface TrialBalanceItem {
  account: AccountSummary;
  totalDebitPaise: number;
  totalCreditPaise: number;
  balancePaise: number;
}

export interface TrialBalanceReport {
  asOf: string;
  period: {
    startDate?: string;
    endDate?: string;
    preset?: string;
  };
  accounts: TrialBalanceItem[];
  totalDebitPaise: number;
  totalCreditPaise: number;
  isBalanced: boolean;
}

export interface IncomeStatementAccountItem {
  account: AccountSummary;
  totalDebitPaise: number;
  totalCreditPaise: number;
  balancePaise: number;
}

export interface ProfitLossReport {
  period: {
    startDate: string;
    endDate: string;
    preset?: string;
  };
  revenue: {
    accounts: IncomeStatementAccountItem[];
    totalRevenuePaise: number;
  };
  expenses: {
    accounts: IncomeStatementAccountItem[];
    totalExpensePaise: number;
  };
  netIncomePaise: number;
  isProfitable: boolean;
}

export interface BalanceSheetAccountItem {
  account: AccountSummary;
  totalDebitPaise: number;
  totalCreditPaise: number;
  balancePaise: number;
}

export interface BalanceSheetReport {
  asOf: string;
  period: {
    startDate?: string;
    endDate?: string;
    preset?: string;
  };
  assets: {
    accounts: BalanceSheetAccountItem[];
    totalAssetsPaise: number;
  };
  liabilities: {
    accounts: BalanceSheetAccountItem[];
    totalLiabilitiesPaise: number;
  };
  equity: {
    accounts: BalanceSheetAccountItem[];
    totalEquityPaise: number;
  };
  totalLiabilitiesAndEquityPaise: number;
  balanceDifferencePaise: number;
  currentPeriodNetIncomePaise: number;
  reconciliationNote: string;
  isBalanced: boolean;
}

export interface AccountDrillDownEntry {
  id: string;
  transactionId: string;
  transactionType: string;
  sourceType: string | null;
  sourceId: string | null;
  description: string | null;
  postedAt: string | null;
  debitPaise: number;
  creditPaise: number;
}

export interface AccountDrillDownReport {
  account: AccountSummary;
  period: {
    startDate?: string;
    endDate?: string;
  };
  openingBalancePaise: number;
  periodDebitPaise: number;
  periodCreditPaise: number;
  closingBalancePaise: number;
  entries: AccountDrillDownEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ExecutiveReconciliationItem {
  orderId: string;
  orderNumber: string;
  customerName?: string;
  customerEmail?: string;
  status: string;
  totalAmountPaise: number;
  paymentCapturedPaise: number;
  refundDeductedPaise: number;
  netRealizedPaise: number;
  createdAt: string;
}

export interface ExpenseCategorySummary {
  category: string;
  amountPaise: number;
  count: number;
  percentage: number;
}

export interface ExecutiveSummaryMetrics {
  totalOrdersCount: number;
  grossOrderVolumePaise: number;
  cancelledOrdersCount: number;
  cancelledAmountPaise: number;
  completedRefundsCount: number;
  refundedAmountPaise: number;
  totalDeductionsPaise: number;
  completedOrdersCount: number;
  netRealizedRevenuePaise: number;
  totalExpensesPaise: number;
  pendingApprovalExpensesPaise: number;
  approvedExpensesPaise: number;
  postedExpensesPaise: number;
  expensesCount: number;
  netProfitPaise: number;
  netProfitMarginPercent: number;
  isProfitable: boolean;
  cashInBankPaise: number;
  accountsPayablePaise: number;
}

export interface WaterfallStep {
  label: string;
  amountPaise: number;
  type: 'positive' | 'negative' | 'subtotal' | 'total';
}

export interface ExecutiveSummaryReport {
  period: {
    startDate?: string;
    endDate?: string;
    preset?: string;
  };
  metrics: ExecutiveSummaryMetrics;
  expenseBreakdown: ExpenseCategorySummary[];
  recentReconciliation: ExecutiveReconciliationItem[];
  waterfallSteps: WaterfallStep[];
}

export interface QueryFinancialReportParams {
  startDate?: string | undefined;
  endDate?: string | undefined;
  period?: string | undefined;
}

export interface QueryAccountDrillDownParams extends QueryFinancialReportParams {
  page?: number | undefined;
  limit?: number | undefined;
}

function buildQuery(params?: QueryFinancialReportParams): string {
  if (!params) return '';
  const search = new URLSearchParams();
  if (params.startDate) search.set('startDate', params.startDate);
  if (params.endDate) search.set('endDate', params.endDate);
  if (params.period) search.set('period', params.period);
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const financeApi = {
  getExecutiveSummary: async (params?: QueryFinancialReportParams): Promise<ExecutiveSummaryReport> => {
    const qs = buildQuery(params);
    const res = await apiClient.get<ExecutiveSummaryReport>(`/admin/finance/reports/executive-summary${qs}`);
    return res.data;
  },

  getTrialBalance: async (params?: QueryFinancialReportParams): Promise<TrialBalanceReport> => {
    const qs = buildQuery(params);
    const res = await apiClient.get<TrialBalanceReport>(`/admin/finance/reports/trial-balance${qs}`);
    return res.data;
  },

  getProfitLoss: async (params?: QueryFinancialReportParams): Promise<ProfitLossReport> => {
    const qs = buildQuery(params);
    const res = await apiClient.get<ProfitLossReport>(`/admin/finance/reports/profit-loss${qs}`);
    return res.data;
  },

  getBalanceSheet: async (params?: QueryFinancialReportParams): Promise<BalanceSheetReport> => {
    const qs = buildQuery(params);
    const res = await apiClient.get<BalanceSheetReport>(`/admin/finance/reports/balance-sheet${qs}`);
    return res.data;
  },

  getAccountDrillDown: async (
    accountId: string,
    params?: QueryAccountDrillDownParams,
  ): Promise<AccountDrillDownReport> => {
    const search = new URLSearchParams();
    if (params?.startDate) search.set('startDate', params.startDate);
    if (params?.endDate) search.set('endDate', params.endDate);
    if (params?.period) search.set('period', params.period);
    if (params?.page) search.set('page', String(params.page));
    if (params?.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    const res = await apiClient.get<AccountDrillDownReport>(
      `/admin/finance/reports/accounts/${accountId}${qs ? `?${qs}` : ''}`,
    );
    return res.data;
  },

  downloadTrialBalanceCsv: async (params?: QueryFinancialReportParams): Promise<void> => {
    const qs = buildQuery(params);
    await downloadFile(`/admin/finance/reports/trial-balance/csv${qs}`, 'trial-balance.csv');
  },

  downloadTrialBalancePdf: async (params?: QueryFinancialReportParams): Promise<void> => {
    const qs = buildQuery(params);
    await downloadFile(`/admin/finance/reports/trial-balance/pdf${qs}`, 'trial-balance.pdf');
  },

  downloadProfitLossCsv: async (params?: QueryFinancialReportParams): Promise<void> => {
    const qs = buildQuery(params);
    await downloadFile(`/admin/finance/reports/profit-loss/csv${qs}`, 'profit-loss.csv');
  },

  downloadProfitLossPdf: async (params?: QueryFinancialReportParams): Promise<void> => {
    const qs = buildQuery(params);
    await downloadFile(`/admin/finance/reports/profit-loss/pdf${qs}`, 'profit-loss.pdf');
  },

  downloadBalanceSheetCsv: async (params?: QueryFinancialReportParams): Promise<void> => {
    const qs = buildQuery(params);
    await downloadFile(`/admin/finance/reports/balance-sheet/csv${qs}`, 'balance-sheet.csv');
  },

  downloadBalanceSheetPdf: async (params?: QueryFinancialReportParams): Promise<void> => {
    const qs = buildQuery(params);
    await downloadFile(`/admin/finance/reports/balance-sheet/pdf${qs}`, 'balance-sheet.pdf');
  },

  downloadAccountDrillDownCsv: async (
    accountId: string,
    params?: QueryAccountDrillDownParams,
  ): Promise<void> => {
    const search = new URLSearchParams();
    if (params?.startDate) search.set('startDate', params.startDate);
    if (params?.endDate) search.set('endDate', params.endDate);
    if (params?.period) search.set('period', params.period);
    if (params?.page) search.set('page', String(params.page));
    if (params?.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    await downloadFile(
      `/admin/finance/reports/accounts/${accountId}/csv${qs ? `?${qs}` : ''}`,
      'account-drill-down.csv',
    );
  },

  getControlsReport: async (params?: QueryFinancialReportParams): Promise<FinanceControlsReportDto> => {
    const qs = buildQuery(params);
    const res = await apiClient.get<FinanceControlsReportDto>(`/admin/finance/controls${qs}`);
    return res.data;
  },

  getLedgerIntegrity: async (
    params?: QueryFinancialReportParams,
  ): Promise<{
    findings: ControlFinding[];
    stats: {
      transactionsChecked: number;
      violationsCount: number;
      status: 'PASSED' | 'FAILED';
    };
  }> => {
    const qs = buildQuery(params);
    const res = await apiClient.get<{
      findings: ControlFinding[];
      stats: {
        transactionsChecked: number;
        violationsCount: number;
        status: 'PASSED' | 'FAILED';
      };
    }>(`/admin/finance/controls/ledger-integrity${qs}`);
    return res.data;
  },

  getDomainReconciliations: async (
    params?: QueryFinancialReportParams,
  ): Promise<{
    findings: ControlFinding[];
    domainStats: {
      orders: DomainReconciliationStats;
      payments: DomainReconciliationStats;
      refunds: DomainReconciliationStats;
      expenses: DomainReconciliationStats;
    };
  }> => {
    const qs = buildQuery(params);
    const res = await apiClient.get<{
      findings: ControlFinding[];
      domainStats: {
        orders: DomainReconciliationStats;
        payments: DomainReconciliationStats;
        refunds: DomainReconciliationStats;
        expenses: DomainReconciliationStats;
      };
    }>(`/admin/finance/controls/reconciliations${qs}`);
    return res.data;
  },
};

export type ControlSeverity = 'CRITICAL' | 'WARNING' | 'INFO';

export type ControlType =
  | 'LEDGER_INTEGRITY'
  | 'ORDER_RECONCILIATION'
  | 'PAYMENT_RECONCILIATION'
  | 'REFUND_RECONCILIATION'
  | 'EXPENSE_RECONCILIATION';

export interface ControlFinding {
  id: string;
  controlType: ControlType;
  severity: ControlSeverity;
  ruleCode: string;
  sourceType?: string;
  sourceId?: string;
  transactionId?: string;
  expectedAmountPaise?: number;
  actualAmountPaise?: number;
  currency?: string;
  description: string;
  detectedAt: string;
}

export interface DomainReconciliationStats {
  checked: number;
  matched: number;
  mismatched: number;
  missing: number;
  duplicates: number;
}

export interface ControlSummary {
  status: 'CLEAN' | 'ISSUES_DETECTED';
  totalChecksRun: number;
  passedCount: number;
  failedCount: number;
  criticalCount: number;
  warningCount: number;
  ledgerIntegrity: {
    status: 'PASSED' | 'FAILED';
    transactionsChecked: number;
    violationsCount: number;
  };
  domainReconciliations: {
    orders: DomainReconciliationStats;
    payments: DomainReconciliationStats;
    refunds: DomainReconciliationStats;
    expenses: DomainReconciliationStats;
  };
  period: {
    startDate?: string;
    endDate?: string;
    preset?: string;
  };
  executionTimeMs: number;
  executedAt: string;
}

export interface FinanceControlsReportDto {
  summary: ControlSummary;
  findings: ControlFinding[];
}

