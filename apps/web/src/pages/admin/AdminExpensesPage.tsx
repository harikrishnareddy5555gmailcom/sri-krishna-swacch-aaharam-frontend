import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { expensesApi, type FinancialAccountDto } from '../../api/expenses.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import {
  Permissions,
  FeatureKey,
  ExpenseStatus,
  ExpensePaymentMethod,
  type ExpenseDto,
} from '@vishkaraa/types';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';
import { useTheme } from '../../context/ThemeContext.js';
import {
  CaMetricCard,
  CaExpenseCategoryDistribution,
} from '../../components/finance/CaFinanceVisuals.js';

function formatCurrency(paise: number, currency: string = 'INR'): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      minimumFractionDigits: 2,
    }).format(paise / 100);
  } catch {
    return `${currency} ${(paise / 100).toFixed(2)}`;
  }
}

function formatDate(isoString: string | null | undefined | Date): string {
  if (!isoString) return '—';
  try {
    return new Date(isoString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(isoString);
  }
}

function formatDateTime(isoString: string | null | undefined | Date): string {
  if (!isoString) return '—';
  try {
    return new Date(isoString).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(isoString);
  }
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '';
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function getStatusBadgeStyle(status: ExpenseStatus): { bg: string; color: string; border: string } {
  switch (status) {
    case ExpenseStatus.POSTED:
      return { bg: '#EBF5EE', color: '#0F5132', border: '#B8DEC8' };
    case ExpenseStatus.APPROVED:
      return { bg: '#EDF4F8', color: '#1A4B6E', border: '#BFD9EA' };
    case ExpenseStatus.SUBMITTED:
      return { bg: '#FBF5E8', color: '#7D5508', border: '#F0DAA4' };
    case ExpenseStatus.DRAFT:
      return { bg: '#F4EFEA', color: '#5C554D', border: '#DCD2C5' };
    case ExpenseStatus.REJECTED:
    case ExpenseStatus.CANCELLED:
      return { bg: '#FBECEB', color: '#8A2525', border: '#F1BCB9' };
    default:
      return { bg: '#F4EFEA', color: '#5C554D', border: '#DCD2C5' };
  }
}

const CATEGORY_OPTIONS = [
  'OFFICE_SUPPLIES',
  'PACKAGING',
  'RAW_MATERIALS',
  'UTILITIES',
  'SOFTWARE',
  'LOGISTICS',
  'MARKETING',
  'PROFESSIONAL_SERVICES',
  'MAINTENANCE',
  'TRAVEL',
  'OTHER',
];

export function getFriendlyCategoryName(cat: string): string {
  switch (cat) {
    case 'RAW_MATERIALS':
      return '🌰 Seeds & Nuts (Groundnut, Sesame, Coconut)';
    case 'PACKAGING':
      return '📦 Bottles, Tins & Packaging';
    case 'UTILITIES':
      return '⚡ Power, Water & Fuel Bills';
    case 'LOGISTICS':
      return '🚚 Delivery, Courier & Transport';
    case 'MAINTENANCE':
      return '🛠️ Wooden Chekku & Mill Repairs';
    case 'OFFICE_SUPPLIES':
      return '📝 Bills, Registers & Supplies';
    case 'MARKETING':
      return '📢 Pamphlets, Boards & Ads';
    case 'SOFTWARE':
      return '💻 Computers & Tech';
    case 'PROFESSIONAL_SERVICES':
      return '⚖️ CA, Audit & Legal Fees';
    case 'TRAVEL':
      return '🛵 Travel & Local Transport';
    case 'OTHER':
      return '🏷️ Other / Miscellaneous Kharchu';
    default:
      return cat ? cat.replace(/_/g, ' ') : 'General Expense';
  }
}

export default function AdminExpensesPage(): React.ReactElement {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { can, isFeatureEnabled } = usePermissions();
  const hasViewPermission = can(Permissions.EXPENSES_VIEW);
  const hasCreatePermission = can(Permissions.EXPENSES_CREATE);
  const hasUpdatePermission = can(Permissions.EXPENSES_UPDATE);
  const hasSubmitPermission = can(Permissions.EXPENSES_SUBMIT);
  const hasApprovePermission = can(Permissions.EXPENSES_APPROVE);
  const hasRejectPermission = can(Permissions.EXPENSES_REJECT);
  const hasCancelPermission = can(Permissions.EXPENSES_CANCEL);
  const hasPostPermission = can(Permissions.EXPENSES_POST);
  const isExpenseFeatureActive = isFeatureEnabled(FeatureKey.EXPENSES);

  // List & pagination state
  const [expenses, setExpenses] = useState<ExpenseDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const limit = 20;

  // Filter states
  const [statusFilter, setStatusFilter] = useState<ExpenseStatus | ''>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');
  const [minRupeesFilter, setMinRupeesFilter] = useState('');
  const [maxRupeesFilter, setMaxRupeesFilter] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Available expense accounts
  const [expenseAccounts, setExpenseAccounts] = useState<FinancialAccountDto[]>([]);

  // Action & Modal states
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseDto | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [rejectingExpenseId, setRejectingExpenseId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [cancellingExpenseId, setCancellingExpenseId] = useState<string | null>(null);
  const [cancellationReason, setCancellationReason] = useState('');
  const [postingExpense, setPostingExpense] = useState<ExpenseDto | null>(null);

  // Attachment add state (inside detail view)
  const [newAttFileName, setNewAttFileName] = useState('');
  const [newAttFileUrl, setNewAttFileUrl] = useState('');
  const [newAttFileSizeKb, setNewAttFileSizeKb] = useState('');
  const [newAttMimeType, setNewAttMimeType] = useState('application/pdf');

  // Create form state
  const [newVendor, setNewVendor] = useState('');
  const [newCategory, setNewCategory] = useState('OFFICE_SUPPLIES');
  const [newDescription, setNewDescription] = useState('');
  const [newAmountRupees, setNewAmountRupees] = useState('');
  const [newExpenseDate, setNewExpenseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newExpenseAccountId, setNewExpenseAccountId] = useState('');
  const [newIsPaid, setNewIsPaid] = useState(true);
  const [newPaymentMethod, setNewPaymentMethod] = useState<ExpensePaymentMethod>(ExpensePaymentMethod.BANK_TRANSFER);
  const [newPaymentReference, setNewPaymentReference] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Fetch accounts on mount
  useEffect(() => {
    if (hasViewPermission && isExpenseFeatureActive) {
      expensesApi
        .getExpenseAccounts()
        .then((accs) => setExpenseAccounts(accs))
        .catch((err: unknown) => console.error('Failed to load expense accounts', err));
    }
  }, [hasViewPermission, isExpenseFeatureActive]);

  const loadExpenses = useCallback(async () => {
    if (!hasViewPermission || !isExpenseFeatureActive) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const minAmountPaise = minRupeesFilter ? Math.round(parseFloat(minRupeesFilter) * 100) : undefined;
    const maxAmountPaise = maxRupeesFilter ? Math.round(parseFloat(maxRupeesFilter) * 100) : undefined;

    try {
      const res = await expensesApi.listExpenses({
        page,
        limit,
        status: statusFilter || undefined,
        category: categoryFilter || undefined,
        vendor: vendorFilter.trim() || undefined,
        search: searchQuery.trim() || undefined,
        startDate: startDateFilter || undefined,
        endDate: endDateFilter || undefined,
        minAmountPaise: !isNaN(Number(minAmountPaise)) ? minAmountPaise : undefined,
        maxAmountPaise: !isNaN(Number(maxAmountPaise)) ? maxAmountPaise : undefined,
      });
      setExpenses(res.items);
      setTotal(res.total);

      // If an expense was selected, refresh its details
      if (selectedExpense) {
        const refreshed = res.items.find((x) => x.id === selectedExpense.id);
        if (refreshed) {
          expensesApi.getExpense(selectedExpense.id).then((full) => setSelectedExpense(full)).catch(() => {});
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [
    hasViewPermission,
    isExpenseFeatureActive,
    page,
    statusFilter,
    categoryFilter,
    vendorFilter,
    searchQuery,
    startDateFilter,
    endDateFilter,
    minRupeesFilter,
    maxRupeesFilter,
    selectedExpense?.id,
  ]);

  useEffect(() => {
    void loadExpenses();
  }, [loadExpenses]);

  const showFeedback = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const rupees = parseFloat(newAmountRupees);
    if (isNaN(rupees) || rupees <= 0) {
      alert('Please enter a valid positive amount.');
      return;
    }
    const amountPaise = Math.round(rupees * 100);

    setActionLoading(true);
    try {
      await expensesApi.createExpense({
        category: newCategory,
        vendor: newVendor.trim(),
        description: newDescription.trim(),
        amountPaise,
        currency: 'INR',
        expenseDate: new Date(newExpenseDate ?? Date.now()).toISOString(),
        expenseAccountId: newExpenseAccountId || null,
        isPaid: newIsPaid,
        paymentMethod: newPaymentMethod,
        paymentReference: newPaymentReference.trim() || null,
        notes: newNotes.trim() || null,
      });

      setShowCreateModal(false);
      setNewVendor('');
      setNewDescription('');
      setNewAmountRupees('');
      setNewPaymentReference('');
      setNewNotes('');
      setNewExpenseAccountId('');
      showFeedback('Expense created in DRAFT status successfully.');
      await loadExpenses();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to create expense');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitExpense = async (id: string) => {
    setActionLoading(true);
    try {
      await expensesApi.submitExpense(id);
      showFeedback('Expense submitted for review.');
      await loadExpenses();
      if (selectedExpense?.id === id) {
        const full = await expensesApi.getExpense(id);
        setSelectedExpense(full);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    setActionLoading(true);
    try {
      await expensesApi.approveExpense(id);
      showFeedback('Expense approved successfully.');
      await loadExpenses();
      if (selectedExpense?.id === id) {
        const full = await expensesApi.getExpense(id);
        setSelectedExpense(full);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Approval failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingExpenseId || !rejectionReason.trim()) {
      alert('Please provide a mandatory reason for rejection.');
      return;
    }
    setActionLoading(true);
    try {
      await expensesApi.rejectExpense(rejectingExpenseId, rejectionReason.trim());
      showFeedback('Expense rejected.');
      setRejectingExpenseId(null);
      setRejectionReason('');
      await loadExpenses();
      if (selectedExpense?.id === rejectingExpenseId) {
        const full = await expensesApi.getExpense(rejectingExpenseId);
        setSelectedExpense(full);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Rejection failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellingExpenseId || !cancellationReason.trim()) {
      alert('Please provide a mandatory reason for cancellation.');
      return;
    }
    setActionLoading(true);
    try {
      await expensesApi.cancelExpense(cancellingExpenseId, cancellationReason.trim());
      showFeedback('Expense cancelled.');
      setCancellingExpenseId(null);
      setCancellationReason('');
      await loadExpenses();
      if (selectedExpense?.id === cancellingExpenseId) {
        const full = await expensesApi.getExpense(cancellingExpenseId);
        setSelectedExpense(full);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Cancellation failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmPost = async () => {
    if (!postingExpense) return;
    setActionLoading(true);
    try {
      await expensesApi.postExpense(postingExpense.id);
      showFeedback(`Expense ${postingExpense.expenseNumber} successfully posted to financial ledger.`);
      setPostingExpense(null);
      await loadExpenses();
      if (selectedExpense?.id === postingExpense.id) {
        const full = await expensesApi.getExpense(postingExpense.id);
        setSelectedExpense(full);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Ledger posting failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddAttachment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExpense) return;
    if (!newAttFileName.trim() || !newAttFileUrl.trim()) {
      alert('Please provide both file name and public file URL.');
      return;
    }

    const fileSize = newAttFileSizeKb ? Math.round(parseFloat(newAttFileSizeKb) * 1024) : undefined;

    setActionLoading(true);
    try {
      await expensesApi.addAttachment(selectedExpense.id, {
        fileName: newAttFileName.trim(),
        fileUrl: newAttFileUrl.trim(),
        ...(fileSize !== undefined ? { fileSize } : {}),
        mimeType: newAttMimeType,
      });
      setNewAttFileName('');
      setNewAttFileUrl('');
      setNewAttFileSizeKb('');
      showFeedback('Attachment attached successfully.');
      const updated = await expensesApi.getExpense(selectedExpense.id);
      setSelectedExpense(updated);
      await loadExpenses();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to add attachment');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!selectedExpense) return;
    if (!confirm('Are you sure you want to remove this attachment?')) return;

    setActionLoading(true);
    try {
      await expensesApi.deleteAttachment(selectedExpense.id, attachmentId);
      showFeedback('Attachment removed.');
      const updated = await expensesApi.getExpense(selectedExpense.id);
      setSelectedExpense(updated);
      await loadExpenses();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to remove attachment');
    } finally {
      setActionLoading(false);
    }
  };

  const openDetail = async (exp: ExpenseDto) => {
    setSelectedExpense(exp);
    try {
      const full = await expensesApi.getExpense(exp.id);
      setSelectedExpense(full);
    } catch {
      // keep basic
    }
  };

  const resetFilters = () => {
    setStatusFilter('');
    setSearchQuery('');
    setCategoryFilter('');
    setVendorFilter('');
    setStartDateFilter('');
    setEndDateFilter('');
    setMinRupeesFilter('');
    setMaxRupeesFilter('');
    setPage(1);
  };

  if (!isExpenseFeatureActive) {
    return (
      <div style={{ padding: '3rem 2rem', textAlign: 'center', background: '#FAF8F4', minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E8DFD1', borderRadius: '1rem', padding: '2rem', maxWidth: '480px', boxShadow: '0 4px 20px -2px rgba(7, 51, 39, 0.05)' }}>
          <h2 style={{ color: '#073327', margin: '0 0 0.5rem 0', fontSize: '1.35rem', fontWeight: 600 }}>Expenses Feature Inactive</h2>
          <p style={{ color: '#6B7260', margin: 0, fontSize: '0.9rem' }}>The Expenses domain feature flag is currently inactive.</p>
        </div>
      </div>
    );
  }

  if (!hasViewPermission) {
    return (
      <div style={{ padding: '3rem 2rem', textAlign: 'center', background: '#FAF8F4', minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: '#FFFFFF', border: '1px solid #E8DFD1', borderRadius: '1rem', padding: '2rem', maxWidth: '480px', boxShadow: '0 4px 20px -2px rgba(7, 51, 39, 0.05)' }}>
          <h2 style={{ color: '#8A2525', margin: '0 0 0.5rem 0', fontSize: '1.35rem', fontWeight: 600 }}>Access Denied</h2>
          <p style={{ color: '#6B7260', margin: 0, fontSize: '0.9rem' }}>You do not have permission to view administrative expenses.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem 1.5rem', maxWidth: '1280px', margin: '0 auto', fontFamily: 'inherit', color: isDark ? '#FAF6ED' : '#1B2A20' }}>
      {/* Top Navigation Back link */}
      <div style={{ marginBottom: '1rem' }}>
        <Link
          to="/admin"
          id="expenses-back-to-dashboard"
          aria-label="Return to Admin Dashboard"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            color: isDark ? '#44DB93' : '#073327',
            textDecoration: 'none',
            fontWeight: 600,
            fontSize: '0.875rem',
            transition: 'color 0.15s ease',
          }}
        >
          <span style={{ color: '#C48B28' }}>←</span> Back to Admin Dashboard
        </Link>
      </div>

      {/* Page Title & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: isDark ? '#FAF6ED' : '#073327', margin: 0, letterSpacing: '-0.01em' }}>Expense Operations</h1>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, padding: '0.2rem 0.6rem', borderRadius: '9999px', background: isDark ? '#132D21' : '#F5EFE6', color: isDark ? '#F3C55C' : '#7D5508', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1' }}>
              Financial Ledger
            </span>
          </div>
          <p style={{ color: isDark ? '#CAD6CF' : '#6B7260', margin: '0.35rem 0 0 0', fontSize: '0.9rem' }}>
            Lifecycle management, multi-stage approvals, receipt attachments, and double-entry ledger posting.
          </p>
        </div>
        {hasCreatePermission && (
          <button
            onClick={() => setShowCreateModal(true)}
            data-testid="btn-create-expense"
            style={{
              background: 'linear-gradient(135deg, #073327 0%, #0F4C3A 100%)',
              color: '#FFFFFF',
              border: '1px solid rgba(196, 139, 40, 0.4)',
              padding: '0.65rem 1.35rem',
              borderRadius: '0.5rem',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 4px 12px rgba(7, 51, 39, 0.15)',
              transition: 'transform 0.15s, box-shadow 0.15s',
            }}
          >
            <span style={{ fontSize: '1.1rem', lineHeight: 1, color: '#C48B28' }}>+</span> Record Expense
          </button>
        )}
      </div>

      {/* Success Notification */}
      {successMsg && (
        <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#EBF5EE', border: '1px solid #B8DEC8', color: '#0F5132', borderRadius: '0.5rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.875rem' }}>
          <span>✓ {successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#0F5132', fontSize: '1.1rem', fontWeight: 'bold' }}>×</button>
        </div>
      )}

      {/* Error Notification */}
      {error && (
        <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#FBECEB', border: '1px solid #F1BCB9', color: '#8A2525', borderRadius: '0.5rem', marginBottom: '1.25rem', fontSize: '0.875rem' }}>
          ⚠ {error}
        </div>
      )}

      {/* Executive Financial Summary Bar (CA & Management Overview) */}
      {(() => {
        const totalAmountPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);
        const submittedExpenses = expenses.filter((e) => e.status === ExpenseStatus.SUBMITTED);
        const approvedExpenses = expenses.filter((e) => e.status === ExpenseStatus.APPROVED);
        const postedExpenses = expenses.filter((e) => e.status === ExpenseStatus.POSTED);
        const rejectedExpenses = expenses.filter(
          (e) => e.status === ExpenseStatus.REJECTED || e.status === ExpenseStatus.CANCELLED,
        );

        const submittedPaise = submittedExpenses.reduce((sum, e) => sum + e.amountPaise, 0);
        const approvedPaise = approvedExpenses.reduce((sum, e) => sum + e.amountPaise, 0);
        const postedPaise = postedExpenses.reduce((sum, e) => sum + e.amountPaise, 0);
        const rejectedPaise = rejectedExpenses.reduce((sum, e) => sum + e.amountPaise, 0);

        // Category breakdown
        const categoryMap = new Map<string, { amountPaise: number; count: number }>();
        expenses.forEach((e) => {
          const cur = categoryMap.get(e.category) ?? { amountPaise: 0, count: 0 };
          categoryMap.set(e.category, {
            amountPaise: cur.amountPaise + e.amountPaise,
            count: cur.count + 1,
          });
        });
        const categoryTotals = Array.from(categoryMap.entries()).map(([cat, val]) => ({
          category: cat,
          amountPaise: val.amountPaise,
          count: val.count,
        }));

        return (
          <div style={{ marginBottom: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '1rem',
              }}
            >
              <CaMetricCard
                title="Total Shop Expenses"
                amountPaise={totalAmountPaise}
                variant="neutral"
                iconType="ledger"
                badgeText={`${expenses.length} Records`}
                formula="All bills recorded"
                subtitle="Combined total of all shop bills & outgoings"
              />

              <CaMetricCard
                title="Waiting for Approval"
                amountPaise={submittedPaise}
                variant="amber"
                iconType="pouch"
                badgeText={`${submittedExpenses.length} Pending`}
                formula="Bills awaiting sign-off"
                subtitle="Click to view bills waiting for owner/manager OK"
                onClick={() => {
                  setStatusFilter(ExpenseStatus.SUBMITTED);
                  setPage(1);
                }}
              />

              <CaMetricCard
                title="Approved by Manager"
                amountPaise={approvedPaise}
                variant="gold"
                iconType="finance"
                badgeText={`${approvedExpenses.length} Ready`}
                formula="Approved bills"
                subtitle="Click to confirm & post to shop ledger"
                onClick={() => {
                  setStatusFilter(ExpenseStatus.APPROVED);
                  setPage(1);
                }}
              />

              <CaMetricCard
                title="Confirmed in Accounts"
                amountPaise={postedPaise}
                variant="green"
                iconType="shield"
                badgeText={`${postedExpenses.length} Saved`}
                formula="Completed & saved"
                subtitle="Safely recorded into permanent store accounts"
                onClick={() => {
                  setStatusFilter(ExpenseStatus.POSTED);
                  setPage(1);
                }}
              />

              {rejectedPaise > 0 && (
                <CaMetricCard
                  title="Cancelled / Rejected"
                  amountPaise={rejectedPaise}
                  variant="coral"
                  iconType="truck"
                  badgeText={`${rejectedExpenses.length} Cancelled`}
                  formula="Declined or voided"
                  subtitle="Excluded from shop expenses"
                />
              )}
            </div>

            {categoryTotals.length > 0 && (
              <CaExpenseCategoryDistribution categoryTotals={categoryTotals} />
            )}
          </div>
        );
      })()}

      {/* Filter Toolbar */}
      <div style={{
        background: isDark ? '#0D2218' : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1',
        borderRadius: '1rem',
        padding: '1.25rem',
        marginBottom: '1.75rem',
        boxShadow: isDark ? '0 4px 20px -2px rgba(0, 0, 0, 0.45)' : '0 4px 20px -2px rgba(7, 51, 39, 0.04)',
      }}>
        {/* Quick Filter Workflow Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem', paddingBottom: '0.85rem', borderBottom: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: isDark ? '#CAD6CF' : '#5C5549', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Quick Filters:
          </span>

          <button
            type="button"
            onClick={() => { setStatusFilter(''); setPage(1); }}
            style={{
              padding: '0.3rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: isDark ? (statusFilter === '' ? '1.5px solid #E5AC35' : '1px solid #1B3C2D') : '1px solid #E8DFD1',
              backgroundColor: statusFilter === '' ? (isDark ? '#12492D' : '#073327') : (isDark ? '#0A1C14' : '#FFFFFF'),
              color: statusFilter === '' ? '#FFFFFF' : (isDark ? '#CAD6CF' : '#1B2A20'),
            }}
          >
            All Statuses
          </button>

          <button
            type="button"
            onClick={() => { setStatusFilter(ExpenseStatus.SUBMITTED); setPage(1); }}
            style={{
              padding: '0.3rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: isDark ? '1px solid #634311' : '1px solid #F0DAA4',
              backgroundColor: statusFilter === ExpenseStatus.SUBMITTED ? (isDark ? '#9B6B10' : '#7D5508') : (isDark ? '#2E2008' : '#FDF7E7'),
              color: statusFilter === ExpenseStatus.SUBMITTED ? '#FFFFFF' : (isDark ? '#FDE68A' : '#7D5508'),
            }}
          >
            ⏳ Needs Approval
          </button>

          <button
            type="button"
            onClick={() => { setStatusFilter(ExpenseStatus.APPROVED); setPage(1); }}
            style={{
              padding: '0.3rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: isDark ? '1px solid #1E40AF' : '1px solid #BFD9EA',
              backgroundColor: statusFilter === ExpenseStatus.APPROVED ? (isDark ? '#1E3A8A' : '#1A4B6E') : (isDark ? '#0F172A' : '#EDF4F8'),
              color: statusFilter === ExpenseStatus.APPROVED ? '#FFFFFF' : (isDark ? '#93C5FD' : '#1A4B6E'),
            }}
          >
            ✓ Approved (Ready to Post)
          </button>

          <button
            type="button"
            onClick={() => { setStatusFilter(ExpenseStatus.POSTED); setPage(1); }}
            style={{
              padding: '0.3rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: isDark ? '1px solid #047857' : '1px solid #B8DEC8',
              backgroundColor: statusFilter === ExpenseStatus.POSTED ? (isDark ? '#065F46' : '#0F5132') : (isDark ? '#064E3B' : '#EBF5EE'),
              color: statusFilter === ExpenseStatus.POSTED ? '#FFFFFF' : (isDark ? '#6EE7B7' : '#0F5132'),
            }}
          >
            🏛️ Posted to Ledger
          </button>

          <button
            type="button"
            onClick={() => { setMinRupeesFilter('5000'); setPage(1); }}
            style={{
              padding: '0.3rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              border: isDark ? '1px solid #78350F' : '1px solid #E5C378',
              backgroundColor: minRupeesFilter === '5000' ? (isDark ? '#B45309' : '#9B6B10') : (isDark ? '#2A1F0D' : '#FBF5E8'),
              color: minRupeesFilter === '5000' ? '#FFFFFF' : (isDark ? '#FCD34D' : '#9B6B10'),
            }}
          >
            💰 High Value (≥ ₹5,000)
          </button>

          {(statusFilter || searchQuery || categoryFilter || vendorFilter || minRupeesFilter || maxRupeesFilter || startDateFilter || endDateFilter) && (
            <button
              type="button"
              onClick={resetFilters}
              style={{
                padding: '0.3rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: isDark ? '1px solid #6E2222' : '1px solid #E8DFD1',
                backgroundColor: isDark ? '#241414' : '#FAF7F0',
                color: isDark ? '#F87171' : '#8A2525',
                marginLeft: 'auto',
              }}
            >
              ✕ Clear All Filters
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            data-testid="search-input"
            placeholder="Search expense #, vendor, or description..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            style={{
              padding: '0.55rem 0.85rem',
              border: isDark ? '1px solid #204735' : '1px solid #D8CFC4',
              borderRadius: '0.5rem',
              backgroundColor: isDark ? '#0A1C14' : '#FFFFFF',
              color: isDark ? '#FAF6ED' : '#1B2A20',
              flex: '1 1 240px',
              minWidth: '220px',
              fontSize: '0.875rem',
              outline: 'none',
            }}
          />
          <select
            data-testid="status-filter"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value as ExpenseStatus | ''); setPage(1); }}
            style={{
              padding: '0.55rem 0.85rem',
              border: isDark ? '1px solid #204735' : '1px solid #D8CFC4',
              borderRadius: '0.5rem',
              backgroundColor: isDark ? '#0A1C14' : '#FFFFFF',
              color: isDark ? '#FAF6ED' : '#1B2A20',
              fontSize: '0.875rem',
              outline: 'none',
            }}
          >
            <option value="">All Statuses</option>
            <option value={ExpenseStatus.DRAFT}>Draft</option>
            <option value={ExpenseStatus.SUBMITTED}>Submitted</option>
            <option value={ExpenseStatus.APPROVED}>Approved</option>
            <option value={ExpenseStatus.POSTED}>Posted to Ledger</option>
            <option value={ExpenseStatus.REJECTED}>Rejected</option>
            <option value={ExpenseStatus.CANCELLED}>Cancelled</option>
          </select>

          <select
            data-testid="category-filter"
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            style={{
              padding: '0.55rem 0.85rem',
              border: isDark ? '1px solid #204735' : '1px solid #D8CFC4',
              borderRadius: '0.5rem',
              backgroundColor: isDark ? '#0A1C14' : '#FFFFFF',
              color: isDark ? '#FAF6ED' : '#1B2A20',
              fontSize: '0.875rem',
              outline: 'none',
            }}
          >
            <option value="">All Categories</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>{getFriendlyCategoryName(c)}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            style={{
              padding: '0.55rem 0.85rem',
              border: isDark ? '1px solid #204735' : '1px solid #D8CFC4',
              borderRadius: '0.5rem',
              backgroundColor: showAdvancedFilters ? (isDark ? '#132D21' : '#F5EFE6') : (isDark ? '#0A1C14' : '#FFFFFF'),
              color: isDark ? '#FAF6ED' : '#073327',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: 500,
            }}
          >
            {showAdvancedFilters ? '▲ Fewer Filters' : '▼ More Filters'}
          </button>

          {(searchQuery || statusFilter || categoryFilter || vendorFilter || startDateFilter || endDateFilter || minRupeesFilter || maxRupeesFilter) && (
            <button
              type="button"
              onClick={resetFilters}
              style={{
                padding: '0.55rem 0.85rem',
                border: 'none',
                background: 'none',
                color: '#A6701E',
                textDecoration: 'underline',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 600,
              }}
            >
              Reset
            </button>
          )}
        </div>

        {/* Extended Date & Range Filters */}
        {showAdvancedFilters && (
          <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', fontWeight: 600 }}>Vendor Contains</label>
              <input
                type="text"
                placeholder="e.g. BlueDart"
                value={vendorFilter}
                onChange={(e) => { setVendorFilter(e.target.value); setPage(1); }}
                style={{ padding: '0.45rem 0.7rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', fontSize: '0.875rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', fontWeight: 600 }}>Incurred From</label>
              <input
                type="date"
                data-testid="filter-start-date"
                value={startDateFilter}
                onChange={(e) => { setStartDateFilter(e.target.value); setPage(1); }}
                style={{ padding: '0.45rem 0.7rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', fontSize: '0.875rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', fontWeight: 600 }}>Incurred To</label>
              <input
                type="date"
                data-testid="filter-end-date"
                value={endDateFilter}
                onChange={(e) => { setEndDateFilter(e.target.value); setPage(1); }}
                style={{ padding: '0.45rem 0.7rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', fontSize: '0.875rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', fontWeight: 600 }}>Min ₹</label>
              <input
                type="number"
                placeholder="0"
                min="0"
                value={minRupeesFilter}
                onChange={(e) => { setMinRupeesFilter(e.target.value); setPage(1); }}
                style={{ padding: '0.45rem 0.7rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', width: '100px', fontSize: '0.875rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', fontWeight: 600 }}>Max ₹</label>
              <input
                type="number"
                placeholder="50000"
                min="0"
                value={maxRupeesFilter}
                onChange={(e) => { setMaxRupeesFilter(e.target.value); setPage(1); }}
                style={{ padding: '0.45rem 0.7rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', width: '100px', fontSize: '0.875rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Expenses Table */}
      <div style={{
        background: isDark ? '#0D2218' : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
        border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1',
        borderRadius: '1rem',
        overflow: 'hidden',
        boxShadow: isDark ? '0 4px 24px -2px rgba(0, 0, 0, 0.4)' : '0 4px 24px -2px rgba(7, 51, 39, 0.05)',
        position: 'relative',
      }}>
        <ArtisanalFoliageCorner size={28} opacity={0.2} />
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead style={{ backgroundColor: isDark ? '#132D21' : '#F5EFE6', borderBottom: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', color: isDark ? '#CAD6CF' : '#4E584E', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.04em' }}>
              <tr>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 600 }}>Expense #</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 600 }}>Date</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 600 }}>Vendor</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 600 }}>Category</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 600 }}>Amount</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 600 }}>Payment</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '0.9rem 1rem', textAlign: 'right', fontWeight: 600 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ padding: '3.5rem', textAlign: 'center', color: isDark ? '#CAD6CF' : '#6B7260' }}>
                    Loading operational expenses...
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '3.5rem', textAlign: 'center', color: isDark ? '#CAD6CF' : '#6B7260' }}>
                    No matching expenses found.
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => {
                  const badge = getStatusBadgeStyle(exp.status);
                  return (
                    <tr
                      key={exp.id}
                      data-testid={`expense-row-${exp.id}`}
                      style={{ borderBottom: isDark ? '1px solid #163628' : '1px solid #F0E8DC', cursor: 'pointer', transition: 'background-color 0.15s ease' }}
                      onClick={() => { void openDetail(exp); }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = isDark ? '#132D21' : '#FAF7F0'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                    >
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 600, color: isDark ? '#FAF6ED' : '#073327' }}>
                        {exp.expenseNumber}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: isDark ? '#CAD6CF' : '#6B7260' }}>{formatDate(exp.expenseDate)}</td>
                      <td style={{ padding: '0.9rem 1rem', color: isDark ? '#FAF6ED' : '#1B2A20', fontWeight: 500 }}>{exp.vendor}</td>
                      <td style={{ padding: '0.9rem 1rem', color: isDark ? '#CAD6CF' : '#6B7260' }}>{getFriendlyCategoryName(exp.category)}</td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 600, color: isDark ? '#FAF6ED' : '#073327' }}>
                        {formatCurrency(exp.amountPaise, exp.currency)}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: isDark ? '#CAD6CF' : '#6B7260', fontSize: '0.8rem' }}>
                        {exp.isPaid ? 'Cash & Bank' : 'On Credit (A/P)'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span
                          style={{
                            backgroundColor: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                            padding: '0.25rem 0.65rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            display: 'inline-block',
                          }}
                        >
                          {exp.status}
                        </span>
                      </td>
                      <td
                        style={{ padding: '0.9rem 1rem', textAlign: 'right' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={(e) => { e.stopPropagation(); void openDetail(exp); }}
                          style={{
                            padding: '0.35rem 0.7rem',
                            fontSize: '0.75rem',
                            backgroundColor: isDark ? '#132D21' : '#FFFFFF',
                            color: isDark ? '#FAF6ED' : '#073327',
                            border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4',
                            borderRadius: '0.375rem',
                            cursor: 'pointer',
                            marginRight: '0.4rem',
                            fontWeight: 500,
                          }}
                        >
                          Details
                        </button>

                        {exp.status === ExpenseStatus.DRAFT && hasSubmitPermission && (
                          <button
                            disabled={actionLoading}
                            onClick={(e) => { e.stopPropagation(); void handleSubmitExpense(exp.id); }}
                            data-testid={`submit-btn-${exp.id}`}
                            style={{
                              padding: '0.35rem 0.7rem',
                              fontSize: '0.75rem',
                              backgroundColor: '#073327',
                              color: '#FFFFFF',
                              border: '1px solid rgba(196, 139, 40, 0.3)',
                              borderRadius: '0.375rem',
                              cursor: 'pointer',
                              marginRight: '0.4rem',
                              fontWeight: 600,
                            }}
                          >
                            Submit
                          </button>
                        )}

                        {exp.status === ExpenseStatus.SUBMITTED && hasApprovePermission && (
                          <button
                            disabled={actionLoading}
                            onClick={(e) => { e.stopPropagation(); void handleApprove(exp.id); }}
                            data-testid={`approve-btn-${exp.id}`}
                            style={{
                              padding: '0.35rem 0.7rem',
                              fontSize: '0.75rem',
                              backgroundColor: '#0F5132',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '0.375rem',
                              cursor: 'pointer',
                              marginRight: '0.4rem',
                              fontWeight: 600,
                            }}
                          >
                            Approve
                          </button>
                        )}

                        {exp.status === ExpenseStatus.SUBMITTED && hasRejectPermission && (
                          <button
                            disabled={actionLoading}
                            onClick={(e) => { e.stopPropagation(); setRejectingExpenseId(exp.id); setRejectionReason(''); }}
                            data-testid={`reject-btn-${exp.id}`}
                            style={{
                              padding: '0.35rem 0.7rem',
                              fontSize: '0.75rem',
                              backgroundColor: '#8A2525',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '0.375rem',
                              cursor: 'pointer',
                              marginRight: '0.4rem',
                              fontWeight: 600,
                            }}
                          >
                            Reject
                          </button>
                        )}

                        {exp.status === ExpenseStatus.APPROVED && hasPostPermission && (
                          <button
                            disabled={actionLoading}
                            onClick={(e) => { e.stopPropagation(); setPostingExpense(exp); }}
                            data-testid={`post-btn-${exp.id}`}
                            style={{
                              padding: '0.35rem 0.75rem',
                              fontSize: '0.75rem',
                              background: 'linear-gradient(135deg, #073327 0%, #175440 100%)',
                              color: '#FFFFFF',
                              border: '1px solid rgba(196, 139, 40, 0.4)',
                              borderRadius: '0.375rem',
                              cursor: 'pointer',
                              fontWeight: 600,
                            }}
                          >
                            Post to Ledger
                          </button>
                        )}

                        {exp.status === ExpenseStatus.POSTED && (
                          <span style={{ fontSize: '0.75rem', color: '#0F5132', fontWeight: 600 }}>
                            ✓ Ledger Posted
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', color: isDark ? '#CAD6CF' : '#6B7260', fontSize: '0.875rem' }}>
        <span>Showing {expenses.length} of {total} expenses (Page {page} of {Math.ceil(total / limit) || 1})</span>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
            style={{
              padding: '0.45rem 0.9rem',
              border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4',
              borderRadius: '0.5rem',
              background: isDark ? '#132D21' : '#FFFFFF',
              color: isDark ? '#FAF6ED' : '#073327',
              cursor: page <= 1 ? 'not-allowed' : 'pointer',
              opacity: page <= 1 ? 0.5 : 1,
              fontWeight: 500,
            }}
          >
            Previous
          </button>
          <button
            disabled={page * limit >= total || loading}
            onClick={() => setPage((p) => p + 1)}
            style={{
              padding: '0.45rem 0.9rem',
              border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4',
              borderRadius: '0.5rem',
              background: isDark ? '#132D21' : '#FFFFFF',
              color: isDark ? '#FAF6ED' : '#073327',
              cursor: page * limit >= total ? 'not-allowed' : 'pointer',
              opacity: page * limit >= total ? 0.5 : 1,
              fontWeight: 500,
            }}
          >
            Next
          </button>
        </div>
      </div>

      {/* EXPENSE DETAIL DRAWER / MODAL */}
      {selectedExpense && (
        <div
          data-testid="expense-detail-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: isDark ? 'rgba(3, 10, 7, 0.75)' : 'rgba(7, 51, 39, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 110,
          }}
          onClick={() => setSelectedExpense(null)}
        >
          <div
            style={{
              background: isDark ? '#0D2218' : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
              border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1',
              borderRadius: '1.25rem',
              width: '760px',
              maxWidth: '94%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '2rem',
              boxShadow: isDark ? '0 24px 48px -8px rgba(0, 0, 0, 0.7)' : '0 24px 48px -8px rgba(7, 51, 39, 0.2)',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <ArtisanalFoliageCorner size={32} opacity={0.25} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700, color: isDark ? '#FAF6ED' : '#073327' }}>
                    {selectedExpense.expenseNumber}
                  </h2>
                  <span
                    style={{
                      ...getStatusBadgeStyle(selectedExpense.status),
                      padding: '0.2rem 0.65rem',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    {selectedExpense.status}
                  </span>
                </div>
                <p style={{ margin: '0.35rem 0 0 0', color: isDark ? '#CAD6CF' : '#6B7260', fontSize: '0.875rem' }}>
                  Incurred on {formatDate(selectedExpense.expenseDate)} by <strong style={{ color: isDark ? '#FAF6ED' : '#1B2A20' }}>{selectedExpense.vendor}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedExpense(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: isDark ? '#CAD6CF' : '#6B7260', padding: '0.25rem' }}
              >
                ×
              </button>
            </div>

            {/* Financial Overview Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ backgroundColor: isDark ? '#132D21' : '#FAF7F0', padding: '1rem', borderRadius: '0.75rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1' }}>
                <span style={{ fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>Amount Incurred</span>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: isDark ? '#FAF6ED' : '#073327', marginTop: '0.35rem' }}>
                  {formatCurrency(selectedExpense.amountPaise, selectedExpense.currency)}
                </div>
              </div>

              <div style={{ backgroundColor: isDark ? '#132D21' : '#FAF7F0', padding: '1rem', borderRadius: '0.75rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1' }}>
                <span style={{ fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>Payment Method</span>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: isDark ? '#FAF6ED' : '#1B2A20', marginTop: '0.35rem' }}>
                  {selectedExpense.isPaid ? 'Immediate Settlement (Cash & Bank)' : 'Accounts Payable (Credit)'}
                </div>
                {selectedExpense.paymentMethod && (
                  <div style={{ fontSize: '0.8rem', color: isDark ? '#CAD6CF' : '#6B7260', marginTop: '0.25rem' }}>
                    via {selectedExpense.paymentMethod} {selectedExpense.paymentReference ? `(Ref: ${selectedExpense.paymentReference})` : ''}
                  </div>
                )}
              </div>

              <div style={{ backgroundColor: isDark ? '#132D21' : '#FAF7F0', padding: '1rem', borderRadius: '0.75rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1' }}>
                <span style={{ fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>Debit Account</span>
                <div style={{ fontSize: '0.875rem', fontWeight: 600, color: isDark ? '#FAF6ED' : '#073327', marginTop: '0.35rem' }}>
                  {expenseAccounts.find((a) => a.id === selectedExpense.expenseAccountId)?.name ?? '5000 - Operating Expenses'}
                </div>
              </div>
            </div>

            {/* Description & Notes */}
            <div style={{ marginBottom: '1.5rem' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.8rem', color: isDark ? '#CAD6CF' : '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>Description</h4>
              <p style={{ margin: 0, padding: '0.85rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', borderRadius: '0.5rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', fontSize: '0.875rem', color: isDark ? '#FAF6ED' : '#1B2A20', lineHeight: 1.5 }}>
                {selectedExpense.description}
              </p>
              {selectedExpense.notes && (
                <div style={{ marginTop: '0.75rem' }}>
                  <span style={{ fontSize: '0.75rem', color: isDark ? '#F3C55C' : '#A6701E', fontWeight: 600 }}>INTERNAL NOTES:</span>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: isDark ? '#CAD6CF' : '#4E584E', fontStyle: 'italic' }}>
                    {selectedExpense.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Audit & Lifecycle Timeline */}
            <div style={{ marginBottom: '1.5rem', backgroundColor: isDark ? '#132D21' : '#FAF7F0', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', padding: '1rem 1.25rem', borderRadius: '0.75rem' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.8rem', color: isDark ? '#CAD6CF' : '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>Audit & Lifecycle Timeline</h4>
              <div style={{ fontSize: '0.825rem', color: isDark ? '#CAD6CF' : '#4E584E', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div>• Created in <strong style={{ color: isDark ? '#FAF6ED' : '#073327' }}>DRAFT</strong> on {formatDateTime(selectedExpense.createdAt)}</div>
                {selectedExpense.submittedAt && (
                  <div>• <strong style={{ color: isDark ? '#F3C55C' : '#7D5508' }}>SUBMITTED</strong> for review on {formatDateTime(selectedExpense.submittedAt)} (User: {selectedExpense.submittedById ?? 'N/A'})</div>
                )}
                {selectedExpense.approvedAt && (
                  <div style={{ color: isDark ? '#44DB93' : '#0F5132' }}>• <strong>APPROVED</strong> on {formatDateTime(selectedExpense.approvedAt)} (Approver: {selectedExpense.approvedById ?? 'N/A'})</div>
                )}
                {selectedExpense.rejectedAt && (
                  <div style={{ color: isDark ? '#F87171' : '#8A2525' }}>
                    • <strong>REJECTED</strong> on {formatDateTime(selectedExpense.rejectedAt)} (By: {selectedExpense.rejectedById ?? 'N/A'})
                    <div style={{ marginLeft: '1rem', marginTop: '0.25rem', color: isDark ? '#FCA5A5' : '#A53030' }}>
                      Reason: <em>"{selectedExpense.rejectionReason}"</em>
                    </div>
                  </div>
                )}
                {selectedExpense.cancelledAt && (
                  <div style={{ color: isDark ? '#F87171' : '#8A2525' }}>
                    • <strong>CANCELLED</strong> on {formatDateTime(selectedExpense.cancelledAt)} (By: {selectedExpense.cancelledById ?? 'N/A'})
                    <div style={{ marginLeft: '1rem', marginTop: '0.25rem', color: isDark ? '#FCA5A5' : '#A53030' }}>
                      Reason: <em>"{selectedExpense.cancellationReason}"</em>
                    </div>
                  </div>
                )}
                {selectedExpense.postedAt && (
                  <div style={{ color: isDark ? '#44DB93' : '#073327', fontWeight: 600 }}>
                    • <strong>POSTED TO LEDGER</strong> on {formatDateTime(selectedExpense.postedAt)}
                    <div style={{ marginLeft: '1rem', fontSize: '0.75rem', fontWeight: 400, color: isDark ? '#F3C55C' : '#A6701E' }}>
                      Financial Transaction ID: <code>{selectedExpense.financeTransactionId}</code> (Immutable)
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Receipt Attachments Section */}
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <h4 style={{ margin: 0, fontSize: '0.8rem', color: isDark ? '#CAD6CF' : '#6B7260', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                  Receipts & Verification Documents ({selectedExpense.attachments?.length ?? 0})
                </h4>
              </div>

              {(!selectedExpense.attachments || selectedExpense.attachments.length === 0) ? (
                <div style={{ padding: '0.85rem', backgroundColor: isDark ? '#132D21' : '#FAF7F0', borderRadius: '0.5rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', fontSize: '0.85rem', color: isDark ? '#CAD6CF' : '#6B7260', textAlign: 'center' }}>
                  No files attached to this expense.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {selectedExpense.attachments.map((att) => (
                    <div
                      key={att.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.65rem 0.9rem',
                        backgroundColor: isDark ? '#132D21' : '#FFFFFF',
                        border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1',
                        borderRadius: '0.5rem',
                        fontSize: '0.85rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>📎</span>
                        <a
                          href={att.fileUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          style={{ color: isDark ? '#44DB93' : '#073327', fontWeight: 600, textDecoration: 'none' }}
                        >
                          {att.fileName}
                        </a>
                        {att.fileSize && (
                          <span style={{ fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260' }}>({formatBytes(att.fileSize)})</span>
                        )}
                        {att.mimeType && (
                          <span style={{ fontSize: '0.7rem', color: isDark ? '#F3C55C' : '#7D5508', backgroundColor: isDark ? '#1B3C2D' : '#F5EFE6', padding: '0.15rem 0.4rem', borderRadius: '4px' }}>
                            {att.mimeType}
                          </span>
                        )}
                      </div>

                      {(selectedExpense.status === ExpenseStatus.DRAFT || selectedExpense.status === ExpenseStatus.SUBMITTED) && hasUpdatePermission && (
                        <button
                          disabled={actionLoading}
                          onClick={() => { void handleDeleteAttachment(att.id); }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: isDark ? '#F87171' : '#8A2525',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Add Attachment Form (Only for DRAFT or SUBMITTED) */}
              {(selectedExpense.status === ExpenseStatus.DRAFT || selectedExpense.status === ExpenseStatus.SUBMITTED) && hasUpdatePermission && (
                <form
                  onSubmit={(e) => { void handleAddAttachment(e); }}
                  style={{
                    marginTop: '0.75rem',
                    padding: '0.85rem',
                    backgroundColor: isDark ? '#132D21' : '#FAF7F0',
                    border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1',
                    borderRadius: '0.5rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    alignItems: 'center',
                  }}
                >
                  <input
                    required
                    type="text"
                    placeholder="File Name (e.g. invoice_receipt.pdf)"
                    value={newAttFileName}
                    onChange={(e) => setNewAttFileName(e.target.value)}
                    style={{ padding: '0.45rem 0.6rem', fontSize: '0.8rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', flex: '1 1 180px', backgroundColor: isDark ? '#0D2218' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
                  />
                  <input
                    required
                    type="url"
                    placeholder="Public File URL (https://...)"
                    value={newAttFileUrl}
                    onChange={(e) => setNewAttFileUrl(e.target.value)}
                    style={{ padding: '0.45rem 0.6rem', fontSize: '0.8rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', flex: '1 1 200px', backgroundColor: isDark ? '#0D2218' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
                  />
                  <select
                    value={newAttMimeType}
                    onChange={(e) => setNewAttMimeType(e.target.value)}
                    style={{ padding: '0.45rem 0.6rem', fontSize: '0.8rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', backgroundColor: isDark ? '#0D2218' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
                  >
                    <option value="application/pdf">PDF</option>
                    <option value="image/jpeg">JPEG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Size KB (opt)"
                    min="1"
                    max="10240"
                    value={newAttFileSizeKb}
                    onChange={(e) => setNewAttFileSizeKb(e.target.value)}
                    style={{ padding: '0.45rem 0.6rem', fontSize: '0.8rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', width: '90px', backgroundColor: isDark ? '#0D2218' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
                  />
                  <button
                    type="submit"
                    disabled={actionLoading}
                    style={{
                      padding: '0.45rem 0.85rem',
                      fontSize: '0.8rem',
                      background: 'linear-gradient(135deg, #073327 0%, #0F4C3A 100%)',
                      color: '#FFFFFF',
                      border: '1px solid rgba(196, 139, 40, 0.3)',
                      borderRadius: '0.375rem',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Attach
                  </button>
                </form>
              )}
            </div>

            {/* Modal Actions Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', paddingTop: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                {(selectedExpense.status === ExpenseStatus.DRAFT ||
                  selectedExpense.status === ExpenseStatus.SUBMITTED ||
                  selectedExpense.status === ExpenseStatus.APPROVED) && hasCancelPermission && (
                  <button
                    disabled={actionLoading}
                    onClick={() => { setCancellingExpenseId(selectedExpense.id); setCancellationReason(''); }}
                    style={{
                      padding: '0.5rem 0.95rem',
                      fontSize: '0.8rem',
                      backgroundColor: isDark ? '#132D21' : '#FFFFFF',
                      color: isDark ? '#F87171' : '#8A2525',
                      border: isDark ? '1px solid rgba(248, 113, 113, 0.3)' : '1px solid #F1BCB9',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Cancel Expense
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setSelectedExpense(null)}
                  style={{
                    padding: '0.5rem 1rem',
                    border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4',
                    borderRadius: '0.5rem',
                    background: isDark ? '#132D21' : '#FFFFFF',
                    color: isDark ? '#FAF6ED' : '#073327',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                  }}
                >
                  Close
                </button>

                {selectedExpense.status === ExpenseStatus.DRAFT && hasSubmitPermission && (
                  <button
                    disabled={actionLoading}
                    onClick={() => { void handleSubmitExpense(selectedExpense.id); }}
                    style={{
                      padding: '0.5rem 1.25rem',
                      backgroundColor: '#073327',
                      color: '#FFFFFF',
                      border: '1px solid rgba(196, 139, 40, 0.3)',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                    }}
                  >
                    Submit for Approval
                  </button>
                )}

                {selectedExpense.status === ExpenseStatus.SUBMITTED && (
                  <>
                    {hasRejectPermission && (
                      <button
                        disabled={actionLoading}
                        onClick={() => { setRejectingExpenseId(selectedExpense.id); setRejectionReason(''); }}
                        style={{
                          padding: '0.5rem 1rem',
                          backgroundColor: '#8A2525',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '0.5rem',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                          fontWeight: 600,
                        }}
                      >
                        Reject...
                      </button>
                    )}
                    {hasApprovePermission && (
                      <button
                        disabled={actionLoading}
                        onClick={() => { void handleApprove(selectedExpense.id); }}
                        style={{
                          padding: '0.5rem 1.25rem',
                          backgroundColor: '#0F5132',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '0.5rem',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                          fontWeight: 600,
                        }}
                      >
                        Approve Expense
                      </button>
                    )}
                  </>
                )}

                {selectedExpense.status === ExpenseStatus.APPROVED && hasPostPermission && (
                  <button
                    disabled={actionLoading}
                    onClick={() => setPostingExpense(selectedExpense)}
                    style={{
                      padding: '0.5rem 1.35rem',
                      background: 'linear-gradient(135deg, #073327 0%, #175440 100%)',
                      color: '#FFFFFF',
                      border: '1px solid rgba(196, 139, 40, 0.4)',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                    }}
                  >
                    Post to Ledger
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE EXPENSE MODAL */}
      {showCreateModal && (
        <div
          data-testid="create-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: isDark ? 'rgba(3, 10, 7, 0.75)' : 'rgba(7, 51, 39, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 120,
          }}
        >
          <div style={{
            background: isDark ? '#0D2218' : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1',
            borderRadius: '1.25rem',
            padding: '2rem',
            width: '580px',
            maxWidth: '92%',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: isDark ? '0 24px 48px -8px rgba(0, 0, 0, 0.7)' : '0 24px 48px -8px rgba(7, 51, 39, 0.2)',
            position: 'relative',
          }}>
            <ArtisanalFoliageCorner size={28} opacity={0.25} />
            <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.35rem', fontWeight: 700, color: isDark ? '#FAF6ED' : '#073327' }}>Record New Expense</h3>
            <form onSubmit={(e) => { void handleCreate(e); }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#1B2A20', marginBottom: '0.35rem' }}>Vendor / Payee *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. AWS Cloud Services"
                    value={newVendor}
                    onChange={(e) => setNewVendor(e.target.value)}
                    style={{ width: '100%', padding: '0.55rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20', fontSize: '0.875rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#1B2A20', marginBottom: '0.35rem' }}>Category *</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    style={{ width: '100%', padding: '0.55rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20', fontSize: '0.875rem' }}
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>{getFriendlyCategoryName(c)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#1B2A20', marginBottom: '0.35rem' }}>Description *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Monthly cloud server infrastructure hosting"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20', fontSize: '0.875rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#1B2A20', marginBottom: '0.35rem' }}>Amount (₹ Rupees) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="e.g. 4500.00"
                    value={newAmountRupees}
                    onChange={(e) => setNewAmountRupees(e.target.value)}
                    style={{ width: '100%', padding: '0.55rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20', fontSize: '0.875rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#1B2A20', marginBottom: '0.35rem' }}>Expense Date *</label>
                  <input
                    required
                    type="date"
                    value={newExpenseDate}
                    onChange={(e) => setNewExpenseDate(e.target.value)}
                    style={{ width: '100%', padding: '0.55rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20', fontSize: '0.875rem' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#1B2A20', marginBottom: '0.35rem' }}>
                  Target Financial Account (Debit Ledger Account)
                </label>
                <select
                  value={newExpenseAccountId}
                  onChange={(e) => setNewExpenseAccountId(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20', fontSize: '0.875rem' }}
                >
                  <option value="">Default: 5000 — Operating Expenses</option>
                  {expenseAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.code} — {acc.name}
                    </option>
                  ))}
                </select>
                <span style={{ fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', marginTop: '0.25rem', display: 'block' }}>
                  Must be an active account of type EXPENSE.
                </span>
              </div>

              <div style={{ marginBottom: '1rem', padding: '0.85rem', backgroundColor: isDark ? '#132D21' : '#FAF7F0', borderRadius: '0.5rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: isDark ? '#FAF6ED' : '#1B2A20', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={newIsPaid}
                    onChange={(e) => setNewIsPaid(e.target.checked)}
                  />
                  Immediate Settlement (Credits 1000 - Cash & Bank)
                </label>
                <p style={{ margin: '0.25rem 0 0 1.5rem', fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260' }}>
                  Uncheck if this expense is purchased on vendor credit (will credit 2000 - Accounts Payable).
                </p>

                {newIsPaid && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: isDark ? '1px dashed #1B3C2D' : '1px dashed #D8CFC4' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', fontWeight: 600, marginBottom: '0.2rem' }}>Payment Method</label>
                      <select
                        value={newPaymentMethod}
                        onChange={(e) => setNewPaymentMethod(e.target.value as ExpensePaymentMethod)}
                        style={{ width: '100%', padding: '0.45rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', fontSize: '0.85rem', backgroundColor: isDark ? '#0D2218' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
                      >
                        <option value={ExpensePaymentMethod.BANK_TRANSFER}>Bank Transfer (NEFT/RTGS/IMPS)</option>
                        <option value={ExpensePaymentMethod.UPI}>UPI</option>
                        <option value={ExpensePaymentMethod.CARD}>Corporate Card</option>
                        <option value={ExpensePaymentMethod.NET_BANKING}>Net Banking</option>
                        <option value={ExpensePaymentMethod.CHEQUE}>Cheque</option>
                        <option value={ExpensePaymentMethod.CASH}>Petty Cash</option>
                        <option value={ExpensePaymentMethod.OTHER}>Other</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: isDark ? '#CAD6CF' : '#6B7260', fontWeight: 600, marginBottom: '0.2rem' }}>Payment Ref / UTR</label>
                      <input
                        type="text"
                        placeholder="UTR or Cheque #"
                        value={newPaymentReference}
                        onChange={(e) => setNewPaymentReference(e.target.value)}
                        style={{ width: '100%', padding: '0.45rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.375rem', fontSize: '0.85rem', backgroundColor: isDark ? '#0D2218' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#1B2A20', marginBottom: '0.35rem' }}>Internal Notes</label>
                <textarea
                  rows={2}
                  placeholder="Optional internal justification or cost center tag..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', fontSize: '0.85rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{ padding: '0.5rem 1rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', background: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#073327', cursor: 'pointer', fontWeight: 500 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{ padding: '0.5rem 1.35rem', border: '1px solid rgba(196, 139, 40, 0.3)', borderRadius: '0.5rem', background: 'linear-gradient(135deg, #073327 0%, #0F4C3A 100%)', color: '#FFFFFF', cursor: 'pointer', fontWeight: 600 }}
                >
                  Save Draft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REJECT MODAL (MANDATORY REASON) */}
      {rejectingExpenseId && (
        <div
          data-testid="reject-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: isDark ? 'rgba(3, 10, 7, 0.75)' : 'rgba(7, 51, 39, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 130,
          }}
        >
          <div style={{ background: isDark ? '#0D2218' : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', borderRadius: '1.25rem', padding: '1.75rem', width: '480px', maxWidth: '90%', boxShadow: isDark ? '0 24px 48px -8px rgba(0, 0, 0, 0.7)' : '0 24px 48px -8px rgba(7, 51, 39, 0.2)' }}>
            <h3 style={{ margin: '0 0 0.75rem 0', color: isDark ? '#F87171' : '#8A2525', fontSize: '1.25rem', fontWeight: 700 }}>Reject Expense</h3>
            <p style={{ margin: '0 0 1rem 0', color: isDark ? '#CAD6CF' : '#6B7260', fontSize: '0.875rem' }}>
              Please provide a specific justification for rejecting this expense. This reason will be recorded in the audit log.
            </p>
            <form onSubmit={(e) => { void handleConfirmReject(e); }}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#1B2A20', marginBottom: '0.35rem' }}>
                  Rejection Reason *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Missing valid tax invoice or exceeds departmental limit"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setRejectingExpenseId(null)}
                  style={{ padding: '0.5rem 1rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', background: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#073327', cursor: 'pointer', fontWeight: 500 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading || !rejectionReason.trim()}
                  style={{
                    padding: '0.5rem 1.25rem',
                    border: 'none',
                    borderRadius: '0.5rem',
                    background: '#8A2525',
                    color: '#FFFFFF',
                    cursor: rejectionReason.trim() ? 'pointer' : 'not-allowed',
                    fontWeight: 600,
                  }}
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANCEL MODAL (MANDATORY REASON) */}
      {cancellingExpenseId && (
        <div
          data-testid="cancel-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: isDark ? 'rgba(3, 10, 7, 0.75)' : 'rgba(7, 51, 39, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 130,
          }}
        >
          <div style={{ background: isDark ? '#0D2218' : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', borderRadius: '1.25rem', padding: '1.75rem', width: '480px', maxWidth: '90%', boxShadow: isDark ? '0 24px 48px -8px rgba(0, 0, 0, 0.7)' : '0 24px 48px -8px rgba(7, 51, 39, 0.2)' }}>
            <h3 style={{ margin: '0 0 0.75rem 0', color: isDark ? '#F87171' : '#8A2525', fontSize: '1.25rem', fontWeight: 700 }}>Cancel Expense</h3>
            <p style={{ margin: '0 0 1rem 0', color: isDark ? '#CAD6CF' : '#6B7260', fontSize: '0.875rem' }}>
              Are you sure you want to cancel this expense? A cancellation reason is mandatory.
            </p>
            <form onSubmit={(e) => { void handleConfirmCancel(e); }}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: isDark ? '#CAD6CF' : '#1B2A20', marginBottom: '0.35rem' }}>
                  Cancellation Reason *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Duplicate entry or vendor cancelled invoice"
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', backgroundColor: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#1B2A20' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setCancellingExpenseId(null)}
                  style={{ padding: '0.5rem 1rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', background: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#073327', cursor: 'pointer', fontWeight: 500 }}
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={actionLoading || !cancellationReason.trim()}
                  style={{
                    padding: '0.5rem 1.25rem',
                    border: 'none',
                    borderRadius: '0.5rem',
                    background: '#8A2525',
                    color: '#FFFFFF',
                    cursor: cancellationReason.trim() ? 'pointer' : 'not-allowed',
                    fontWeight: 600,
                  }}
                >
                  Confirm Cancellation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POST TO LEDGER CONFIRMATION MODAL */}
      {postingExpense && (
        <div
          data-testid="post-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: isDark ? 'rgba(3, 10, 7, 0.75)' : 'rgba(7, 51, 39, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 140,
          }}
        >
          <div style={{ background: isDark ? '#0D2218' : 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', borderRadius: '1.25rem', padding: '2rem', width: '520px', maxWidth: '92%', boxShadow: isDark ? '0 24px 48px -8px rgba(0, 0, 0, 0.7)' : '0 24px 48px -8px rgba(7, 51, 39, 0.2)' }}>
            <h3 style={{ margin: '0 0 0.5rem 0', color: isDark ? '#FAF6ED' : '#073327', fontSize: '1.35rem', fontWeight: 700 }}>
              Confirm Financial Ledger Posting
            </h3>
            <p style={{ margin: '0 0 1.25rem 0', color: isDark ? '#CAD6CF' : '#6B7260', fontSize: '0.875rem' }}>
              Posting an expense generates an immutable double-entry journal transaction in the Financial Ledger.
            </p>

            <div style={{ backgroundColor: isDark ? '#132D21' : '#FAF7F0', border: isDark ? '1px solid #1B3C2D' : '1px solid #E8DFD1', borderRadius: '0.75rem', padding: '1rem 1.25rem', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: isDark ? '#CAD6CF' : '#6B7260' }}>Expense Record:</span>
                <span style={{ fontWeight: 600, color: isDark ? '#FAF6ED' : '#073327' }}>{postingExpense.expenseNumber} ({postingExpense.vendor})</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: isDark ? '#CAD6CF' : '#6B7260' }}>Total Amount:</span>
                <span style={{ fontWeight: 700, color: isDark ? '#FAF6ED' : '#073327' }}>
                  {formatCurrency(postingExpense.amountPaise, postingExpense.currency)}
                </span>
              </div>
              <div style={{ borderTop: isDark ? '1px dashed #1B3C2D' : '1px dashed #D8CFC4', paddingTop: '0.65rem', marginTop: '0.65rem' }}>
                <div style={{ color: isDark ? '#44DB93' : '#0F5132', fontWeight: 600 }}>
                  [DR] Debit: {expenseAccounts.find((a) => a.id === postingExpense.expenseAccountId)?.name ?? '5000 - Operating Expenses'} ({formatCurrency(postingExpense.amountPaise, postingExpense.currency)})
                </div>
                <div style={{ color: isDark ? '#60A5FA' : '#1A4B6E', fontWeight: 600, marginTop: '0.35rem' }}>
                  [CR] Credit: {postingExpense.isPaid ? '1000 - Cash & Bank' : '2000 - Accounts Payable'} ({formatCurrency(postingExpense.amountPaise, postingExpense.currency)})
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setPostingExpense(null)}
                style={{ padding: '0.5rem 1rem', border: isDark ? '1px solid #1B3C2D' : '1px solid #D8CFC4', borderRadius: '0.5rem', background: isDark ? '#132D21' : '#FFFFFF', color: isDark ? '#FAF6ED' : '#073327', cursor: 'pointer', fontWeight: 500 }}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-post-btn"
                disabled={actionLoading}
                onClick={() => { void handleConfirmPost(); }}
                style={{
                  padding: '0.5rem 1.35rem',
                  border: '1px solid rgba(196, 139, 40, 0.4)',
                  borderRadius: '0.5rem',
                  background: 'linear-gradient(135deg, #073327 0%, #175440 100%)',
                  color: '#FFFFFF',
                  cursor: actionLoading ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                }}
              >
                {actionLoading ? 'Posting...' : 'Confirm & Post to Ledger'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
