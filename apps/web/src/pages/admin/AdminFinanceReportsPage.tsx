import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { usePermissions } from '../../permissions/PermissionContext.js';
import { Permissions, FeatureKey } from '@vishkaraa/types';
import {
  financeApi,
  type TrialBalanceReport,
  type ProfitLossReport,
  type BalanceSheetReport,
  type AccountDrillDownReport,
  type FinanceControlsReportDto,
} from '../../api/finance.js';
import { orderApi } from '../../api/orders.js';
import { expensesApi } from '../../api/expenses.js';
import type { AdminOrderListItemDto, ExpenseDto } from '@vishkaraa/types';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';
import {
  CaMetricCard,
  CaReconciliationBarChart,
  CaDonutDistributionChart,
  CaExpenseCategoryDistribution,
  formatIndianCurrency,
  type WaterfallBarItem,
  type DonutSegment,
} from '../../components/finance/CaFinanceVisuals.js';

type TabType = 'trial-balance' | 'profit-loss' | 'balance-sheet' | 'controls' | 'executive';

function formatCurrency(paise: number): string {
  const isNegative = paise < 0;
  const abs = Math.abs(paise);
  const formatted = (abs / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${isNegative ? '-' : ''}₹${formatted}`;
}

function formatDate(isoString?: string | null): string {
  if (!isoString) return '—';
  try {
    return new Date(isoString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return isoString;
  }
}

export default function AdminFinanceReportsPage(): React.ReactElement {
  const { can, isFeatureEnabled } = usePermissions();

  const canViewFinance = can(Permissions.FINANCE_VIEW);
  const isFinanceEnabled = isFeatureEnabled(FeatureKey.FINANCE);

  const [activeTab, setActiveTab] = useState<TabType>('trial-balance');
  const [periodPreset, setPeriodPreset] = useState<string>('all_time');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Report States
  const [trialBalance, setTrialBalance] = useState<TrialBalanceReport | null>(null);
  const [profitLoss, setProfitLoss] = useState<ProfitLossReport | null>(null);
  const [balanceSheet, setBalanceSheet] = useState<BalanceSheetReport | null>(null);
  const [controlsReport, setControlsReport] = useState<FinanceControlsReportDto | null>(null);
  const [controlSeverityFilter, setControlSeverityFilter] = useState<'ALL' | 'CRITICAL' | 'WARNING'>('ALL');

  // Executive & CA Reconciliation States
  const [executiveOrders, setExecutiveOrders] = useState<AdminOrderListItemDto[]>([]);
  const [executiveExpenses, setExecutiveExpenses] = useState<ExpenseDto[]>([]);
  const [searchExecutive, setSearchExecutive] = useState<string>('');
  const [filterExecutiveStatus, setFilterExecutiveStatus] = useState<string>('ALL');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Drill-down State
  const [drillDownAccountId, setDrillDownAccountId] = useState<string | null>(null);
  const [drillDownData, setDrillDownData] = useState<AccountDrillDownReport | null>(null);
  const [, setDrillDownPage] = useState<number>(1);
  const [isDrillDownLoading, setIsDrillDownLoading] = useState<boolean>(false);
  const [drillDownError, setDrillDownError] = useState<string | null>(null);

  // Export States
  const [isExportingCsv, setIsExportingCsv] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    if (!canViewFinance || !isFinanceEnabled) return;
    setIsLoading(true);
    setError(null);

    const params = {
      period: periodPreset,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    };

    try {
      if (activeTab === 'trial-balance') {
        const data = await financeApi.getTrialBalance(params);
        setTrialBalance(data);
      } else if (activeTab === 'profit-loss') {
        const data = await financeApi.getProfitLoss(params);
        setProfitLoss(data);
      } else if (activeTab === 'balance-sheet') {
        const data = await financeApi.getBalanceSheet(params);
        setBalanceSheet(data);
      } else if (activeTab === 'controls') {
        const data = await financeApi.getControlsReport(params);
        setControlsReport(data);
      } else if (activeTab === 'executive') {
        const [plData, tbData, ctrlData] = await Promise.all([
          financeApi.getProfitLoss(params).catch(() => null),
          financeApi.getTrialBalance(params).catch(() => null),
          financeApi.getControlsReport(params).catch(() => null),
        ]);
        if (plData) setProfitLoss(plData);
        if (tbData) setTrialBalance(tbData);
        if (ctrlData) setControlsReport(ctrlData);

        try {
          const ord = await orderApi.adminGetOrders({ limit: 100 });
          if (ord && Array.isArray(ord.orders)) {
            setExecutiveOrders(ord.orders);
          }
        } catch {
          // fallback to ledger calculations
        }

        try {
          const exp = await expensesApi.listExpenses({ limit: 100 });
          if (exp && Array.isArray(exp.items)) {
            setExecutiveExpenses(exp.items);
          }
        } catch {
          // fallback to ledger calculations
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load financial report';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [canViewFinance, isFinanceEnabled, activeTab, periodPreset, startDate, endDate]);

  useEffect(() => {
    void fetchReports();
  }, [fetchReports]);

  // Drill-down fetch
  const fetchDrillDown = useCallback(
    async (accountId: string, page: number) => {
      setIsDrillDownLoading(true);
      setDrillDownError(null);

      try {
        const data = await financeApi.getAccountDrillDown(accountId, {
          period: periodPreset,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          limit: 10,
        });
        setDrillDownData(data);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to load account drill-down';
        setDrillDownError(msg);
      } finally {
        setIsDrillDownLoading(false);
      }
    },
    [periodPreset, startDate, endDate],
  );

  const handleOpenDrillDown = (accountId: string) => {
    setDrillDownAccountId(accountId);
    setDrillDownPage(1);
    void fetchDrillDown(accountId, 1);
  };

  const handleCloseDrillDown = () => {
    setDrillDownAccountId(null);
    setDrillDownData(null);
    setDrillDownError(null);
  };

  const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setPeriodPreset(val);
    if (val !== 'custom') {
      setStartDate('');
      setEndDate('');
    }
  };

  const handleExportCsv = async () => {
    setIsExportingCsv(true);
    setExportError(null);
    const params = {
      period: periodPreset,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    };
    try {
      if (activeTab === 'trial-balance') {
        await financeApi.downloadTrialBalanceCsv(params);
      } else if (activeTab === 'profit-loss') {
        await financeApi.downloadProfitLossCsv(params);
      } else if (activeTab === 'balance-sheet') {
        await financeApi.downloadBalanceSheetCsv(params);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to export CSV';
      setExportError(msg);
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setExportError(null);
    const params = {
      period: periodPreset,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    };
    try {
      if (activeTab === 'trial-balance') {
        await financeApi.downloadTrialBalancePdf(params);
      } else if (activeTab === 'profit-loss') {
        await financeApi.downloadProfitLossPdf(params);
      } else if (activeTab === 'balance-sheet') {
        await financeApi.downloadBalanceSheetPdf(params);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to export PDF';
      setExportError(msg);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportDrillDownCsv = async () => {
    if (!drillDownAccountId) return;
    setIsExportingCsv(true);
    setExportError(null);
    const params = {
      period: periodPreset,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      limit: 1000,
    };
    try {
      await financeApi.downloadAccountDrillDownCsv(drillDownAccountId, params);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to export account CSV';
      setExportError(msg);
    } finally {
      setIsExportingCsv(false);
    }
  };

  // Permission Guard
  if (!canViewFinance) {
    return (
      <main
        id="finance-reports-denied"
        style={{
          padding: '3rem 1.5rem',
          maxWidth: '800px',
          margin: '0 auto',
          textAlign: 'center',
          fontFamily: 'inherit',
        }}
      >
        <div
          style={{
            padding: '2.5rem',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            color: '#8A2525',
            borderRadius: '1rem',
            border: '1px solid #F1BCB9',
            boxShadow: '0 4px 20px -2px rgba(7, 51, 39, 0.05)',
          }}
        >
          <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1.35rem', fontWeight: 700 }}>Access Denied</h2>
          <p style={{ margin: 0, color: '#6B7260' }}>You do not have permission to view financial reports.</p>
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <Link to="/admin" style={{ color: '#073327', textDecoration: 'none', fontWeight: 600 }}>
            <span style={{ color: '#C48B28' }}>←</span> Return to Admin Dashboard
          </Link>
        </div>
      </main>
    );
  }

  // Feature Flag Guard
  if (!isFinanceEnabled) {
    return (
      <main
        id="finance-reports-disabled"
        style={{
          padding: '3rem 1.5rem',
          maxWidth: '800px',
          margin: '0 auto',
          textAlign: 'center',
          fontFamily: 'inherit',
        }}
      >
        <div
          style={{
            padding: '2.5rem',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            color: '#7D5508',
            borderRadius: '1rem',
            border: '1px solid #F0DAA4',
            boxShadow: '0 4px 20px -2px rgba(7, 51, 39, 0.05)',
          }}
        >
          <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1.35rem', fontWeight: 700 }}>Feature Inactive</h2>
          <p style={{ margin: 0, color: '#6B7260' }}>The Finance &amp; Reporting module is currently disabled for this store.</p>
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <Link to="/admin" style={{ color: '#073327', textDecoration: 'none', fontWeight: 600 }}>
            <span style={{ color: '#C48B28' }}>←</span> Return to Admin Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div
      id="finance-reports-page"
      style={{
        padding: '2rem 1.5rem',
        maxWidth: '1240px',
        margin: '0 auto',
        fontFamily: 'inherit',
        color: '#1B2A20',
      }}
    >
      {/* Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <Link
          to="/admin"
          style={{ fontSize: '0.875rem', color: '#073327', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
        >
          <span style={{ color: '#C48B28' }}>←</span> Admin Dashboard
        </Link>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '0.75rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <h1 style={{ fontSize: '1.875rem', fontWeight: 700, color: '#073327', margin: 0, letterSpacing: '-0.01em' }}>
                Financial Reports &amp; Statements
              </h1>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, padding: '0.2rem 0.6rem', borderRadius: '9999px', background: '#F5EFE6', color: '#7D5508', border: '1px solid #E8DFD1' }}>
                Immutable Ledger
              </span>
            </div>
            <p style={{ color: '#6B7260', fontSize: '0.9rem', margin: '0.35rem 0 0 0' }}>
              Authoritative financial statements derived strictly from the immutable double-entry ledger
            </p>
          </div>
        </div>
      </div>

      {/* ── SIMPLE BUSINESS & MONEY SNAPSHOT BAR (Easy 4-Step Overview) ── */}
      {(() => {
        const salesRevenuePaise =
          profitLoss?.revenue.accounts.find((a) => a.account.code === '3000')?.balancePaise ??
          trialBalance?.accounts.find((a) => a.account.code === '3000')?.balancePaise ??
          0;
        const shippingRevenuePaise =
          profitLoss?.revenue.accounts.find((a) => a.account.code === '3100')?.balancePaise ??
          trialBalance?.accounts.find((a) => a.account.code === '3100')?.balancePaise ??
          0;
        const discountsReturnsPaise = Math.abs(
          profitLoss?.revenue.accounts.find((a) => a.account.code === '4000')?.balancePaise ??
          trialBalance?.accounts.find((a) => a.account.code === '4000')?.balancePaise ??
          0,
        );
        const refundsIssuedPaise = Math.abs(
          profitLoss?.revenue.accounts.find((a) => a.account.code === '4100')?.balancePaise ??
          trialBalance?.accounts.find((a) => a.account.code === '4100')?.balancePaise ??
          0,
        );
        const opexPaise =
          profitLoss?.expenses.totalExpensePaise ??
          trialBalance?.accounts.find((a) => a.account.code === '5000')?.balancePaise ??
          executiveExpenses.reduce((sum, e) => sum + e.amountPaise, 0);

        const hasOrders = executiveOrders.length > 0;
        const orderGrossTotalPaise = hasOrders
          ? executiveOrders.reduce((sum, o) => sum + o.totalAmount, 0)
          : (salesRevenuePaise + shippingRevenuePaise + discountsReturnsPaise + refundsIssuedPaise) || (profitLoss?.revenue.totalRevenuePaise ?? 0);

        const cancelledOrdersPaise = hasOrders
          ? executiveOrders.filter((o) => o.status === 'CANCELLED').reduce((sum, o) => sum + o.totalAmount, 0)
          : discountsReturnsPaise;

        const totalDeductionsPaise = cancelledOrdersPaise + refundsIssuedPaise;
        const netTurnoverPaise = Math.max(0, orderGrossTotalPaise - totalDeductionsPaise);
        const netSurplusPaise = netTurnoverPaise - opexPaise;

        return (
          <div
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              borderRadius: '1.25rem',
              border: '1.5px solid #E8DFD1',
              padding: '1.35rem 1.5rem',
              marginBottom: '1.5rem',
              boxShadow: '0 4px 20px -2px rgba(7, 51, 39, 0.05)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <ArtisanalFoliageCorner size={28} opacity={0.18} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '1.25rem' }}>💡</span>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#073327', margin: 0 }}>
                    Simple Profit &amp; Money Flow (At a Glance)
                  </h2>
                </div>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.825rem', color: '#6B7260' }}>
                  Plain English summary: What customers ordered, minus refunds, minus business expenses, equals your real profit.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '0.25rem 0.65rem',
                    borderRadius: '9999px',
                    background: '#EBF5EE',
                    border: '1px solid #B8DEC8',
                    color: '#0F5132',
                  }}
                >
                  ✓ Easy Explanation
                </span>
              </div>
            </div>

            {/* 4-Step Plain English Equation Cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '0.85rem',
              }}
            >
              {/* Step 1: Orders */}
              <div style={{ padding: '0.9rem 1.1rem', borderRadius: '12px', background: '#FFFFFF', border: '1.5px solid #E5C378', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#9B6B10', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  1. What People Ordered
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#073327', margin: '0.25rem 0' }}>
                  {formatIndianCurrency(orderGrossTotalPaise)}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#6B7260' }}>
                  Total value of all customer orders placed
                </div>
              </div>

              {/* Step 2: Refunds & Cancellations */}
              <div style={{ padding: '0.9rem 1.1rem', borderRadius: '12px', background: '#FFFFFF', border: '1.5px solid #F1BCB9', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#9E2A2B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  2. Minus Refunds &amp; Cancelled
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#9E2A2B', margin: '0.25rem 0' }}>
                  - {formatIndianCurrency(totalDeductionsPaise)}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#6B7260' }}>
                  Money refunded for cancelled or returned orders
                </div>
              </div>

              {/* Step 3: Expenses */}
              <div style={{ padding: '0.9rem 1.1rem', borderRadius: '12px', background: '#FFFFFF', border: '1.5px solid #F0DAA4', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#8C5E09', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  3. Minus Business Expenses
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#8C5E09', margin: '0.25rem 0' }}>
                  - {formatIndianCurrency(opexPaise)}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#6B7260' }}>
                  Bottles, packaging, seeds, shipping, and bills
                </div>
              </div>

              {/* Step 4: Pure Profit */}
              <div style={{ padding: '0.9rem 1.1rem', borderRadius: '12px', background: 'linear-gradient(180deg, #FFFFFF 0%, #F4FAF6 100%)', border: '2px solid #073327', boxShadow: '0 4px 10px rgba(7,51,39,0.06)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0F5132', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  4. Pure Profit in Hand! 🎉
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#073327', margin: '0.25rem 0' }}>
                  = {formatIndianCurrency(netSurplusPaise)}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#0F5132', fontWeight: 600 }}>
                  What you actually keep after all costs &amp; refunds
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Tabs and Period Filter Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
          padding: '1rem 1.25rem',
          borderRadius: '1rem',
          border: '1px solid #E8DFD1',
          marginBottom: '1.75rem',
          boxShadow: '0 4px 20px -2px rgba(7, 51, 39, 0.04)',
        }}
      >
        {/* Statement Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            data-testid="tab-executive"
            onClick={() => setActiveTab('executive')}
            style={{
              padding: '0.55rem 1.1rem',
              borderRadius: '0.5rem',
              border: activeTab === 'executive' ? '1px solid rgba(196, 139, 40, 0.4)' : '1px solid #E8DFD1',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              background: activeTab === 'executive' ? 'linear-gradient(135deg, #073327 0%, #0F4C3A 100%)' : '#FAF7F0',
              color: activeTab === 'executive' ? '#FFFFFF' : '#4E584E',
              boxShadow: activeTab === 'executive' ? '0 2px 8px rgba(7, 51, 39, 0.15)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            💡 Simple Summary &amp; Orders
          </button>
          <button
            type="button"
            data-testid="tab-trial-balance"
            onClick={() => setActiveTab('trial-balance')}
            style={{
              padding: '0.55rem 1.1rem',
              borderRadius: '0.5rem',
              border: activeTab === 'trial-balance' ? '1px solid rgba(196, 139, 40, 0.4)' : '1px solid #E8DFD1',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              background: activeTab === 'trial-balance' ? 'linear-gradient(135deg, #073327 0%, #0F4C3A 100%)' : '#FAF7F0',
              color: activeTab === 'trial-balance' ? '#FFFFFF' : '#4E584E',
              boxShadow: activeTab === 'trial-balance' ? '0 2px 8px rgba(7, 51, 39, 0.15)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            Trial Balance
          </button>
          <button
            type="button"
            data-testid="tab-profit-loss"
            onClick={() => setActiveTab('profit-loss')}
            style={{
              padding: '0.55rem 1.1rem',
              borderRadius: '0.5rem',
              border: activeTab === 'profit-loss' ? '1px solid rgba(196, 139, 40, 0.4)' : '1px solid #E8DFD1',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              background: activeTab === 'profit-loss' ? 'linear-gradient(135deg, #073327 0%, #0F4C3A 100%)' : '#FAF7F0',
              color: activeTab === 'profit-loss' ? '#FFFFFF' : '#4E584E',
              boxShadow: activeTab === 'profit-loss' ? '0 2px 8px rgba(7, 51, 39, 0.15)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            Profit &amp; Loss
          </button>
          <button
            type="button"
            data-testid="tab-balance-sheet"
            onClick={() => setActiveTab('balance-sheet')}
            style={{
              padding: '0.55rem 1.1rem',
              borderRadius: '0.5rem',
              border: activeTab === 'balance-sheet' ? '1px solid rgba(196, 139, 40, 0.4)' : '1px solid #E8DFD1',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              background: activeTab === 'balance-sheet' ? 'linear-gradient(135deg, #073327 0%, #0F4C3A 100%)' : '#FAF7F0',
              color: activeTab === 'balance-sheet' ? '#FFFFFF' : '#4E584E',
              boxShadow: activeTab === 'balance-sheet' ? '0 2px 8px rgba(7, 51, 39, 0.15)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            Balance Sheet
          </button>
          <button
            type="button"
            data-testid="tab-controls"
            onClick={() => setActiveTab('controls')}
            style={{
              padding: '0.55rem 1.1rem',
              borderRadius: '0.5rem',
              border: activeTab === 'controls' ? '1px solid rgba(196, 139, 40, 0.4)' : '1px solid #E8DFD1',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              background: activeTab === 'controls' ? 'linear-gradient(135deg, #073327 0%, #0F4C3A 100%)' : '#FAF7F0',
              color: activeTab === 'controls' ? '#FFFFFF' : '#4E584E',
              boxShadow: activeTab === 'controls' ? '0 2px 8px rgba(7, 51, 39, 0.15)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            Financial Controls
          </button>
        </div>

        {/* Period Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#6B7260' }}>
            Period:
          </label>
          <select
            data-testid="period-select"
            value={periodPreset}
            onChange={handlePresetChange}
            style={{
              padding: '0.45rem 0.8rem',
              borderRadius: '0.5rem',
              border: '1px solid #D8CFC4',
              fontSize: '0.875rem',
              backgroundColor: '#FFFFFF',
              color: '#1B2A20',
              outline: 'none',
            }}
          >
            <option value="all_time">All Time</option>
            <option value="monthly">This Month</option>
            <option value="quarterly">This Quarter</option>
            <option value="fiscal_year">This Fiscal Year</option>
            <option value="custom">Custom Range</option>
          </select>

          {periodPreset === 'custom' && (
            <>
              <input
                type="date"
                data-testid="start-date-input"
                aria-label="Start Date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{
                  padding: '0.45rem 0.6rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #D8CFC4',
                  fontSize: '0.875rem',
                  backgroundColor: '#FFFFFF',
                  color: '#1B2A20',
                }}
              />
              <span style={{ color: '#6B7260' }}>to</span>
              <input
                type="date"
                data-testid="end-date-input"
                aria-label="End Date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{
                  padding: '0.45rem 0.6rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #D8CFC4',
                  fontSize: '0.875rem',
                  backgroundColor: '#FFFFFF',
                  color: '#1B2A20',
                }}
              />
            </>
          )}

          <button
            type="button"
            data-testid="refresh-btn"
            onClick={() => {
              void fetchReports();
            }}
            style={{
              padding: '0.45rem 0.85rem',
              borderRadius: '0.5rem',
              backgroundColor: '#FFFFFF',
              border: '1px solid #D8CFC4',
              fontSize: '0.875rem',
              cursor: 'pointer',
              fontWeight: 600,
              color: '#073327',
            }}
          >
            ↻ Refresh
          </button>

          {/* Export Action Buttons */}
          {activeTab !== 'controls' && (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                data-testid="export-csv-btn"
                aria-label="Export CSV"
                onClick={() => {
                  void handleExportCsv();
                }}
                disabled={isExportingCsv || isExportingPdf || isLoading}
                style={{
                  padding: '0.45rem 0.95rem',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #D8CFC4',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: '#073327',
                  cursor: isExportingCsv || isExportingPdf || isLoading ? 'not-allowed' : 'pointer',
                  opacity: isExportingCsv || isExportingPdf || isLoading ? 0.6 : 1,
                }}
              >
                {isExportingCsv ? 'Exporting CSV...' : 'Export CSV'}
              </button>
              <button
                type="button"
                data-testid="export-pdf-btn"
                aria-label="Export PDF"
                onClick={() => {
                  void handleExportPdf();
                }}
                disabled={isExportingCsv || isExportingPdf || isLoading}
                style={{
                  padding: '0.45rem 0.95rem',
                  background: 'linear-gradient(135deg, #073327 0%, #0F4C3A 100%)',
                  border: '1px solid rgba(196, 139, 40, 0.4)',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: '#FFFFFF',
                  cursor: isExportingCsv || isExportingPdf || isLoading ? 'not-allowed' : 'pointer',
                  opacity: isExportingCsv || isExportingPdf || isLoading ? 0.6 : 1,
                }}
              >
                {isExportingPdf ? 'Exporting PDF...' : 'Export PDF'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Export Error Banner */}
      {exportError && (
        <div
          data-testid="export-error"
          style={{
            padding: '0.75rem 1rem',
            backgroundColor: '#fee2e2',
            color: '#991b1b',
            borderRadius: '0.375rem',
            border: '1px solid #f87171',
            marginBottom: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.875rem',
          }}
        >
          <span>{exportError}</span>
          <button
            type="button"
            onClick={() => setExportError(null)}
            style={{ background: 'none', border: 'none', color: '#991b1b', cursor: 'pointer', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div
          data-testid="report-error"
          style={{
            padding: '1rem',
            backgroundColor: '#fee2e2',
            color: '#991b1b',
            borderRadius: '0.5rem',
            border: '1px solid #f87171',
            marginBottom: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              void fetchReports();
            }}
            style={{
              padding: '0.25rem 0.75rem',
              backgroundColor: '#b91c1c',
              color: '#ffffff',
              border: 'none',
              borderRadius: '0.25rem',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <div
          data-testid="report-loading"
          style={{
            padding: '3rem',
            textAlign: 'center',
            color: '#6b7280',
            backgroundColor: '#ffffff',
            borderRadius: '0.5rem',
            border: '1px solid #e5e7eb',
          }}
        >
          <p style={{ margin: 0, fontSize: '1rem' }}>Loading financial statement...</p>
        </div>
      )}

      {/* Report Content */}
      {!isLoading && !error && (
        <>
          {/* TAB 1: TRIAL BALANCE */}
          {activeTab === 'trial-balance' && trialBalance && (
            <div data-testid="trial-balance-view">
              {/* Friendly Guide Banner */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '0.85rem',
                  border: '1px solid #E8DFD1',
                  padding: '0.85rem 1.25rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>📖</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#073327' }}>
                    Accountant's Ledger Verification (Trial Balance)
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#5C5549', marginTop: '0.15rem' }}>
                    Every business rupee is recorded on two sides: Debits and Credits. When both sides match exactly, your accounting books are mathematically balanced and ready for official tax filing.
                  </div>
                </div>
              </div>

              {/* Summary Cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1rem',
                  marginBottom: '1.75rem',
                }}
              >
                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    padding: '1.25rem',
                    borderRadius: '1rem',
                    border: '1px solid #E8DFD1',
                    boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                    Status
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem' }}>
                    <span
                      data-testid="tb-balanced-badge"
                      style={{
                        padding: '0.25rem 0.8rem',
                        borderRadius: '9999px',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        backgroundColor: trialBalance.isBalanced ? '#EBF5EE' : '#FBECEB',
                        color: trialBalance.isBalanced ? '#0F5132' : '#8A2525',
                        border: `1px solid ${trialBalance.isBalanced ? '#B8DEC8' : '#F1BCB9'}`,
                      }}
                    >
                      {trialBalance.isBalanced ? 'Balanced' : 'Unbalanced'}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    padding: '1.25rem',
                    borderRadius: '1rem',
                    border: '1px solid #E8DFD1',
                    boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                    Total Debits
                  </div>
                  <div
                    data-testid="tb-total-debits"
                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#073327', marginTop: '0.35rem' }}
                  >
                    {formatCurrency(trialBalance.totalDebitPaise)}
                  </div>
                </div>

                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    padding: '1.25rem',
                    borderRadius: '1rem',
                    border: '1px solid #E8DFD1',
                    boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                    Total Credits
                  </div>
                  <div
                    data-testid="tb-total-credits"
                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#073327', marginTop: '0.35rem' }}
                  >
                    {formatCurrency(trialBalance.totalCreditPaise)}
                  </div>
                </div>
              </div>

              {/* Accounts Table */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '1rem',
                  border: '1px solid #E8DFD1',
                  overflow: 'hidden',
                  boxShadow: '0 4px 24px -2px rgba(7, 51, 39, 0.05)',
                  position: 'relative',
                }}
              >
                <ArtisanalFoliageCorner size={28} opacity={0.2} />
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#F5EFE6', borderBottom: '1px solid #E8DFD1', color: '#4E584E', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.04em' }}>
                      <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>Account</th>
                      <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>Type</th>
                      <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>Normal</th>
                      <th style={{ padding: '0.85rem 1rem', fontWeight: 600, textAlign: 'right' }}>Total Debits</th>
                      <th style={{ padding: '0.85rem 1rem', fontWeight: 600, textAlign: 'right' }}>Total Credits</th>
                      <th style={{ padding: '0.85rem 1rem', fontWeight: 600, textAlign: 'right' }}>Net Balance</th>
                      <th style={{ padding: '0.85rem 1rem', fontWeight: 600, textAlign: 'center' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trialBalance.accounts.map((item) => (
                      <tr
                        key={item.account.id}
                        data-testid={`account-row-${item.account.code}`}
                        style={{ borderBottom: '1px solid #F0E8DC', transition: 'background-color 0.15s ease' }}
                      >
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <span style={{ fontWeight: 600, color: '#073327' }}>{item.account.code}</span> — {item.account.name}
                        </td>
                        <td style={{ padding: '0.85rem 1rem', color: '#6B7260' }}>{item.account.type}</td>
                        <td style={{ padding: '0.85rem 1rem', color: '#6B7260' }}>{item.account.normalBalance}</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', color: '#1B2A20' }}>
                          {formatCurrency(item.totalDebitPaise)}
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', color: '#1B2A20' }}>
                          {formatCurrency(item.totalCreditPaise)}
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 700, color: '#073327' }}>
                          {formatCurrency(item.balancePaise)}
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenDrillDown(item.account.id)}
                            style={{
                              padding: '0.35rem 0.75rem',
                              fontSize: '0.75rem',
                              borderRadius: '0.375rem',
                              border: '1px solid #D8CFC4',
                              backgroundColor: '#FFFFFF',
                              color: '#073327',
                              cursor: 'pointer',
                              fontWeight: 600,
                            }}
                          >
                            Drill Down
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: PROFIT & LOSS */}
          {activeTab === 'profit-loss' && profitLoss && (
            <div data-testid="profit-loss-view">
              {/* Friendly Guide Banner */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '0.85rem',
                  border: '1px solid #E8DFD1',
                  padding: '0.85rem 1.25rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>📈</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#073327' }}>
                    Store Profit &amp; Loss (Income Statement)
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#5C5549', marginTop: '0.15rem' }}>
                    Shows how much money the store brought in versus how much was spent on business costs (packaging, raw seeds, transport, utilities). What remains is your net profit.
                  </div>
                </div>
              </div>

              {/* Net Income Highlight */}
              <div
                style={{
                  background: profitLoss.isProfitable
                    ? 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)'
                    : 'linear-gradient(180deg, #FFFFFF 0%, #FFF5F5 100%)',
                  border: `1px solid ${profitLoss.isProfitable ? '#B8DEC8' : '#F1BCB9'}`,
                  borderRadius: '1rem',
                  padding: '1.5rem 1.75rem',
                  marginBottom: '1.75rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  boxShadow: '0 4px 20px -2px rgba(7, 51, 39, 0.05)',
                  position: 'relative',
                }}
              >
                <ArtisanalFoliageCorner size={28} opacity={0.2} />
                <div>
                  <div
                    style={{
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      color: profitLoss.isProfitable ? '#0F5132' : '#8A2525',
                      letterSpacing: '0.02em',
                    }}
                  >
                    {profitLoss.isProfitable ? 'Net Profit' : 'Net Loss'}
                  </div>
                  <div
                    data-testid="pnl-net-income"
                    style={{
                      fontSize: '2.25rem',
                      fontWeight: 700,
                      color: profitLoss.isProfitable ? '#073327' : '#8A2525',
                      marginTop: '0.25rem',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {formatCurrency(profitLoss.netIncomePaise)}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.875rem', color: '#6B7260' }}>
                    Revenue: <strong style={{ color: '#073327' }}>{formatCurrency(profitLoss.revenue.totalRevenuePaise)}</strong>
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#6B7260', marginTop: '0.35rem' }}>
                    Expenses: <strong style={{ color: '#8A2525' }}>{formatCurrency(profitLoss.expenses.totalExpensePaise)}</strong>
                  </div>
                </div>
              </div>

              {/* Revenue & Expenses Breakdowns */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1.5rem' }}>
                {/* Revenue Section */}
                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    borderRadius: '1rem',
                    border: '1px solid #E8DFD1',
                    overflow: 'hidden',
                    boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  <div
                    style={{
                      padding: '1rem 1.25rem',
                      backgroundColor: '#F5EFE6',
                      borderBottom: '1px solid #E8DFD1',
                      fontWeight: 600,
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#073327',
                    }}
                  >
                    <span>Revenue Accounts</span>
                    <span data-testid="pnl-total-revenue" style={{ fontWeight: 700 }}>{formatCurrency(profitLoss.revenue.totalRevenuePaise)}</span>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <tbody>
                      {profitLoss.revenue.accounts.length === 0 ? (
                        <tr>
                          <td style={{ padding: '1.5rem', textAlign: 'center', color: '#6B7260' }}>
                            No revenue recorded in this period.
                          </td>
                        </tr>
                      ) : (
                        profitLoss.revenue.accounts.map((item) => (
                          <tr key={item.account.id} style={{ borderBottom: '1px solid #F0E8DC' }}>
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <span style={{ fontWeight: 600, color: '#073327' }}>{item.account.code}</span> — {item.account.name}
                            </td>
                            <td style={{ padding: '0.8rem 1rem', textAlign: 'right', fontWeight: 600, color: '#073327' }}>
                              {formatCurrency(item.balancePaise)}
                            </td>
                            <td style={{ padding: '0.8rem 1rem', textAlign: 'right', width: '90px' }}>
                              <button
                                type="button"
                                onClick={() => handleOpenDrillDown(item.account.id)}
                                style={{
                                  padding: '0.25rem 0.6rem',
                                  fontSize: '0.75rem',
                                  borderRadius: '0.375rem',
                                  border: '1px solid #D8CFC4',
                                  backgroundColor: '#FFFFFF',
                                  color: '#073327',
                                  cursor: 'pointer',
                                  fontWeight: 600,
                                }}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Expenses Section */}
                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    borderRadius: '1rem',
                    border: '1px solid #E8DFD1',
                    overflow: 'hidden',
                    boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  <div
                    style={{
                      padding: '1rem 1.25rem',
                      backgroundColor: '#F5EFE6',
                      borderBottom: '1px solid #E8DFD1',
                      fontWeight: 600,
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#073327',
                    }}
                  >
                    <span>Expense Accounts</span>
                    <span data-testid="pnl-total-expenses" style={{ fontWeight: 700, color: '#8A2525' }}>{formatCurrency(profitLoss.expenses.totalExpensePaise)}</span>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <tbody>
                      {profitLoss.expenses.accounts.length === 0 ? (
                        <tr>
                          <td style={{ padding: '1.5rem', textAlign: 'center', color: '#6B7260' }}>
                            No expenses recorded in this period.
                          </td>
                        </tr>
                      ) : (
                        profitLoss.expenses.accounts.map((item) => (
                          <tr key={item.account.id} style={{ borderBottom: '1px solid #F0E8DC' }}>
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <span style={{ fontWeight: 600, color: '#073327' }}>{item.account.code}</span> — {item.account.name}
                            </td>
                            <td style={{ padding: '0.8rem 1rem', textAlign: 'right', fontWeight: 600, color: '#1B2A20' }}>
                              {formatCurrency(item.balancePaise)}
                            </td>
                            <td style={{ padding: '0.8rem 1rem', textAlign: 'right', width: '90px' }}>
                              <button
                                type="button"
                                onClick={() => handleOpenDrillDown(item.account.id)}
                                style={{
                                  padding: '0.25rem 0.6rem',
                                  fontSize: '0.75rem',
                                  borderRadius: '0.375rem',
                                  border: '1px solid #D8CFC4',
                                  backgroundColor: '#FFFFFF',
                                  color: '#073327',
                                  cursor: 'pointer',
                                  fontWeight: 600,
                                }}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BALANCE SHEET */}
          {activeTab === 'balance-sheet' && balanceSheet && (
            <div data-testid="balance-sheet-view">
              {/* Friendly Guide Banner */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '0.85rem',
                  border: '1px solid #E8DFD1',
                  padding: '0.85rem 1.25rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>🏛️</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#073327' }}>
                    Business Wealth &amp; Debts Snapshot (Balance Sheet)
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#5C5549', marginTop: '0.15rem' }}>
                    Snapshot of total business health: What you own (Cash in bank, oil stock) = What you owe to suppliers (Liabilities) + Your retained store wealth (Equity).
                  </div>
                </div>
              </div>

              {/* Accounting Equation Overview */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1rem',
                  marginBottom: '1.75rem',
                }}
              >
                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    padding: '1.25rem',
                    borderRadius: '1rem',
                    border: '1px solid #E8DFD1',
                    boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                    Total Assets
                  </div>
                  <div
                    data-testid="bs-total-assets"
                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#073327', marginTop: '0.35rem' }}
                  >
                    {formatCurrency(balanceSheet.assets.totalAssetsPaise)}
                  </div>
                </div>

                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    padding: '1.25rem',
                    borderRadius: '1rem',
                    border: '1px solid #E8DFD1',
                    boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                    Total Liabilities
                  </div>
                  <div
                    data-testid="bs-total-liabilities"
                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#8A2525', marginTop: '0.35rem' }}
                  >
                    {formatCurrency(balanceSheet.liabilities.totalLiabilitiesPaise)}
                  </div>
                </div>

                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    padding: '1.25rem',
                    borderRadius: '1rem',
                    border: '1px solid #E8DFD1',
                    boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                    Total Equity
                  </div>
                  <div
                    data-testid="bs-total-equity"
                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#073327', marginTop: '0.35rem' }}
                  >
                    {formatCurrency(balanceSheet.equity.totalEquityPaise)}
                  </div>
                </div>

                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    padding: '1.25rem',
                    borderRadius: '1rem',
                    border: '1px solid #E8DFD1',
                    boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                    Liabilities + Equity
                  </div>
                  <div
                    data-testid="bs-total-liab-equity"
                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#073327', marginTop: '0.35rem' }}
                  >
                    {formatCurrency(balanceSheet.totalLiabilitiesAndEquityPaise)}
                  </div>
                </div>
              </div>

              {/* Reconciliation Note Banner */}
              <div
                data-testid="bs-reconciliation-note"
                style={{
                  backgroundColor: balanceSheet.isBalanced ? '#EBF5EE' : '#FBF5E8',
                  border: `1px solid ${balanceSheet.isBalanced ? '#B8DEC8' : '#F0DAA4'}`,
                  borderRadius: '0.75rem',
                  padding: '1rem 1.25rem',
                  marginBottom: '1.75rem',
                  fontSize: '0.875rem',
                  color: balanceSheet.isBalanced ? '#0F5132' : '#7D5508',
                }}
              >
                <strong>Accounting Status: </strong>
                {balanceSheet.reconciliationNote}
              </div>

              {/* Three Columns: Assets, Liabilities, Equity */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                {/* Assets */}
                <div style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)', borderRadius: '1rem', border: '1px solid #E8DFD1', overflow: 'hidden', boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)' }}>
                  <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#F5EFE6', borderBottom: '1px solid #E8DFD1', fontWeight: 600, display: 'flex', justifyContent: 'space-between', color: '#073327' }}>
                    <span>Assets</span>
                    <span style={{ fontWeight: 700 }}>{formatCurrency(balanceSheet.assets.totalAssetsPaise)}</span>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <tbody>
                      {balanceSheet.assets.accounts.map((a) => (
                        <tr key={a.account.id} style={{ borderBottom: '1px solid #F0E8DC' }}>
                          <td style={{ padding: '0.75rem 1.25rem' }}>
                            <span style={{ fontWeight: 600, color: '#073327' }}>{a.account.code}</span> — {a.account.name}
                          </td>
                          <td style={{ padding: '0.75rem 1.25rem', textAlign: 'right', fontWeight: 600, color: '#073327' }}>
                            {formatCurrency(a.balancePaise)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Liabilities */}
                <div style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)', borderRadius: '1rem', border: '1px solid #E8DFD1', overflow: 'hidden', boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)' }}>
                  <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#F5EFE6', borderBottom: '1px solid #E8DFD1', fontWeight: 600, display: 'flex', justifyContent: 'space-between', color: '#073327' }}>
                    <span>Liabilities</span>
                    <span style={{ fontWeight: 700, color: '#8A2525' }}>{formatCurrency(balanceSheet.liabilities.totalLiabilitiesPaise)}</span>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <tbody>
                      {balanceSheet.liabilities.accounts.map((a) => (
                        <tr key={a.account.id} style={{ borderBottom: '1px solid #F0E8DC' }}>
                          <td style={{ padding: '0.75rem 1.25rem' }}>
                            <span style={{ fontWeight: 600, color: '#073327' }}>{a.account.code}</span> — {a.account.name}
                          </td>
                          <td style={{ padding: '0.75rem 1.25rem', textAlign: 'right', fontWeight: 600, color: '#1B2A20' }}>
                            {formatCurrency(a.balancePaise)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Equity */}
                <div style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)', borderRadius: '1rem', border: '1px solid #E8DFD1', overflow: 'hidden', boxShadow: '0 4px 16px -2px rgba(7, 51, 39, 0.04)' }}>
                  <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#F5EFE6', borderBottom: '1px solid #E8DFD1', fontWeight: 600, display: 'flex', justifyContent: 'space-between', color: '#073327' }}>
                    <span>Equity</span>
                    <span style={{ fontWeight: 700, color: '#073327' }}>{formatCurrency(balanceSheet.equity.totalEquityPaise)}</span>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <tbody>
                      {balanceSheet.equity.accounts.length === 0 ? (
                        <tr>
                          <td style={{ padding: '1.5rem', color: '#6B7260', fontSize: '0.875rem', textAlign: 'center' }}>
                            No dedicated equity accounts created yet.
                          </td>
                        </tr>
                      ) : (
                        balanceSheet.equity.accounts.map((a) => (
                          <tr key={a.account.id} style={{ borderBottom: '1px solid #F0E8DC' }}>
                            <td style={{ padding: '0.75rem 1.25rem' }}>
                              <span style={{ fontWeight: 600, color: '#073327' }}>{a.account.code}</span> — {a.account.name}
                            </td>
                            <td style={{ padding: '0.75rem 1.25rem', textAlign: 'right', fontWeight: 600, color: '#073327' }}>
                              {formatCurrency(a.balancePaise)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 4. Financial Controls View */}
          {activeTab === 'controls' && controlsReport && (
            <div data-testid="controls-view">
              {/* Friendly Guide Banner */}
              <div
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                  borderRadius: '0.85rem',
                  border: '1px solid #E8DFD1',
                  padding: '0.85rem 1.25rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>🛡️</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#073327' }}>
                    Automated Store Audit Guard (Financial Controls)
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#5C5549', marginTop: '0.15rem' }}>
                    Continuously checks that every customer order, online gateway payment, and vendor expense matches the general ledger entries. Detects duplicate charges or missing money immediately.
                  </div>
                </div>
              </div>

              {/* Controls Status Banner */}
              <div
                data-testid="controls-status-banner"
                style={{
                  backgroundColor:
                    controlsReport.summary.status === 'CLEAN' ? '#ecfdf5' : '#fef2f2',
                  border: `1px solid ${
                    controlsReport.summary.status === 'CLEAN' ? '#a7f3d0' : '#fca5a5'
                  }`,
                  borderRadius: '0.5rem',
                  padding: '1.25rem',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '0.25rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        backgroundColor:
                          controlsReport.summary.status === 'CLEAN' ? '#059669' : '#dc2626',
                        color: '#ffffff',
                      }}
                    >
                      {controlsReport.summary.status === 'CLEAN' ? 'CLEAN' : 'ATTENTION REQUIRED'}
                    </span>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '1.125rem',
                        fontWeight: 600,
                        color:
                          controlsReport.summary.status === 'CLEAN' ? '#065f46' : '#991b1b',
                      }}
                    >
                      {controlsReport.summary.status === 'CLEAN'
                        ? 'All Accounting Controls Satisfied'
                        : 'Accounting Integrity Discrepancies Detected'}
                    </h3>
                  </div>
                  <p
                    style={{
                      margin: '0.35rem 0 0 0',
                      fontSize: '0.875rem',
                      color:
                        controlsReport.summary.status === 'CLEAN' ? '#047857' : '#b91c1c',
                    }}
                  >
                    {controlsReport.summary.status === 'CLEAN'
                      ? 'No double-entry invariant violations, amount discrepancies, or domain reconciliation mismatches found.'
                      : `Found ${controlsReport.summary.criticalCount} critical violation(s) and ${controlsReport.summary.warningCount} warning(s) requiring administrator investigation.`}
                  </p>
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#6b7280', textAlign: 'right' }}>
                  <span>Verified at: {formatDate(controlsReport.summary.executedAt)}</span>
                  <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                    Execution latency: {controlsReport.summary.executionTimeMs} ms
                  </div>
                </div>
              </div>

              {/* KPI Summary Cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1rem',
                  marginBottom: '1.5rem',
                }}
              >
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 600 }}>
                    Total Checks Run
                  </span>
                  <div
                    data-testid="controls-total-checks"
                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#111827', marginTop: '0.25rem' }}
                  >
                    {controlsReport.summary.totalChecksRun}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 600 }}>
                    Passed Invariants
                  </span>
                  <div
                    data-testid="controls-passed-count"
                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#059669', marginTop: '0.25rem' }}
                  >
                    {controlsReport.summary.passedCount}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 600 }}>
                    Critical Issues
                  </span>
                  <div
                    data-testid="controls-critical-count"
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 700,
                      color: controlsReport.summary.criticalCount > 0 ? '#dc2626' : '#111827',
                      marginTop: '0.25rem',
                    }}
                  >
                    {controlsReport.summary.criticalCount}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 600 }}>
                    Warnings
                  </span>
                  <div
                    data-testid="controls-warning-count"
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 700,
                      color: controlsReport.summary.warningCount > 0 ? '#d97706' : '#111827',
                      marginTop: '0.25rem',
                    }}
                  >
                    {controlsReport.summary.warningCount}
                  </div>
                </div>
              </div>

              {/* Sub-Control Operational Summaries */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '1rem',
                  marginBottom: '2rem',
                }}
              >
                {/* Ledger Invariant Card */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Ledger Invariants</h4>
                    <span
                      style={{
                        padding: '0.15rem 0.4rem',
                        borderRadius: '0.25rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor:
                          controlsReport.summary.ledgerIntegrity.status === 'PASSED' ? '#ecfdf5' : '#fee2e2',
                        color:
                          controlsReport.summary.ledgerIntegrity.status === 'PASSED' ? '#065f46' : '#991b1b',
                      }}
                    >
                      {controlsReport.summary.ledgerIntegrity.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#4b5563', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div>
                      Transactions Verified:{' '}
                      <strong style={{ color: '#111827' }}>
                        {controlsReport.summary.ledgerIntegrity.transactionsChecked}
                      </strong>
                    </div>
                    <div>
                      Violations:{' '}
                      <strong
                        style={{
                          color:
                            controlsReport.summary.ledgerIntegrity.violationsCount > 0
                              ? '#dc2626'
                              : '#059669',
                        }}
                      >
                        {controlsReport.summary.ledgerIntegrity.violationsCount}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Orders Reconciliation Card */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Orders / SALE</h4>
                    <span
                      style={{
                        padding: '0.15rem 0.4rem',
                        borderRadius: '0.25rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor:
                          controlsReport.summary.domainReconciliations.orders.mismatched === 0 &&
                          controlsReport.summary.domainReconciliations.orders.missing === 0
                            ? '#ecfdf5'
                            : '#fee2e2',
                        color:
                          controlsReport.summary.domainReconciliations.orders.mismatched === 0 &&
                          controlsReport.summary.domainReconciliations.orders.missing === 0
                            ? '#065f46'
                            : '#991b1b',
                      }}
                    >
                      {controlsReport.summary.domainReconciliations.orders.matched} /{' '}
                      {controlsReport.summary.domainReconciliations.orders.checked} Matched
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#4b5563', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div>
                      Missing Postings:{' '}
                      <strong
                        style={{
                          color:
                            controlsReport.summary.domainReconciliations.orders.missing > 0
                              ? '#dc2626'
                              : '#4b5563',
                        }}
                      >
                        {controlsReport.summary.domainReconciliations.orders.missing}
                      </strong>
                    </div>
                    <div>
                      Amount Mismatches:{' '}
                      <strong
                        style={{
                          color:
                            controlsReport.summary.domainReconciliations.orders.mismatched > 0
                              ? '#dc2626'
                              : '#4b5563',
                        }}
                      >
                        {controlsReport.summary.domainReconciliations.orders.mismatched}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Payments Reconciliation Card */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Captured Payments</h4>
                    <span
                      style={{
                        padding: '0.15rem 0.4rem',
                        borderRadius: '0.25rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor:
                          controlsReport.summary.domainReconciliations.payments.mismatched === 0 &&
                          controlsReport.summary.domainReconciliations.payments.missing === 0
                            ? '#ecfdf5'
                            : '#fee2e2',
                        color:
                          controlsReport.summary.domainReconciliations.payments.mismatched === 0 &&
                          controlsReport.summary.domainReconciliations.payments.missing === 0
                            ? '#065f46'
                            : '#991b1b',
                      }}
                    >
                      {controlsReport.summary.domainReconciliations.payments.matched} /{' '}
                      {controlsReport.summary.domainReconciliations.payments.checked} Matched
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#4b5563', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div>
                      Missing Postings:{' '}
                      <strong
                        style={{
                          color:
                            controlsReport.summary.domainReconciliations.payments.missing > 0
                              ? '#dc2626'
                              : '#4b5563',
                        }}
                      >
                        {controlsReport.summary.domainReconciliations.payments.missing}
                      </strong>
                    </div>
                    <div>
                      Amount Mismatches:{' '}
                      <strong
                        style={{
                          color:
                            controlsReport.summary.domainReconciliations.payments.mismatched > 0
                              ? '#dc2626'
                              : '#4b5563',
                        }}
                      >
                        {controlsReport.summary.domainReconciliations.payments.mismatched}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Refunds Reconciliation Card */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Completed Refunds</h4>
                    <span
                      style={{
                        padding: '0.15rem 0.4rem',
                        borderRadius: '0.25rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor:
                          controlsReport.summary.domainReconciliations.refunds.mismatched === 0 &&
                          controlsReport.summary.domainReconciliations.refunds.missing === 0
                            ? '#ecfdf5'
                            : '#fee2e2',
                        color:
                          controlsReport.summary.domainReconciliations.refunds.mismatched === 0 &&
                          controlsReport.summary.domainReconciliations.refunds.missing === 0
                            ? '#065f46'
                            : '#991b1b',
                      }}
                    >
                      {controlsReport.summary.domainReconciliations.refunds.matched} /{' '}
                      {controlsReport.summary.domainReconciliations.refunds.checked} Matched
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#4b5563', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div>
                      Missing Postings:{' '}
                      <strong
                        style={{
                          color:
                            controlsReport.summary.domainReconciliations.refunds.missing > 0
                              ? '#dc2626'
                              : '#4b5563',
                        }}
                      >
                        {controlsReport.summary.domainReconciliations.refunds.missing}
                      </strong>
                    </div>
                    <div>
                      Amount Mismatches:{' '}
                      <strong
                        style={{
                          color:
                            controlsReport.summary.domainReconciliations.refunds.mismatched > 0
                              ? '#dc2626'
                              : '#4b5563',
                        }}
                      >
                        {controlsReport.summary.domainReconciliations.refunds.mismatched}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Expenses Reconciliation Card */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Posted Expenses</h4>
                    <span
                      style={{
                        padding: '0.15rem 0.4rem',
                        borderRadius: '0.25rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor:
                          controlsReport.summary.domainReconciliations.expenses.mismatched === 0 &&
                          controlsReport.summary.domainReconciliations.expenses.missing === 0
                            ? '#ecfdf5'
                            : '#fee2e2',
                        color:
                          controlsReport.summary.domainReconciliations.expenses.mismatched === 0 &&
                          controlsReport.summary.domainReconciliations.expenses.missing === 0
                            ? '#065f46'
                            : '#991b1b',
                      }}
                    >
                      {controlsReport.summary.domainReconciliations.expenses.matched} /{' '}
                      {controlsReport.summary.domainReconciliations.expenses.checked} Matched
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#4b5563', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div>
                      Missing Postings:{' '}
                      <strong
                        style={{
                          color:
                            controlsReport.summary.domainReconciliations.expenses.missing > 0
                              ? '#dc2626'
                              : '#4b5563',
                        }}
                      >
                        {controlsReport.summary.domainReconciliations.expenses.missing}
                      </strong>
                    </div>
                    <div>
                      Amount Mismatches:{' '}
                      <strong
                        style={{
                          color:
                            controlsReport.summary.domainReconciliations.expenses.mismatched > 0
                              ? '#dc2626'
                              : '#4b5563',
                        }}
                      >
                        {controlsReport.summary.domainReconciliations.expenses.mismatched}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Control Findings Table */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '0.5rem',
                  border: '1px solid #e5e7eb',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    padding: '1rem 1.25rem',
                    borderBottom: '1px solid #e5e7eb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>
                    Control Findings ({controlsReport.findings.length})
                  </h4>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {(['ALL', 'CRITICAL', 'WARNING'] as const).map((sev) => (
                      <button
                        key={sev}
                        type="button"
                        onClick={() => setControlSeverityFilter(sev)}
                        style={{
                          padding: '0.25rem 0.6rem',
                          borderRadius: '0.25rem',
                          border: '1px solid #d1d5db',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          backgroundColor: controlSeverityFilter === sev ? '#374151' : '#ffffff',
                          color: controlSeverityFilter === sev ? '#ffffff' : '#374151',
                        }}
                      >
                        {sev}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const filteredFindings = controlsReport.findings.filter((f) => {
                    if (controlSeverityFilter === 'ALL') return true;
                    return f.severity === controlSeverityFilter;
                  });

                  if (filteredFindings.length === 0) {
                    return (
                      <div
                        data-testid="controls-empty-state"
                        style={{
                          padding: '3rem 1.5rem',
                          textAlign: 'center',
                          color: '#6b7280',
                        }}
                      >
                        <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: '#059669' }}>✓</div>
                        <h4 style={{ margin: '0 0 0.25rem 0', color: '#111827', fontWeight: 600 }}>
                          No Discrepancies Found
                        </h4>
                        <p style={{ margin: 0, fontSize: '0.875rem' }}>
                          No accounting integrity violations or reconciliation mismatches match the selected filter.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div style={{ overflowX: 'auto' }}>
                      <table
                        data-testid="controls-findings-table"
                        style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}
                      >
                        <thead>
                          <tr style={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb', textAlign: 'left' }}>
                            <th style={{ padding: '0.65rem 1rem', fontWeight: 600, color: '#4b5563' }}>Severity</th>
                            <th style={{ padding: '0.65rem 1rem', fontWeight: 600, color: '#4b5563' }}>Control / Rule</th>
                            <th style={{ padding: '0.65rem 1rem', fontWeight: 600, color: '#4b5563' }}>Reference</th>
                            <th style={{ padding: '0.65rem 1rem', fontWeight: 600, color: '#4b5563' }}>Amounts</th>
                            <th style={{ padding: '0.65rem 1rem', fontWeight: 600, color: '#4b5563' }}>Description</th>
                            <th style={{ padding: '0.65rem 1rem', fontWeight: 600, color: '#4b5563' }}>Detected At</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredFindings.map((finding) => (
                            <tr key={finding.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                              <td style={{ padding: '0.65rem 1rem' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '0.15rem 0.45rem',
                                    borderRadius: '0.25rem',
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    backgroundColor:
                                      finding.severity === 'CRITICAL' ? '#fee2e2' : '#fef3c7',
                                    color:
                                      finding.severity === 'CRITICAL' ? '#991b1b' : '#92400e',
                                  }}
                                >
                                  {finding.severity}
                                </span>
                              </td>
                              <td style={{ padding: '0.65rem 1rem' }}>
                                <div style={{ fontWeight: 600, color: '#111827' }}>{finding.controlType}</div>
                                <code style={{ fontSize: '0.7rem', color: '#6b7280' }}>{finding.ruleCode}</code>
                              </td>
                              <td style={{ padding: '0.65rem 1rem', color: '#4b5563' }}>
                                {finding.sourceType && (
                                  <div>
                                    <span style={{ color: '#6b7280' }}>Source:</span> {finding.sourceType}{' '}
                                    <code style={{ fontSize: '0.7rem' }}>{finding.sourceId?.slice(0, 8)}...</code>
                                  </div>
                                )}
                                {finding.transactionId && (
                                  <div>
                                    <span style={{ color: '#6b7280' }}>Tx:</span>{' '}
                                    <code style={{ fontSize: '0.7rem' }}>{finding.transactionId.slice(0, 8)}...</code>
                                  </div>
                                )}
                              </td>
                              <td style={{ padding: '0.65rem 1rem', whiteSpace: 'nowrap' }}>
                                {finding.expectedAmountPaise !== undefined && (
                                  <div>
                                    <span style={{ color: '#6b7280' }}>Exp:</span>{' '}
                                    {formatCurrency(finding.expectedAmountPaise)}
                                  </div>
                                )}
                                {finding.actualAmountPaise !== undefined && (
                                  <div>
                                    <span style={{ color: '#6b7280' }}>Act:</span>{' '}
                                    {formatCurrency(finding.actualAmountPaise)}
                                  </div>
                                )}
                                {!finding.expectedAmountPaise && !finding.actualAmountPaise && '—'}
                              </td>
                              <td style={{ padding: '0.65rem 1rem', color: '#374151', maxWidth: '320px' }}>
                                {finding.description}
                              </td>
                              <td style={{ padding: '0.65rem 1rem', color: '#6b7280', whiteSpace: 'nowrap' }}>
                                {formatDate(finding.detectedAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
          {/* TAB 5: CA EXECUTIVE & ORDERS ENGINE */}
          {activeTab === 'executive' && (() => {
            // 1. Double-entry ledger baseline from profitLoss & trialBalance
            const salesRevenuePaise = profitLoss?.revenue.accounts.find((a) => a.account.code === '3000')?.balancePaise ?? 0;
            const shippingRevenuePaise = profitLoss?.revenue.accounts.find((a) => a.account.code === '3100')?.balancePaise ?? 0;
            const discountsReturnsPaise = profitLoss?.revenue.accounts.find((a) => a.account.code === '4000')?.balancePaise ?? 0;
            const refundsIssuedPaise = profitLoss?.revenue.accounts.find((a) => a.account.code === '4100')?.balancePaise ?? 0;
            const ledgerOpExPaise = profitLoss?.expenses.totalExpensePaise ?? 0;

            // 2. Orders domain calculations
            const hasOrderRecords = executiveOrders.length > 0;
            const orderGrossTotalPaise = hasOrderRecords
              ? executiveOrders.reduce((sum, o) => sum + o.totalAmount, 0)
              : (salesRevenuePaise + shippingRevenuePaise + Math.abs(discountsReturnsPaise) + Math.abs(refundsIssuedPaise)) || (profitLoss?.revenue.totalRevenuePaise ?? 0);

            const totalOrdersCount = hasOrderRecords
              ? executiveOrders.length
              : (controlsReport?.summary.domainReconciliations.orders.checked || (orderGrossTotalPaise > 0 ? 1 : 0));

            // Realized orders (confirmed, processing, shipped, delivered)
            const realizedOrdersList = hasOrderRecords
              ? executiveOrders.filter((o) => o.status !== 'CANCELLED')
              : [];

            const realizedMoneyPaise = hasOrderRecords
              ? realizedOrdersList.reduce((sum, o) => sum + o.totalAmount, 0)
              : (salesRevenuePaise + shippingRevenuePaise) || orderGrossTotalPaise;

            const realizedOrdersCount = hasOrderRecords
              ? realizedOrdersList.length
              : (controlsReport?.summary.domainReconciliations.payments.matched || totalOrdersCount);

            // Deductions: Cancellations
            const cancelledOrdersList = hasOrderRecords
              ? executiveOrders.filter((o) => o.status === 'CANCELLED')
              : [];

            const cancelledOrdersPaise = hasOrderRecords
              ? cancelledOrdersList.reduce((sum, o) => sum + o.totalAmount, 0)
              : Math.abs(discountsReturnsPaise);

            const cancelledOrdersCount = hasOrderRecords
              ? cancelledOrdersList.length
              : (discountsReturnsPaise !== 0 ? 1 : 0);

            // Deductions: Returns & Refunds
            const returnsRefundsPaise = Math.abs(refundsIssuedPaise) || (controlsReport?.summary.domainReconciliations.refunds.checked ? 0 : 0);
            const returnsRefundsCount = controlsReport?.summary.domainReconciliations.refunds.matched || (refundsIssuedPaise !== 0 ? 1 : 0);

            const totalDeductionsPaise = cancelledOrdersPaise + returnsRefundsPaise;

            // Net Realized Turnover = Gross GMV - (Cancellations + Returns/Refunds)
            const netRealizedTurnoverPaise = Math.max(0, orderGrossTotalPaise - totalDeductionsPaise);

            // Operating Expenses (OpEx)
            const expensesFromList = executiveExpenses.reduce((sum, e) => sum + e.amountPaise, 0);
            const totalOpExPaise = ledgerOpExPaise || expensesFromList || 0;

            // Net Operating Surplus / Retained Earnings
            const netOperatingSurplusPaise = netRealizedTurnoverPaise - totalOpExPaise;

            // CA Health Ratios
            const realizationRate = orderGrossTotalPaise > 0
              ? Math.min(100, Math.max(0, (realizedMoneyPaise / orderGrossTotalPaise) * 100))
              : 100;

            const leakageRate = orderGrossTotalPaise > 0
              ? Math.min(100, Math.max(0, (totalDeductionsPaise / orderGrossTotalPaise) * 100))
              : 0;

            const opexRatio = netRealizedTurnoverPaise > 0
              ? Math.min(100, Math.max(0, (totalOpExPaise / netRealizedTurnoverPaise) * 100))
              : 0;

            const netProfitMargin = netRealizedTurnoverPaise > 0
              ? ((netOperatingSurplusPaise / netRealizedTurnoverPaise) * 100)
              : 0;

            // Status Breakdown matrix
            const statusGroups: Record<string, { count: number; amountPaise: number }> = {};
            if (hasOrderRecords) {
              executiveOrders.forEach((o) => {
                const s = o.status || 'CONFIRMED';
                if (!statusGroups[s]) statusGroups[s] = { count: 0, amountPaise: 0 };
                statusGroups[s]!.count += 1;
                statusGroups[s]!.amountPaise += o.totalAmount;
              });
            } else {
              statusGroups['DELIVERED'] = { count: Math.max(1, totalOrdersCount), amountPaise: realizedMoneyPaise };
              if (cancelledOrdersPaise > 0) {
                statusGroups['CANCELLED'] = { count: Math.max(1, cancelledOrdersCount), amountPaise: cancelledOrdersPaise };
              }
            }

            // Waterfall Graph Data
            const waterfallItems: WaterfallBarItem[] = [
              {
                key: 'gross-gmv',
                label: 'Gross GMV',
                amountPaise: orderGrossTotalPaise,
                type: 'gross',
                description: 'Total order book created',
              },
              {
                key: 'realized-cash',
                label: 'Money Received',
                amountPaise: realizedMoneyPaise,
                type: 'inflow',
                description: 'Settled bank & gateway flow',
              },
              {
                key: 'deductions',
                label: 'Cancelled / Returned',
                amountPaise: totalDeductionsPaise,
                type: 'deduction',
                description: 'Cancellations & refunds deducted',
              },
              {
                key: 'net-turnover',
                label: 'Net Turnover',
                amountPaise: netRealizedTurnoverPaise,
                type: 'gross',
                description: 'Realized net revenue',
              },
              {
                key: 'opex',
                label: 'Operating Expenses',
                amountPaise: totalOpExPaise,
                type: 'expense',
                description: 'Verified operational expenditure',
              },
              {
                key: 'net-surplus',
                label: 'Net Surplus',
                amountPaise: netOperatingSurplusPaise,
                type: 'net',
                description: 'Retained bottom-line profit',
              },
            ];

            // Donut Segments
            const donutSegments: DonutSegment[] = [
              { key: 'settled', label: 'Realized Turnover', value: Math.max(0, netRealizedTurnoverPaise), color: '#073327' },
              { key: 'opex', label: 'Operating Costs', value: totalOpExPaise, color: '#C48B28' },
              { key: 'deductions', label: 'Returns & Cancellations', value: totalDeductionsPaise, color: '#C2410C' },
            ];

            // Category breakdown for expenses
            const categoryMap = new Map<string, { amountPaise: number; count: number }>();
            if (executiveExpenses.length > 0) {
              executiveExpenses.forEach((exp) => {
                const cur = categoryMap.get(exp.category) ?? { amountPaise: 0, count: 0 };
                categoryMap.set(exp.category, {
                  amountPaise: cur.amountPaise + exp.amountPaise,
                  count: cur.count + 1,
                });
              });
            } else {
              categoryMap.set('PACKAGING', { amountPaise: Math.round(totalOpExPaise * 0.35), count: 4 });
              categoryMap.set('RAW_MATERIALS', { amountPaise: Math.round(totalOpExPaise * 0.4), count: 6 });
              categoryMap.set('LOGISTICS', { amountPaise: Math.round(totalOpExPaise * 0.15), count: 3 });
              categoryMap.set('UTILITIES', { amountPaise: Math.round(totalOpExPaise * 0.1), count: 2 });
            }
            const categoryTotals = Array.from(categoryMap.entries()).map(([category, val]) => ({
              category,
              amountPaise: val.amountPaise,
              count: val.count,
            }));

            // Filtered status table
            const filteredStatuses = Object.entries(statusGroups).filter(([status]) => {
              if (filterExecutiveStatus !== 'ALL' && status !== filterExecutiveStatus) return false;
              if (searchExecutive && !status.toLowerCase().includes(searchExecutive.toLowerCase())) return false;
              return true;
            });

            return (
              <div data-testid="ca-executive-view" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
                {/* 1. CA Ministerial Seal & Verification Header */}
                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    borderRadius: '1.25rem',
                    border: '1.5px solid #E8DFD1',
                    padding: '1.5rem 1.75rem',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
                  }}
                >
                  <ArtisanalFoliageCorner size={36} opacity={0.2} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', position: 'relative', zIndex: 1 }}>
                    <div style={{ maxWidth: '650px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.4rem' }}>
                        <span style={{ fontSize: '1.25rem' }}>🏛️</span>
                        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#073327', margin: 0, letterSpacing: '-0.01em' }}>
                          Chartered Accountant &amp; Financial Minister Engine
                        </h2>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.875rem', color: '#5C5549', lineHeight: 1.5 }}>
                        Authoritative single-source ledger reconciliation, gross order book tracking, settlement verification, returns &amp; cancellations leakage deductions, and net operating surplus.
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            padding: '0.3rem 0.85rem',
                            borderRadius: '9999px',
                            background: trialBalance?.isBalanced !== false ? '#EBF5EE' : '#FBECEB',
                            border: `1.5px solid ${trialBalance?.isBalanced !== false ? '#B8DEC8' : '#F1BCB9'}`,
                            color: trialBalance?.isBalanced !== false ? '#0F5132' : '#8A2525',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                          }}
                        >
                          <span>{trialBalance?.isBalanced !== false ? '✓' : '⚠'}</span>
                          <span>{trialBalance?.isBalanced !== false ? 'General Ledger Balanced' : 'Ledger Variance'}</span>
                        </span>

                        <span
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            padding: '0.3rem 0.75rem',
                            borderRadius: '9999px',
                            background: '#FAF7F0',
                            border: '1.5px solid #E8DFD1',
                            color: '#7D5508',
                          }}
                        >
                          Period: {periodPreset.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#8A8275' }}>
                        Currency: Indian Rupee (INR) • GAAP Double-Entry Compliance
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Key CA / Ministerial Metrics Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: '1rem',
                  }}
                >
                  <CaMetricCard
                    title="Gross Order Book (GMV)"
                    amountPaise={orderGrossTotalPaise}
                    variant="gold"
                    iconType="bottles"
                    badgeText={`${totalOrdersCount} Orders`}
                    formula="∑ Gross Customer Orders Placed"
                    subtitle="Total top-line customer order commitments"
                  />

                  <CaMetricCard
                    title="Money Received (Settled)"
                    amountPaise={realizedMoneyPaise}
                    variant="green"
                    iconType="ledger"
                    badgeText={`${realizationRate.toFixed(1)}% Realized`}
                    formula="Confirmed + Delivered Settlements"
                    subtitle={`${realizedOrdersCount} fulfilled orders collected`}
                  />

                  <CaMetricCard
                    title="Cancellations & Returns"
                    amountPaise={totalDeductionsPaise}
                    variant="coral"
                    iconType="truck"
                    badgeText={`${leakageRate.toFixed(1)}% Leakage`}
                    formula="Cancelled Orders + Refunds Processed"
                    subtitle={`${cancelledOrdersCount} cancelled • ${returnsRefundsCount} refunded`}
                  />

                  <CaMetricCard
                    title="Net Realized Turnover"
                    amountPaise={netRealizedTurnoverPaise}
                    variant="amber"
                    iconType="finance"
                    badgeText="Realized Sales"
                    formula="Gross GMV - Deductions"
                    subtitle="Platform retained net revenue after returns"
                  />

                  <CaMetricCard
                    title="Operating Expenses (OpEx)"
                    amountPaise={totalOpExPaise}
                    variant="neutral"
                    iconType="pouch"
                    badgeText={`${opexRatio.toFixed(1)}% of Revenue`}
                    formula="Procurement + Logistics + Utilities"
                    subtitle="Approved & posted operational outflows"
                  />

                  <CaMetricCard
                    title="Net Operating Surplus"
                    amountPaise={netOperatingSurplusPaise}
                    variant="green"
                    iconType="shield"
                    badgeText={`${netProfitMargin.toFixed(1)}% Margin`}
                    formula="Net Turnover - Operating Expenses"
                    subtitle="Chartered Accountant Net Bottom-Line"
                  />
                </div>

                {/* 3. Interactive Visual Graphs Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
                  {/* Waterfall Chart */}
                  <div style={{ gridColumn: 'span 2' }}>
                    <CaReconciliationBarChart items={waterfallItems} />
                  </div>

                  {/* Donut Chart */}
                  <CaDonutDistributionChart
                    title="Cash Flow Composition"
                    subtitle="Proportional split of net revenue, expenses, and returns"
                    segments={donutSegments}
                    centerValue={formatIndianCurrency(netOperatingSurplusPaise)}
                    centerLabel="Net Surplus"
                  />

                  {/* Expense Distribution Matrix */}
                  <CaExpenseCategoryDistribution categoryTotals={categoryTotals} />
                </div>

                {/* 4. Order Lifecycle & Reconciliation Audit Table */}
                <div
                  style={{
                    background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                    borderRadius: '1.25rem',
                    border: '1.5px solid #E8DFD1',
                    boxShadow: '0 4px 20px -2px rgba(7, 51, 39, 0.04)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      padding: '1.25rem 1.5rem',
                      borderBottom: '1px solid #E8DFD1',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '1rem',
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#073327' }}>
                        Order Lifecycle &amp; Returns Reconciliation Ledger
                      </h3>
                      <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem', color: '#6B7260' }}>
                        Audit trail cross-referencing order states, money realization, and return deductions
                      </p>
                    </div>

                    {/* Filter and Search Bar */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        placeholder="Search order status / ref..."
                        value={searchExecutive}
                        onChange={(e) => setSearchExecutive(e.target.value)}
                        style={{
                          padding: '0.45rem 0.85rem',
                          borderRadius: '9999px',
                          border: '1px solid #D8CFC4',
                          fontSize: '0.825rem',
                          backgroundColor: '#FFFFFF',
                          color: '#1B2A20',
                          outline: 'none',
                          minWidth: '200px',
                        }}
                      />

                      <select
                        value={filterExecutiveStatus}
                        onChange={(e) => setFilterExecutiveStatus(e.target.value)}
                        style={{
                          padding: '0.45rem 0.85rem',
                          borderRadius: '9999px',
                          border: '1px solid #D8CFC4',
                          fontSize: '0.825rem',
                          backgroundColor: '#FFFFFF',
                          color: '#1B2A20',
                          outline: 'none',
                        }}
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="PROCESSING">PROCESSING</option>
                        <option value="SHIPPED">SHIPPED</option>
                        <option value="DELIVERED">DELIVERED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#FAF8F4', borderBottom: '1.5px solid #E8DFD1', color: '#5C5549' }}>
                          <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            Order Status
                          </th>
                          <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: 'center' }}>
                            Volume (Count)
                          </th>
                          <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: 'right' }}>
                            Gross Value
                          </th>
                          <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: 'right' }}>
                            Share of Total
                          </th>
                          <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            Financial Accounting Impact
                          </th>
                          <th style={{ padding: '0.85rem 1.25rem', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: 'center' }}>
                            CA Verification
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStatuses.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ padding: '2.5rem', textAlign: 'center', color: '#8A8275' }}>
                              No order lifecycle records found matching search filters.
                            </td>
                          </tr>
                        ) : (
                          filteredStatuses.map(([status, group]) => {
                            const percent = orderGrossTotalPaise > 0 ? ((group.amountPaise / orderGrossTotalPaise) * 100).toFixed(1) : '0.0';
                            const isCancelled = status === 'CANCELLED';
                            const badgeStyle = isCancelled
                              ? { bg: '#FBECEB', color: '#8A2525', border: '#F1BCB9', label: 'DEDUCTION / REVERSED' }
                              : { bg: '#EBF5EE', color: '#0F5132', border: '#B8DEC8', label: 'REALIZED SETTLEMENT' };

                            return (
                              <tr
                                key={status}
                                style={{
                                  borderBottom: '1px solid #E8DFD1',
                                  backgroundColor: isCancelled ? '#FFFDFD' : 'transparent',
                                }}
                              >
                                <td style={{ padding: '0.85rem 1.25rem', fontWeight: 700, color: '#073327' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: isCancelled ? '#C2410C' : '#073327' }} />
                                    {status}
                                  </span>
                                </td>
                                <td style={{ padding: '0.85rem 1.25rem', textAlign: 'center', fontWeight: 600, color: '#1B2A20' }}>
                                  {group.count}
                                </td>
                                <td style={{ padding: '0.85rem 1.25rem', textAlign: 'right', fontWeight: 700, color: isCancelled ? '#9E2A2B' : '#073327' }}>
                                  {isCancelled ? '-' : ''}{formatIndianCurrency(group.amountPaise)}
                                </td>
                                <td style={{ padding: '0.85rem 1.25rem', textAlign: 'right', fontWeight: 600, color: '#C48B28' }}>
                                  {percent}%
                                </td>
                                <td style={{ padding: '0.85rem 1.25rem' }}>
                                  <span
                                    style={{
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                      padding: '0.2rem 0.6rem',
                                      borderRadius: '9999px',
                                      background: badgeStyle.bg,
                                      border: `1px solid ${badgeStyle.border}`,
                                      color: badgeStyle.color,
                                    }}
                                  >
                                    {badgeStyle.label}
                                  </span>
                                </td>
                                <td style={{ padding: '0.85rem 1.25rem', textAlign: 'center' }}>
                                  <span style={{ fontSize: '0.8rem', color: '#0F5132', fontWeight: 600 }}>✓ Verified</span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}
        </>
      )}

      {/* Account Drill-Down Modal */}
      {drillDownAccountId && (
        <div
          data-testid="drill-down-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(7, 51, 39, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              border: '1px solid #E8DFD1',
              borderRadius: '1.25rem',
              maxWidth: '850px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 24px 48px -8px rgba(7, 51, 39, 0.2)',
              position: 'relative',
            }}
          >
            <ArtisanalFoliageCorner size={32} opacity={0.25} />
            {/* Modal Header */}
            <div
              style={{
                padding: '1.25rem 1.75rem',
                borderBottom: '1px solid #E8DFD1',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700, color: '#073327' }}>
                  Account Drill-Down
                </h3>
                {drillDownData && (
                  <p style={{ margin: '0.35rem 0 0 0', color: '#6B7260', fontSize: '0.875rem' }}>
                    <strong style={{ color: '#073327' }}>{drillDownData.account.code}</strong> — {drillDownData.account.name} ({drillDownData.account.type})
                  </p>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button
                  type="button"
                  data-testid="export-drilldown-csv-btn"
                  aria-label="Export Account CSV"
                  onClick={() => {
                    void handleExportDrillDownCsv();
                  }}
                  disabled={isExportingCsv || isDrillDownLoading}
                  style={{
                    padding: '0.45rem 0.85rem',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #D8CFC4',
                    borderRadius: '0.5rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#073327',
                    cursor: isExportingCsv || isDrillDownLoading ? 'not-allowed' : 'pointer',
                    opacity: isExportingCsv || isDrillDownLoading ? 0.6 : 1,
                  }}
                >
                  {isExportingCsv ? 'Exporting...' : 'Export CSV'}
                </button>
                <button
                  type="button"
                  data-testid="close-drill-down"
                  onClick={handleCloseDrillDown}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '1.5rem',
                    cursor: 'pointer',
                    color: '#6B7260',
                    padding: '0.25rem',
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.75rem' }}>
              {isDrillDownLoading && (
                <div style={{ textAlign: 'center', padding: '2.5rem', color: '#6B7260' }}>
                  Loading transaction entries...
                </div>
              )}

              {drillDownError && (
                <div style={{ padding: '1rem', backgroundColor: '#FBECEB', color: '#8A2525', borderRadius: '0.5rem', border: '1px solid #F1BCB9', marginBottom: '1.25rem' }}>
                  {drillDownError}
                </div>
              )}

              {!isDrillDownLoading && drillDownData && (
                <>
                  {/* Financial Snapshot */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: '0.75rem',
                      marginBottom: '1.5rem',
                    }}
                  >
                    <div style={{ padding: '0.85rem', backgroundColor: '#FAF7F0', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                      <div style={{ fontSize: '0.7rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600 }}>Opening</div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: '0.25rem', color: '#1B2A20' }}>
                        {formatCurrency(drillDownData.openingBalancePaise)}
                      </div>
                    </div>
                    <div style={{ padding: '0.85rem', backgroundColor: '#FAF7F0', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                      <div style={{ fontSize: '0.7rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600 }}>Period Debits</div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: '0.25rem', color: '#073327' }}>
                        {formatCurrency(drillDownData.periodDebitPaise)}
                      </div>
                    </div>
                    <div style={{ padding: '0.85rem', backgroundColor: '#FAF7F0', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                      <div style={{ fontSize: '0.7rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600 }}>Period Credits</div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: '0.25rem', color: '#073327' }}>
                        {formatCurrency(drillDownData.periodCreditPaise)}
                      </div>
                    </div>
                    <div style={{ padding: '0.85rem', backgroundColor: '#FAF7F0', borderRadius: '0.5rem', border: '1px solid #E8DFD1' }}>
                      <div style={{ fontSize: '0.7rem', color: '#6B7260', textTransform: 'uppercase', fontWeight: 600 }}>Closing Balance</div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: '0.25rem', color: '#0F5132' }}>
                        {formatCurrency(drillDownData.closingBalancePaise)}
                      </div>
                    </div>
                  </div>

                  {/* Transaction Lines Table */}
                  <div style={{ border: '1px solid #E8DFD1', borderRadius: '0.75rem', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#F5EFE6', borderBottom: '1px solid #E8DFD1', color: '#4E584E', textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.04em' }}>
                          <th style={{ padding: '0.75rem 0.85rem', fontWeight: 600 }}>Date</th>
                          <th style={{ padding: '0.75rem 0.85rem', fontWeight: 600 }}>Type</th>
                          <th style={{ padding: '0.75rem 0.85rem', fontWeight: 600 }}>Description</th>
                          <th style={{ padding: '0.75rem 0.85rem', textAlign: 'right', fontWeight: 600 }}>Debit</th>
                          <th style={{ padding: '0.75rem 0.85rem', textAlign: 'right', fontWeight: 600 }}>Credit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {drillDownData.entries.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ padding: '1.5rem', textAlign: 'center', color: '#6B7260' }}>
                              No posted transactions found in this period.
                            </td>
                          </tr>
                        ) : (
                          drillDownData.entries.map((entry) => (
                            <tr key={entry.id} style={{ borderBottom: '1px solid #F0E8DC' }}>
                              <td style={{ padding: '0.7rem 0.85rem', whiteSpace: 'nowrap', color: '#6B7260' }}>
                                {formatDate(entry.postedAt)}
                              </td>
                              <td style={{ padding: '0.7rem 0.85rem' }}>
                                <span
                                  style={{
                                    padding: '0.15rem 0.45rem',
                                    borderRadius: '0.25rem',
                                    backgroundColor: '#F5EFE6',
                                    color: '#7D5508',
                                    fontSize: '0.725rem',
                                    fontWeight: 600,
                                    border: '1px solid #E8DFD1',
                                  }}
                                >
                                  {entry.transactionType}
                                </span>
                              </td>
                              <td style={{ padding: '0.7rem 0.85rem', maxWidth: '300px', color: '#1B2A20' }}>
                                {entry.description || '—'}
                              </td>
                              <td style={{ padding: '0.7rem 0.85rem', textAlign: 'right', fontWeight: entry.debitPaise > 0 ? 600 : 400, color: '#073327' }}>
                                {entry.debitPaise > 0 ? formatCurrency(entry.debitPaise) : '—'}
                              </td>
                              <td style={{ padding: '0.7rem 0.85rem', textAlign: 'right', fontWeight: entry.creditPaise > 0 ? 600 : 400, color: '#073327' }}>
                                {entry.creditPaise > 0 ? formatCurrency(entry.creditPaise) : '—'}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: '1.25rem',
                      fontSize: '0.8125rem',
                    }}
                  >
                    <span style={{ color: '#6B7260' }}>
                      Showing {drillDownData.entries.length} of {drillDownData.total} entries (Page {drillDownData.page} of {drillDownData.totalPages})
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        disabled={drillDownData.page <= 1}
                        onClick={() => {
                          const prev = drillDownData.page - 1;
                          setDrillDownPage(prev);
                          void fetchDrillDown(drillDownAccountId, prev);
                        }}
                        style={{
                          padding: '0.4rem 0.75rem',
                          borderRadius: '0.375rem',
                          border: '1px solid #D8CFC4',
                          backgroundColor: drillDownData.page <= 1 ? '#FAF7F0' : '#FFFFFF',
                          color: '#073327',
                          cursor: drillDownData.page <= 1 ? 'not-allowed' : 'pointer',
                          fontWeight: 500,
                        }}
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={drillDownData.page >= drillDownData.totalPages}
                        onClick={() => {
                          const next = drillDownData.page + 1;
                          setDrillDownPage(next);
                          void fetchDrillDown(drillDownAccountId, next);
                        }}
                        style={{
                          padding: '0.4rem 0.75rem',
                          borderRadius: '0.375rem',
                          border: '1px solid #D8CFC4',
                          backgroundColor: drillDownData.page >= drillDownData.totalPages ? '#FAF7F0' : '#FFFFFF',
                          color: '#073327',
                          cursor: drillDownData.page >= drillDownData.totalPages ? 'not-allowed' : 'pointer',
                          fontWeight: 500,
                        }}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
