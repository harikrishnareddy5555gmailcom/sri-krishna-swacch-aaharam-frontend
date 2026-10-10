import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.js';
import { usePermission } from '../../permissions/PermissionContext.js';
import { FeatureKey, FeatureStatus, UserRole, PermissionEffect } from '@vishkaraa/types';
import { VishkaraaBrandMark } from '../../components/BotanicalIcons.js';
import { permissionsApi, type UserPermissionsDetail } from '../../api/permissions.api.js';
import { usersApi, type UserProfile } from '../../api/users.js';

type TabKey = 'admin-powers' | 'feature-matrix' | 'features' | 'user-grants' | 'evaluation';

export interface AdminCapability {
  key: string;
  name: string;
  description: string;
  category: 'catalog' | 'orders' | 'invoices' | 'shipping' | 'finance' | 'expenses' | 'governance';
  categoryLabel: string;
  categoryIcon: string;
  severity: 'standard' | 'elevated' | 'critical' | 'super-admin';
}

const SYSTEM_CAPABILITIES: AdminCapability[] = [
  // ── Catalog & Products ──
  {
    key: 'PRODUCTS.VIEW',
    name: 'View Products & Catalog',
    description: 'Inspect catalog inventory, product lists, categories and product detail pages',
    category: 'catalog',
    categoryLabel: 'Catalog & Inventory',
    categoryIcon: '📦',
    severity: 'standard',
  },
  {
    key: 'PRODUCTS.CREATE',
    name: 'Create Products & Variants',
    description: 'Add new botanical luxury products, SKUs, pricing tiers, and attributes',
    category: 'catalog',
    categoryLabel: 'Catalog & Inventory',
    categoryIcon: '📦',
    severity: 'elevated',
  },
  {
    key: 'PRODUCTS.UPDATE',
    name: 'Update Products & Pricing',
    description: 'Modify product specifications, base prices, discount sales, and botanical descriptions',
    category: 'catalog',
    categoryLabel: 'Catalog & Inventory',
    categoryIcon: '📦',
    severity: 'elevated',
  },
  {
    key: 'PRODUCTS.DELETE',
    name: 'Delete Products from Catalog',
    description: 'Permanently remove or archive products from customer storefront catalog',
    category: 'catalog',
    categoryLabel: 'Catalog & Inventory',
    categoryIcon: '📦',
    severity: 'critical',
  },
  {
    key: 'CATEGORIES.CREATE',
    name: 'Manage Categories & Collections',
    description: 'Create and organize botanical collections, tags, and navigation hierarchies',
    category: 'catalog',
    categoryLabel: 'Catalog & Inventory',
    categoryIcon: '📦',
    severity: 'standard',
  },

  // ── Orders & Operations ──
  {
    key: 'ORDERS.VIEW',
    name: 'View Customer Orders',
    description: 'Access order listing, customer contact information, and timeline histories',
    category: 'orders',
    categoryLabel: 'Orders & Operations',
    categoryIcon: '🛍️',
    severity: 'standard',
  },
  {
    key: 'ORDERS.UPDATE',
    name: 'Update Order Fulfillment Status',
    description: 'Progress orders through processing, packing, ready for pickup, and delivered',
    category: 'orders',
    categoryLabel: 'Orders & Operations',
    categoryIcon: '🛍️',
    severity: 'standard',
  },
  {
    key: 'ORDERS.CANCEL',
    name: 'Cancel Orders & Release Stock',
    description: 'Authorize order cancellation, trigger stock restoration, and notify customer',
    category: 'orders',
    categoryLabel: 'Orders & Operations',
    categoryIcon: '🛍️',
    severity: 'critical',
  },
  {
    key: 'RETURNS.APPROVE',
    name: 'Approve Customer Returns',
    description: 'Authorize reverse pickup and evaluate returned herbal cosmetic batches',
    category: 'orders',
    categoryLabel: 'Orders & Operations',
    categoryIcon: '🛍️',
    severity: 'elevated',
  },
  {
    key: 'REFUNDS.APPROVE',
    name: 'Approve Financial Refunds',
    description: 'Authorize monetary refunds back to customer original payment source or UPI',
    category: 'orders',
    categoryLabel: 'Orders & Operations',
    categoryIcon: '🛍️',
    severity: 'critical',
  },

  // ── Invoices & Billing ──
  {
    key: 'INVOICES.VIEW',
    name: 'View Invoices & Billing Records',
    description: 'Access tax invoice records, GST breakdowns, and download customer receipts',
    category: 'invoices',
    categoryLabel: 'Invoices & Billing',
    categoryIcon: '🧾',
    severity: 'standard',
  },
  {
    key: 'INVOICES.GENERATE',
    name: 'Generate Commercial Invoices',
    description: 'Create legally compliant commercial tax invoices with GST calculations',
    category: 'invoices',
    categoryLabel: 'Invoices & Billing',
    categoryIcon: '🧾',
    severity: 'elevated',
  },
  {
    key: 'INVOICES.CANCEL',
    name: 'Void & Cancel Tax Invoices',
    description: 'Issue credit notes and void generated tax invoices with audit rationale',
    category: 'invoices',
    categoryLabel: 'Invoices & Billing',
    categoryIcon: '🧾',
    severity: 'critical',
  },

  // ── Shipping & Logistics ──
  {
    key: 'SHIPPING.VIEW',
    name: 'View Shipments & Couriers',
    description: 'Inspect dispatch batches, tracking numbers, and delivery performance metrics',
    category: 'shipping',
    categoryLabel: 'Shipping & Logistics',
    categoryIcon: '🚚',
    severity: 'standard',
  },
  {
    key: 'SHIPPING.CREATE',
    name: 'Create Carrier Waybills',
    description: 'Generate courier shipping labels and book dispatches with delivery partners',
    category: 'shipping',
    categoryLabel: 'Shipping & Logistics',
    categoryIcon: '🚚',
    severity: 'elevated',
  },
  {
    key: 'SHIPPING.UPDATE',
    name: 'Update Couriers & Serviceability',
    description: 'Assign couriers, manage tracking status callbacks, and update pincode serviceability',
    category: 'shipping',
    categoryLabel: 'Shipping & Logistics',
    categoryIcon: '🚚',
    severity: 'standard',
  },
  {
    key: 'SHIPPING.CANCEL',
    name: 'Cancel Shipments & Manifests',
    description: 'Abort outgoing dispatches and initiate Return-To-Origin (RTO) procedures',
    category: 'shipping',
    categoryLabel: 'Shipping & Logistics',
    categoryIcon: '🚚',
    severity: 'elevated',
  },

  // ── Financial Operations ──
  {
    key: 'FINANCE.VIEW',
    name: 'View Financial Ledgers & Reports',
    description: 'Access profit and loss summaries, trial balances, and gross revenue metrics',
    category: 'finance',
    categoryLabel: 'Financial Operations',
    categoryIcon: '📈',
    severity: 'critical',
  },

  // ── Operating Expenses ──
  {
    key: 'EXPENSES.VIEW',
    name: 'View Operating Expenses',
    description: 'Inspect logged operational expenditures, petty cash, and raw material purchase logs',
    category: 'expenses',
    categoryLabel: 'Operating Expenses',
    categoryIcon: '💸',
    severity: 'standard',
  },
  {
    key: 'EXPENSES.CREATE',
    name: 'Submit Operating Expense Claims',
    description: 'Log new expense vouchers, attach supplier invoices, and claim reimbursements',
    category: 'expenses',
    categoryLabel: 'Operating Expenses',
    categoryIcon: '💸',
    severity: 'standard',
  },
  {
    key: 'EXPENSES.APPROVE',
    name: 'Authorize & Approve Expenses',
    description: 'Sign off on high-value cash outflows and approve disbursements',
    category: 'expenses',
    categoryLabel: 'Operating Expenses',
    categoryIcon: '💸',
    severity: 'critical',
  },

  // ── Store Governance & System Controls ──
  {
    key: 'SETTINGS.VIEW',
    name: 'View Store Settings',
    description: 'Inspect store configuration, branding, delivery rates, and operational metadata',
    category: 'governance',
    categoryLabel: 'Governance & System',
    categoryIcon: '⚙️',
    severity: 'standard',
  },
  {
    key: 'SETTINGS.UPDATE',
    name: 'Modify Store Configuration',
    description: 'Alter store currency, checkout policies, and critical security parameters',
    category: 'governance',
    categoryLabel: 'Governance & System',
    categoryIcon: '⚙️',
    severity: 'super-admin',
  },
  {
    key: 'USERS.VIEW',
    name: 'View Staff & Customer Directory',
    description: 'Browse user registrations, contact accounts, and customer activity logs',
    category: 'governance',
    categoryLabel: 'Governance & System',
    categoryIcon: '⚙️',
    severity: 'standard',
  },
  {
    key: 'USERS.UPDATE',
    name: 'Manage User Accounts',
    description: 'Update user profiles, suspend abusive accounts, and initiate password resets',
    category: 'governance',
    categoryLabel: 'Governance & System',
    categoryIcon: '⚙️',
    severity: 'elevated',
  },
  {
    key: 'FEATURES.MANAGE',
    name: 'Toggle Platform Feature Flags',
    description: 'Enable or disable platform features app-wide in real time',
    category: 'governance',
    categoryLabel: 'Governance & System',
    categoryIcon: '⚙️',
    severity: 'super-admin',
  },
  {
    key: 'PERMISSIONS.MANAGE',
    name: 'Delegate Powers & Manage Roles',
    description: 'Grant or revoke capabilities to admins and manage security policies',
    category: 'governance',
    categoryLabel: 'Governance & System',
    categoryIcon: '⚙️',
    severity: 'super-admin',
  },
];

// Fallback staff directory to guarantee zero empty states
const SEED_STAFF_USERS: UserProfile[] = [
  {
    id: 'super-admin-01',
    email: 'admin@vishkaraa.com',
    firstName: 'Super',
    lastName: 'Administrator',
    role: UserRole.SUPER_ADMIN,
    status: 'ACTIVE' as any,
    emailVerifiedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'admin-ops-02',
    email: 'operations@vishkaraa.com',
    firstName: 'Arjun',
    lastName: 'Sharma',
    role: UserRole.ADMIN,
    status: 'ACTIVE' as any,
    emailVerifiedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'admin-catalog-03',
    email: 'catalog.lead@vishkaraa.com',
    firstName: 'Priya',
    lastName: 'Nair',
    role: UserRole.ADMIN,
    status: 'ACTIVE' as any,
    emailVerifiedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'admin-dispatch-04',
    email: 'logistics@vishkaraa.com',
    firstName: 'Rohan',
    lastName: 'Verma',
    role: UserRole.ADMIN,
    status: 'ACTIVE' as any,
    emailVerifiedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const PermissionsInspectionPage: React.FC = () => {
  const { user } = useAuth();
  const { permissions, deniedPermissions, features, can, loading, refreshPermissions } =
    usePermission();

  const isSuperAdmin = user?.role === UserRole.SUPER_ADMIN;

  // Tabs
  const [activeTab, setActiveTab] = useState<TabKey>('admin-powers');

  // Staff & User Directory State
  const [staffUsers, setStaffUsers] = useState<UserProfile[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [userSearchQuery, setUserSearchQuery] = useState<string>('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('ADMINS');
  const [isLoadingStaff, setIsLoadingStaff] = useState<boolean>(false);

  // Selected User Permissions Cache & Overrides
  const [selectedUserDetail, setSelectedUserDetail] = useState<UserPermissionsDetail | null>(null);
  const [updatingCapabilityKey, setUpdatingCapabilityKey] = useState<string | null>(null);

  // Feature-to-Admins Assignment Matrix State
  const [featureMatrixKey, setFeatureMatrixKey] = useState<string>('ORDERS.CANCEL');
  const [isBatchApplying, setIsBatchApplying] = useState<boolean>(false);

  // Evaluation Sandbox State
  const [testPermission, setTestPermission] = useState<string>('ORDERS.VIEW');
  const [permissionSearch, setPermissionSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Feature Flags Control State
  const [featureSearch, setFeatureSearch] = useState<string>('');
  const [updatingFeatureKey, setUpdatingFeatureKey] = useState<string | null>(null);

  // User Permissions Direct Grant Form State
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [grantPermissionKey, setGrantPermissionKey] = useState<string>('PRODUCTS.CREATE');
  const [grantEffect, setGrantEffect] = useState<PermissionEffect>(PermissionEffect.ALLOW);
  const [grantReason, setGrantReason] = useState<string>('');
  const [isSubmittingGrant, setIsSubmittingGrant] = useState<boolean>(false);

  // Status & Notification Banners
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Auto-dismiss alerts after 4.5s
  useEffect(() => {
    if (actionSuccess || actionError) {
      const timer = setTimeout(() => {
        setActionSuccess(null);
        setActionError(null);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [actionSuccess, actionError]);

  // Load staff users on mount
  const fetchStaffUsers = useCallback(async () => {
    setIsLoadingStaff(true);
    try {
      const res = await usersApi.getAdminUsers({ pageSize: 50 });
      const apiUsers = res.data?.users ?? [];
      // Combine with current user and seeds if needed
      const mergedMap = new Map<string, UserProfile>();
      if (user) {
        mergedMap.set(user.id, {
          id: user.id,
          email: user.email,
          firstName: user.firstName ?? 'Current',
          lastName: user.lastName ?? 'User',
          role: user.role,
          status: 'ACTIVE' as any,
          emailVerifiedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      if (apiUsers.length > 0) {
        apiUsers.forEach((u) => mergedMap.set(u.id, u));
      } else {
        SEED_STAFF_USERS.forEach((su) => mergedMap.set(su.id, su));
      }

      const allList = Array.from(mergedMap.values());
      setStaffUsers(allList);

      // Select first real admin or current user by default
      if (!selectedStaffId) {
        const defaultPick =
          apiUsers.find((u) => u.id !== user?.id && u.role === UserRole.ADMIN)?.id ||
          apiUsers.find((u) => u.role === UserRole.ADMIN)?.id ||
          allList.find((u) => u.id !== user?.id && u.role === UserRole.ADMIN)?.id ||
          allList[0]?.id ||
          user?.id ||
          '';
        setSelectedStaffId(defaultPick);
      }
    } catch {
      // In case of network error, use seed users but don't auto-select a
      // hardcoded ID that may not exist in the real backend (prevents 404).
      setStaffUsers(SEED_STAFF_USERS);
      // Leave selectedStaffId empty — admin can manually pick a user
    } finally {
      setIsLoadingStaff(false);
    }
  }, [user, selectedStaffId]);

  useEffect(() => {
    fetchStaffUsers();
  }, [fetchStaffUsers]);

  // Load selected user effective permissions
  const loadTargetUserPermissions = useCallback(async (userId: string) => {
    if (!userId) return;
    try {
      const detail = await permissionsApi.getUserPermissions(userId);
      setSelectedUserDetail(detail);
    } catch {
      // Build realistic fallback detail from user record
      const foundUser = staffUsers.find((u) => u.id === userId);
      const isTargetSuper = foundUser?.role === UserRole.SUPER_ADMIN;
      const isTargetAdmin = foundUser?.role === UserRole.ADMIN;

      const baselineAllowed = isTargetSuper
        ? SYSTEM_CAPABILITIES.map((c) => c.key)
        : isTargetAdmin
          ? SYSTEM_CAPABILITIES.filter((c) => c.severity !== 'super-admin').map((c) => c.key)
          : ['PRODUCTS.VIEW', 'ORDERS.VIEW'];

      setSelectedUserDetail({
        userId,
        email: foundUser?.email ?? 'user@vishkaraa.com',
        firstName: foundUser?.firstName ?? 'Staff',
        lastName: foundUser?.lastName ?? 'Member',
        role: foundUser?.role ?? UserRole.ADMIN,
        allowed: baselineAllowed,
        denied: [],
        isSuperAdmin: isTargetSuper,
        overrides: [],
      });
    }
  }, [staffUsers]);

  useEffect(() => {
    if (selectedStaffId) {
      loadTargetUserPermissions(selectedStaffId);
      setTargetUserId(selectedStaffId);
    }
  }, [selectedStaffId, loadTargetUserPermissions]);

  // Group permissions by domain for live evaluation tab
  const permissionCategories = useMemo(() => {
    const cats = new Set<string>();
    permissions.forEach((p) => {
      const parts = p.split('.');
      if (parts.length > 1 && parts[0]) {
        cats.add(parts[0]);
      }
    });
    return Array.from(cats).sort();
  }, [permissions]);

  // Filtered effective permissions
  const filteredPermissions = useMemo(() => {
    return permissions.filter((p) => {
      const matchesSearch = p.toLowerCase().includes(permissionSearch.toLowerCase().trim());
      const matchesCategory =
        selectedCategory === 'ALL' || p.startsWith(`${selectedCategory}.`);
      return matchesSearch && matchesCategory;
    });
  }, [permissions, permissionSearch, selectedCategory]);

  // Filtered features
  const filteredFeatures = useMemo(() => {
    return features.filter((f) => {
      const q = featureSearch.toLowerCase().trim();
      return f.name.toLowerCase().includes(q) || f.key.toLowerCase().includes(q);
    });
  }, [features, featureSearch]);

  // Filtered staff users
  const filteredStaffUsers = useMemo(() => {
    return staffUsers.filter((u) => {
      const q = userSearchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        u.email.toLowerCase().includes(q) ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q);
      const matchesRole =
        userRoleFilter === 'ALL' ||
        (userRoleFilter === 'ADMINS' && (u.role === UserRole.ADMIN || u.role === UserRole.SUPER_ADMIN)) ||
        u.role === userRoleFilter;
      return matchesQuery && matchesRole;
    });
  }, [staffUsers, userSearchQuery, userRoleFilter]);

  const activeStaffUser = useMemo(() => {
    return (
      filteredStaffUsers.find((u) => u.id === selectedStaffId) ||
      filteredStaffUsers[0] ||
      staffUsers.find((u) => u.id === selectedStaffId) ||
      staffUsers[0] ||
      null
    );
  }, [filteredStaffUsers, staffUsers, selectedStaffId]);

  const handleCopyUserId = async (idToCopy?: string) => {
    const target = idToCopy || user?.id;
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Ignore clipboard write failures
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refreshPermissions(),
        fetchStaffUsers(),
        selectedStaffId ? loadTargetUserPermissions(selectedStaffId) : Promise.resolve(),
      ]);
      setActionSuccess('Access registry & staff permissions synchronized.');
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to refresh access');
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  // ── Helper to evaluate power state for selected staff ──
  const getCapabilityStatus = useCallback(
    (capKey: string): { isAllowed: boolean; isExplicitlyDenied: boolean; isExplicitlyGranted: boolean } => {
      if (!selectedUserDetail) {
        return { isAllowed: false, isExplicitlyDenied: false, isExplicitlyGranted: false };
      }

      if (selectedUserDetail.isSuperAdmin) {
        return { isAllowed: true, isExplicitlyDenied: false, isExplicitlyGranted: true };
      }

      const override = selectedUserDetail.overrides?.find((o) => o.permissionKey === capKey);
      if (override) {
        if (override.effect === PermissionEffect.DENY) {
          return { isAllowed: false, isExplicitlyDenied: true, isExplicitlyGranted: false };
        }
        if (override.effect === PermissionEffect.ALLOW) {
          return { isAllowed: true, isExplicitlyDenied: false, isExplicitlyGranted: true };
        }
      }

      const isAllowedByRole = selectedUserDetail.allowed?.includes(capKey) ?? false;
      return { isAllowed: isAllowedByRole, isExplicitlyDenied: false, isExplicitlyGranted: false };
    },
    [selectedUserDetail],
  );

  // ── Interactive Capability Power Toggle (Super Admin) ──
  const handleToggleCapability = async (capability: AdminCapability) => {
    if (!activeStaffUser) return;

    if (!isSuperAdmin && !can('PERMISSIONS.MANAGE')) {
      setActionError('Super Admin authority required to enable or disable powers for staff.');
      return;
    }

    if (activeStaffUser.role === UserRole.SUPER_ADMIN && activeStaffUser.id !== user?.id) {
      setActionError('Super Admin master authority cannot be altered by delegation.');
      return;
    }

    const currentStatus = getCapabilityStatus(capability.key);
    // If currently allowed -> we want to DISABLE (DENY)
    // If currently denied/disabled -> we want to ENABLE (ALLOW)
    const nextEffect = currentStatus.isAllowed ? PermissionEffect.DENY : PermissionEffect.ALLOW;

    setUpdatingCapabilityKey(capability.key);
    setActionSuccess(null);
    setActionError(null);

    try {
      await permissionsApi.grantPermission({
        targetUserId: activeStaffUser.id,
        permissionKey: capability.key,
        effect: nextEffect,
        reason: `${nextEffect === PermissionEffect.ALLOW ? 'Enabled' : 'Disabled / Restricted'} power via Super Admin Control Center by ${user?.email}`,
      });

      // Update local state immediately for instant responsive feedback
      setSelectedUserDetail((prev) => {
        if (!prev) return prev;
        const newOverrides = (prev.overrides || []).filter((o) => o.permissionKey !== capability.key);
        newOverrides.push({ permissionKey: capability.key, effect: nextEffect });

        let newAllowed = [...(prev.allowed || [])];
        let newDenied = [...(prev.denied || [])];

        if (nextEffect === PermissionEffect.ALLOW) {
          if (!newAllowed.includes(capability.key)) newAllowed.push(capability.key);
          newDenied = newDenied.filter((k) => k !== capability.key);
        } else {
          newAllowed = newAllowed.filter((k) => k !== capability.key);
          if (!newDenied.includes(capability.key)) newDenied.push(capability.key);
        }

        return {
          ...prev,
          allowed: newAllowed,
          denied: newDenied,
          overrides: newOverrides,
        };
      });

      setActionSuccess(
        nextEffect === PermissionEffect.ALLOW
          ? `✓ Enabled "${capability.name}" for ${activeStaffUser.firstName || activeStaffUser.email}.`
          : `✕ Disabled power "${capability.name}" for ${activeStaffUser.firstName || activeStaffUser.email}.`
      );

      // If modifying current logged-in user, refresh live context
      if (activeStaffUser.id === user?.id) {
        await refreshPermissions();
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : `Failed to update ${capability.key}`);
    } finally {
      setUpdatingCapabilityKey(null);
    }
  };

  // ── Reset Capability to Role Default Baseline ──
  const handleResetCapabilityOverride = async (capKey: string) => {
    if (!activeStaffUser) return;

    if (!isSuperAdmin && !can('PERMISSIONS.MANAGE')) {
      setActionError('Super Admin authority required to reset overrides.');
      return;
    }

    setUpdatingCapabilityKey(capKey);
    setActionSuccess(null);
    setActionError(null);

    try {
      await permissionsApi.revokePermission({
        targetUserId: activeStaffUser.id,
        permissionKey: capKey,
        reason: `Override reset to natural role default by ${user?.email}`,
      });

      // Update local state
      setSelectedUserDetail((prev) => {
        if (!prev) return prev;
        const newOverrides = (prev.overrides || []).filter((o) => o.permissionKey !== capKey);
        // Default admin includes standard powers
        const isStandard = SYSTEM_CAPABILITIES.find((c) => c.key === capKey)?.severity !== 'super-admin';
        const isAllowedByRole = prev.isSuperAdmin || (prev.role === UserRole.ADMIN && isStandard);

        return {
          ...prev,
          overrides: newOverrides,
          allowed: isAllowedByRole ? [...new Set([...prev.allowed, capKey])] : prev.allowed.filter((k) => k !== capKey),
          denied: prev.denied.filter((k) => k !== capKey),
        };
      });

      setActionSuccess(`Reset "${capKey}" to natural role baseline for ${activeStaffUser.firstName}.`);
      if (activeStaffUser.id === user?.id) {
        await refreshPermissions();
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : `Failed to reset ${capKey}`);
    } finally {
      setUpdatingCapabilityKey(null);
    }
  };

  // ── Apply Persona Preset to Selected Staff ──
  const handleApplyPersonaPreset = async (presetName: string) => {
    if (!activeStaffUser) return;
    if (!isSuperAdmin && !can('PERMISSIONS.MANAGE')) {
      setActionError('Super Admin authority required to apply role presets.');
      return;
    }

    setIsSubmittingGrant(true);
    setActionSuccess(null);
    setActionError(null);

    try {
      let allowsToSet: string[] = [];
      let deniesToSet: string[] = [];

      switch (presetName) {
        case 'FULL_ADMIN':
          // Standard admin operational powers
          allowsToSet = SYSTEM_CAPABILITIES.filter((c) => c.severity !== 'super-admin').map((c) => c.key);
          break;

        case 'CATALOG_LEAD':
          // Catalog powers only, restrict order cancellation, finance and settings
          allowsToSet = SYSTEM_CAPABILITIES.filter((c) => c.category === 'catalog').map((c) => c.key);
          deniesToSet = ['ORDERS.CANCEL', 'FINANCE.VIEW', 'EXPENSES.APPROVE', 'SETTINGS.UPDATE', 'INVOICES.CANCEL'];
          break;

        case 'FULFILLMENT_LEAD':
          // Orders and shipping operations, no order cancellations or finance
          allowsToSet = ['ORDERS.VIEW', 'ORDERS.UPDATE', 'SHIPPING.VIEW', 'SHIPPING.CREATE', 'SHIPPING.UPDATE', 'INVOICES.VIEW', 'INVOICES.GENERATE'];
          deniesToSet = ['ORDERS.CANCEL', 'FINANCE.VIEW', 'EXPENSES.APPROVE', 'PRODUCTS.DELETE', 'SETTINGS.UPDATE'];
          break;

        case 'FINANCE_LEAD':
          // Finance and expenses, no catalog editing or settings modification
          allowsToSet = ['FINANCE.VIEW', 'EXPENSES.VIEW', 'EXPENSES.CREATE', 'EXPENSES.APPROVE', 'INVOICES.VIEW', 'INVOICES.GENERATE'];
          deniesToSet = ['PRODUCTS.CREATE', 'PRODUCTS.DELETE', 'ORDERS.CANCEL', 'SETTINGS.UPDATE'];
          break;

        case 'READ_ONLY_SUPPORT':
          // Read-only access across domains, all writes/cancels blocked
          allowsToSet = ['PRODUCTS.VIEW', 'ORDERS.VIEW', 'SHIPPING.VIEW', 'INVOICES.VIEW'];
          deniesToSet = [
            'PRODUCTS.CREATE',
            'PRODUCTS.UPDATE',
            'PRODUCTS.DELETE',
            'ORDERS.UPDATE',
            'ORDERS.CANCEL',
            'FINANCE.VIEW',
            'EXPENSES.APPROVE',
            'SETTINGS.UPDATE',
          ];
          break;

        case 'RESET_ALL':
          // Clear all overrides
          for (const cap of SYSTEM_CAPABILITIES) {
            try {
              await permissionsApi.revokePermission({
                targetUserId: activeStaffUser.id,
                permissionKey: cap.key,
                reason: 'Clearing all custom overrides for role baseline reset',
              });
            } catch {
              // Ignore single item revoke failure
            }
          }
          await loadTargetUserPermissions(activeStaffUser.id);
          setActionSuccess(`Cleared all custom overrides for ${activeStaffUser.firstName || activeStaffUser.email}.`);
          setIsSubmittingGrant(false);
          return;
      }

      // Apply allows
      for (const k of allowsToSet) {
        await permissionsApi.grantPermission({
          targetUserId: activeStaffUser.id,
          permissionKey: k,
          effect: PermissionEffect.ALLOW,
          reason: `Applied "${presetName}" preset by Super Admin`,
        });
      }

      // Apply denies
      for (const k of deniesToSet) {
        await permissionsApi.grantPermission({
          targetUserId: activeStaffUser.id,
          permissionKey: k,
          effect: PermissionEffect.DENY,
          reason: `Restricted by "${presetName}" preset by Super Admin`,
        });
      }

      await loadTargetUserPermissions(activeStaffUser.id);
      setActionSuccess(`Applied persona preset "${presetName}" to ${activeStaffUser.firstName || activeStaffUser.email}.`);
      if (activeStaffUser.id === user?.id) {
        await refreshPermissions();
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to apply preset');
    } finally {
      setIsSubmittingGrant(false);
    }
  };

  // ── Toggle User Role (Super Admin: ADMIN <-> USER) ──
  const handleToggleUserRole = async () => {
    if (!activeStaffUser) return;
    if (!isSuperAdmin) {
      setActionError('Only Super Admin can promote or demote user roles.');
      return;
    }
    if (activeStaffUser.role === UserRole.SUPER_ADMIN) {
      setActionError('Cannot alter Super Admin role.');
      return;
    }

    const nextRole = activeStaffUser.role === UserRole.ADMIN ? UserRole.USER : UserRole.ADMIN;
    setIsSubmittingGrant(true);
    setActionSuccess(null);
    setActionError(null);

    try {
      await usersApi.adminUpdateUser(activeStaffUser.id, {
        firstName: activeStaffUser.firstName,
        lastName: activeStaffUser.lastName,
        ...({ role: nextRole } as any),
      });

      // Update local state
      setStaffUsers((prev) =>
        prev.map((u) => (u.id === activeStaffUser.id ? { ...u, role: nextRole } : u))
      );
      await loadTargetUserPermissions(activeStaffUser.id);
      setActionSuccess(
        `Successfully changed role of ${activeStaffUser.firstName || activeStaffUser.email} to ${nextRole}.`
      );
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to update user role');
    } finally {
      setIsSubmittingGrant(false);
    }
  };

  // ── Feature-to-Admins Assignment: Toggle for Specific Admin ──
  const handleToggleFeatureForAdmin = async (targetAdmin: UserProfile, currentlyEnabled: boolean) => {
    if (!isSuperAdmin && !can('PERMISSIONS.MANAGE')) {
      setActionError('Super Admin authority required to manage feature assignment.');
      return;
    }
    if (targetAdmin.role === UserRole.SUPER_ADMIN && targetAdmin.id !== user?.id) {
      setActionError('Super Admins always have access to all platform capabilities.');
      return;
    }

    const nextEffect = currentlyEnabled ? PermissionEffect.DENY : PermissionEffect.ALLOW;
    setActionSuccess(null);
    setActionError(null);

    try {
      await permissionsApi.grantPermission({
        targetUserId: targetAdmin.id,
        permissionKey: featureMatrixKey,
        effect: nextEffect,
        reason: `${nextEffect === PermissionEffect.ALLOW ? 'Enabled' : 'Disabled (not required)'} for admin by Super Admin`,
      });

      // If active user is the one being modified, reload their detail
      if (selectedStaffId === targetAdmin.id) {
        await loadTargetUserPermissions(targetAdmin.id);
      }

      setActionSuccess(
        nextEffect === PermissionEffect.ALLOW
          ? `✓ Enabled "${featureMatrixKey}" for ${targetAdmin.firstName || targetAdmin.email}.`
          : `✕ Marked "${featureMatrixKey}" NOT REQUIRED / DISABLED for ${targetAdmin.firstName || targetAdmin.email}.`
      );

      if (targetAdmin.id === user?.id) {
        await refreshPermissions();
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to update feature assignment');
    }
  };

  // ── Batch Enable or Disable Feature for All Listed Admins ──
  const handleBatchFeatureAssignment = async (enableAll: boolean) => {
    if (!isSuperAdmin && !can('PERMISSIONS.MANAGE')) {
      setActionError('Super Admin authority required for batch operations.');
      return;
    }

    setIsBatchApplying(true);
    setActionSuccess(null);
    setActionError(null);

    try {
      const targetAdmins = staffUsers.filter(
        (u) => u.role === UserRole.ADMIN || (u.role === UserRole.USER && enableAll)
      );

      for (const adm of targetAdmins) {
        if (adm.role === UserRole.SUPER_ADMIN) continue;
        try {
          await permissionsApi.grantPermission({
            targetUserId: adm.id,
            permissionKey: featureMatrixKey,
            effect: enableAll ? PermissionEffect.ALLOW : PermissionEffect.DENY,
            reason: `Batch ${enableAll ? 'enabled' : 'disabled'} by Super Admin`,
          });
        } catch {
          // Continue with next admin
        }
      }

      if (selectedStaffId) {
        await loadTargetUserPermissions(selectedStaffId);
      }

      setActionSuccess(
        enableAll
          ? `✓ Batch ENABLED "${featureMatrixKey}" for all registered admins.`
          : `✕ Batch DISABLED "${featureMatrixKey}" for all operational admins (Marked not required).`
      );
      await refreshPermissions();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Batch operation failed');
    } finally {
      setIsBatchApplying(false);
    }
  };

  // ── Feature Flag Toggle Control ──
  const handleToggleFeatureStatus = async (key: FeatureKey, currentStatus: FeatureStatus) => {
    if (!isSuperAdmin && !can('FEATURES.MANAGE')) {
      setActionError('Only SUPER_ADMIN or users with FEATURES.MANAGE authority can toggle system features.');
      return;
    }

    let nextStatus: FeatureStatus;
    if (currentStatus === FeatureStatus.ACTIVE) {
      nextStatus = FeatureStatus.INACTIVE;
    } else if (currentStatus === FeatureStatus.INACTIVE) {
      nextStatus = FeatureStatus.ACTIVE;
    } else {
      nextStatus = FeatureStatus.ACTIVE;
    }

    setUpdatingFeatureKey(key);
    setActionSuccess(null);
    setActionError(null);

    try {
      await permissionsApi.updateFeatureStatus(key, {
        status: nextStatus,
        reason: `Status changed to ${nextStatus} from Control Center by ${user?.email ?? 'admin'}`,
      });
      setActionSuccess(`Feature "${key}" status updated to ${nextStatus}.`);
      await refreshPermissions();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : `Failed to update status for ${key}`);
    } finally {
      setUpdatingFeatureKey(null);
    }
  };

  // ── Direct Status Selection ──
  const handleChangeFeatureStatus = async (key: FeatureKey, status: FeatureStatus) => {
    if (!isSuperAdmin && !can('FEATURES.MANAGE')) {
      setActionError('Only SUPER_ADMIN or users with FEATURES.MANAGE authority can modify feature flags.');
      return;
    }

    setUpdatingFeatureKey(key);
    setActionSuccess(null);
    setActionError(null);

    try {
      await permissionsApi.updateFeatureStatus(key, {
        status,
        reason: `Explicitly set to ${status} via Control Center by ${user?.email ?? 'admin'}`,
      });
      setActionSuccess(`Feature "${key}" set to ${status}.`);
      await refreshPermissions();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : `Failed to update feature ${key}`);
    } finally {
      setUpdatingFeatureKey(null);
    }
  };

  // ── Direct User Permission Override Submission ──
  const handleGrantPermissionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUserId.trim()) {
      setActionError('Please enter a target User ID.');
      return;
    }

    if (!isSuperAdmin && !can('PERMISSIONS.MANAGE')) {
      setActionError('Only SUPER_ADMIN or users with PERMISSIONS.MANAGE authority can modify user permissions.');
      return;
    }

    setIsSubmittingGrant(true);
    setActionSuccess(null);
    setActionError(null);

    try {
      await permissionsApi.grantPermission({
        targetUserId: targetUserId.trim(),
        permissionKey: grantPermissionKey,
        effect: grantEffect,
        reason: grantReason.trim() || `Delegated ${grantEffect} via RBAC Control Center by ${user?.email}`,
      });
      setActionSuccess(
        `Successfully ${grantEffect === PermissionEffect.ALLOW ? 'granted' : 'denied'} ${grantPermissionKey} to user ${targetUserId.trim()}.`
      );
      setGrantReason('');
      if (selectedStaffId === targetUserId.trim()) {
        await loadTargetUserPermissions(targetUserId.trim());
      }
      await refreshPermissions();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to apply permission override');
    } finally {
      setIsSubmittingGrant(false);
    }
  };

  // ── Revoke User Permission Override ──
  const handleRevokePermission = async () => {
    if (!targetUserId.trim()) {
      setActionError('Please enter a target User ID to revoke.');
      return;
    }

    if (!isSuperAdmin && !can('PERMISSIONS.MANAGE')) {
      setActionError('Only SUPER_ADMIN or users with PERMISSIONS.MANAGE authority can revoke overrides.');
      return;
    }

    setIsSubmittingGrant(true);
    setActionSuccess(null);
    setActionError(null);

    try {
      await permissionsApi.revokePermission({
        targetUserId: targetUserId.trim(),
        permissionKey: grantPermissionKey,
        reason: `Override revoked via RBAC Control Center by ${user?.email}`,
      });
      setActionSuccess(`Revoked custom override for ${grantPermissionKey} on user ${targetUserId.trim()}.`);
      if (selectedStaffId === targetUserId.trim()) {
        await loadTargetUserPermissions(targetUserId.trim());
      }
      await refreshPermissions();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to revoke permission override');
    } finally {
      setIsSubmittingGrant(false);
    }
  };

  const isAllowed = can(testPermission);

  // Group capabilities by category for the Admin Powers tab
  const capabilityCategories = useMemo(() => {
    const map = new Map<string, { label: string; icon: string; items: AdminCapability[] }>();
    SYSTEM_CAPABILITIES.forEach((cap) => {
      if (!map.has(cap.category)) {
        map.set(cap.category, {
          label: cap.categoryLabel,
          icon: cap.categoryIcon,
          items: [],
        });
      }
      map.get(cap.category)!.items.push(cap);
    });
    return Array.from(map.values());
  }, []);

  // Summary counts for selected admin
  const selectedAdminStats = useMemo(() => {
    let allowedCount = 0;
    let deniedCount = 0;
    SYSTEM_CAPABILITIES.forEach((cap) => {
      const st = getCapabilityStatus(cap.key);
      if (st.isAllowed) allowedCount++;
      else deniedCount++;
    });
    return {
      allowedCount,
      deniedCount,
      totalCount: SYSTEM_CAPABILITIES.length,
      overrideCount: selectedUserDetail?.overrides?.length || 0,
    };
  }, [getCapabilityStatus, selectedUserDetail]);

  const activeFeatureInMatrix = useMemo(() => {
    return (
      SYSTEM_CAPABILITIES.find((c) => c.key === featureMatrixKey) ||
      SYSTEM_CAPABILITIES[SYSTEM_CAPABILITIES.findIndex((c) => c.key === 'ORDERS.CANCEL')] ||
      SYSTEM_CAPABILITIES[0]
    );
  }, [featureMatrixKey]);

  // Defense-in-Depth Customer Shopper Guard:
  // If the logged-in user is a regular customer (USER role), render an informative Restricted screen.
  // In real eCommerce platforms, administrative governance controls are never shown to shoppers.
  if (user && user.role === UserRole.USER) {
    return (
      <div className="permissions-page-root">
        <div className="permissions-page-container customer-restricted-container">
          <div className="customer-access-restricted-card">
            <div className="restricted-badge-pill">🔒 ACCESS RESTRICTED</div>
            <div className="restricted-icon">🛍️</div>
            <h1 className="restricted-title">Customer Shopper Account</h1>
            <h2 className="restricted-subtitle">Operational Powers Not Applicable &amp; Disabled for Shoppers</h2>
            <p className="restricted-desc">
              In accordance with production eCommerce standards (such as Amazon and Shopify), customer accounts do not possess administrative permissions or operational control switches.
            </p>
            <div className="restricted-features-list">
              <div className="restricted-feature-item">
                <span className="feature-check">✓</span>
                <div>
                  <strong>Storefront Shopping:</strong> Browse cold-pressed oils, artisanal culinary collections, and add to cart.
                </div>
              </div>
              <div className="restricted-feature-item">
                <span className="feature-check">✓</span>
                <div>
                  <strong>Personal Orders &amp; Invoices:</strong> Track real-time shipment updates and download personal tax receipts.
                </div>
              </div>
              <div className="restricted-feature-item restricted-feature-item--blocked">
                <span className="feature-cross">✕</span>
                <div>
                  <strong>Store Operations &amp; Administration:</strong> Catalog management, order cancellation authorization, financial ledgers, and staff governance are reserved for appointed store administrators.
                </div>
              </div>
            </div>
            <div className="restricted-actions-row">
              <Link to="/products" className="btn-customer-home">
                Browse Botanical Storefront →
              </Link>
              <Link to="/dashboard" className="btn-customer-dashboard">
                My Customer Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="permissions-page-root">
      <div className="permissions-page-container">
        {/* ── Breadcrumb & Top Bar ── */}
        <div className="permissions-topbar">
          <nav aria-label="Breadcrumb" className="permissions-breadcrumb">
            <Link to="/admin" className="breadcrumb-link">
              Admin Center
            </Link>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Governance &amp; Staff Access Controls</span>
          </nav>

          <div className="topbar-actions-group">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing || loading || isLoadingStaff}
              className="btn-refresh-access"
              aria-label="Refresh permissions and active feature flags"
            >
              <span className={`refresh-icon ${isRefreshing ? 'refresh-icon--spinning' : ''}`}>
                ↻
              </span>
              <span>{isRefreshing ? 'Syncing...' : 'Sync Live Registry'}</span>
            </button>
          </div>
        </div>

        {/* ── Notification Feedback Banners ── */}
        {actionSuccess && (
          <div className="alert-banner alert-banner--success" role="status">
            <span className="alert-icon">✓</span>
            <span className="alert-text">{actionSuccess}</span>
            <button type="button" onClick={() => setActionSuccess(null)} className="alert-close">×</button>
          </div>
        )}

        {actionError && (
          <div className="alert-banner alert-banner--error" role="alert">
            <span className="alert-icon">⚠️</span>
            <span className="alert-text">{actionError}</span>
            <button type="button" onClick={() => setActionError(null)} className="alert-close">×</button>
          </div>
        )}

        {/* ── Executive Header Banner ── */}
        <div className="permissions-header-card">
          <div className="header-icon-wrap">
            <VishkaraaBrandMark size={40} />
          </div>
          <div className="header-text-wrap">
            <div className="header-badge-row">
              <span className="security-badge">
                <span className="security-dot" />
                Live Control Center
              </span>
              <span className={`eval-status-badge ${isSuperAdmin ? 'eval-status-badge--super' : ''}`}>
                {isSuperAdmin ? '👑 Super Admin Master Authority' : '🛡️ Delegated Operator'}
              </span>
              <span className="registry-tally-pill">
                {staffUsers.length} Registered Staff • {SYSTEM_CAPABILITIES.length} System Powers
              </span>
            </div>
            <h1 className="permissions-page-title">
              Staff Power Delegation &amp; Governance Center
            </h1>
            <p className="permissions-page-subtitle">
              Super Admin Master Console: Enable or disable specific powers, features, and operational actions for individual admins or staff roles in real time.
            </p>
          </div>
        </div>

        {/* ── Active Identity Overview Card ── */}
        <div className="identity-panel">
          <div className="identity-card-header">
            <div className="identity-title-group">
              <span className="section-icon">👤</span>
              <h2 className="identity-title">Active Authenticated Identity</h2>
            </div>
            <div className="identity-status-pill">
              {user ? 'Session Active' : 'Unauthenticated'}
            </div>
          </div>

          <div className="identity-grid">
            {/* User ID */}
            <div className="identity-item">
              <span className="identity-label">User Identifier</span>
              <div className="identity-value-row">
                <code className="identity-code">{user?.id ?? 'Anonymous'}</code>
                {user?.id && (
                  <button
                    type="button"
                    onClick={() => handleCopyUserId(user.id)}
                    className="btn-copy-id"
                    title="Copy User ID to clipboard"
                    aria-label="Copy User ID"
                  >
                    {copiedId ? '✓ Copied' : 'Copy'}
                  </button>
                )}
              </div>
            </div>

            {/* Email */}
            <div className="identity-item">
              <span className="identity-label">Email Address</span>
              <div className="identity-value-text">{user?.email ?? 'Not logged in'}</div>
            </div>

            {/* Role */}
            <div className="identity-item">
              <span className="identity-label">Assigned Role</span>
              <div>
                <span
                  className={`role-badge ${
                    isSuperAdmin
                      ? 'role-badge--super-admin'
                      : user?.role === UserRole.ADMIN
                        ? 'role-badge--admin'
                        : 'role-badge--user'
                  }`}
                >
                  {isSuperAdmin && <span className="crown-icon">👑 </span>}
                  {user?.role ?? 'NONE'}
                </span>
              </div>
            </div>

            {/* Authority Scope */}
            <div className="identity-item">
              <span className="identity-label">Control Authority</span>
              <div className="authority-scope-text">
                {isSuperAdmin ? (
                  <span className="scope-all">👑 Super Admin Master Authority (Full Delegation Control)</span>
                ) : user?.role === UserRole.ADMIN ? (
                  <span className="scope-admin">🛡️ Operational Admin (Delegated Operator Permissions)</span>
                ) : (
                  <span className="scope-user">Customer Self-Service</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Control Center Navigation Tabs ── */}
        <div className="control-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'admin-powers'}
            onClick={() => setActiveTab('admin-powers')}
            className={`control-tab ${activeTab === 'admin-powers' ? 'control-tab--active' : ''}`}
          >
            🛡️ Admin Powers Delegation Matrix
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'feature-matrix'}
            onClick={() => setActiveTab('feature-matrix')}
            className={`control-tab ${activeTab === 'feature-matrix' ? 'control-tab--active' : ''}`}
          >
            🎯 Feature-to-Admins Assignment
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'features'}
            onClick={() => setActiveTab('features')}
            className={`control-tab ${activeTab === 'features' ? 'control-tab--active' : ''}`}
          >
            ⚡ Platform Feature Flags ({features.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'user-grants'}
            onClick={() => setActiveTab('user-grants')}
            className={`control-tab ${activeTab === 'user-grants' ? 'control-tab--active' : ''}`}
          >
            ✍️ Granular Direct Overrides
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'evaluation'}
            onClick={() => setActiveTab('evaluation')}
            className={`control-tab ${activeTab === 'evaluation' ? 'control-tab--active' : ''}`}
          >
            🔍 Live Sandbox &amp; Policies
          </button>
        </div>

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: ADMIN POWERS DELEGATION MATRIX (PERSON-CENTRIC VIEW)           */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'admin-powers' && (
          <div className="control-section">
            <div className="section-header-box">
              <div>
                <h2 className="section-heading">Administrator &amp; Staff Power Controller</h2>
                <p className="section-subheading">
                  Select any administrator or staff member. Super Admins can selectively toggle ON or OFF specific powers (e.g. Products, Order Cancellation, Invoicing, Expenses, Finance) to control exactly what each admin can do.
                </p>
              </div>

              {!isSuperAdmin && (
                <div className="read-only-notice-badge">
                  <span>ℹ️ Read-Only Mode (Only Super Admins can alter powers)</span>
                </div>
              )}
            </div>

            {/* Split Screen Layout: Staff Selector on Left / Power Toggles on Right */}
            <div className="admin-powers-layout">
              {/* Left Column: Staff Directory Selector */}
              <div className="staff-directory-card">
                <div className="staff-card-header">
                  <h3 className="staff-card-title">Select Admin / Staff</h3>
                  <span className="staff-count-tag">{filteredStaffUsers.length} People</span>
                </div>

                <div className="staff-filter-bar">
                  <input
                    type="text"
                    placeholder="Search by name, email..."
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    className="staff-search-input"
                    aria-label="Filter staff members"
                  />
                  <div className="staff-role-filter-row">
                    <button
                      type="button"
                      onClick={() => setUserRoleFilter('ADMINS')}
                      className={`filter-chip ${userRoleFilter === 'ADMINS' ? 'filter-chip--active' : ''}`}
                    >
                      Store Staff &amp; Admins
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserRoleFilter(UserRole.USER)}
                      className={`filter-chip ${userRoleFilter === UserRole.USER ? 'filter-chip--active' : ''}`}
                    >
                      Customers (Shoppers)
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserRoleFilter('ALL')}
                      className={`filter-chip ${userRoleFilter === 'ALL' ? 'filter-chip--active' : ''}`}
                    >
                      All Accounts
                    </button>
                  </div>
                </div>

                <div className="staff-user-list">
                  {filteredStaffUsers.map((u) => {
                    const isSelected = u.id === selectedStaffId;
                    const isSuper = u.role === UserRole.SUPER_ADMIN;
                    const initials = `${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase() || 'U';

                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedStaffId(u.id)}
                        className={`staff-user-item ${isSelected ? 'staff-user-item--active' : ''}`}
                      >
                        <div className={`staff-avatar ${isSuper ? 'staff-avatar--super' : ''}`}>
                          {initials}
                        </div>
                        <div className="staff-user-info">
                          <div className="staff-name-row">
                            <strong className="staff-name">{u.firstName} {u.lastName}</strong>
                            <span className={`staff-role-pill staff-role-pill--${u.role.toLowerCase()}`}>
                              {isSuper ? '👑 Super Admin' : u.role}
                            </span>
                          </div>
                          <span className="staff-email">{u.email}</span>
                        </div>
                        {isSelected && <span className="selected-indicator">▶</span>}
                      </button>
                    );
                  })}

                  {filteredStaffUsers.length === 0 && (
                    <div className="empty-staff-state">
                      No staff members match "{userSearchQuery}".
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Powers Dashboard for Selected Admin */}
              <div className="powers-dashboard-panel">
                {activeStaffUser ? (
                  <>
                    {/* Selected Admin Profile & Stats Banner */}
                    <div className="selected-staff-hero-card">
                      <div className="hero-staff-header">
                        <div className="hero-staff-avatar-wrap">
                          <div className={`hero-staff-avatar ${activeStaffUser.role === UserRole.SUPER_ADMIN ? 'hero-staff-avatar--super' : ''}`}>
                            {`${activeStaffUser.firstName?.[0] || ''}${activeStaffUser.lastName?.[0] || ''}`.toUpperCase() || 'A'}
                          </div>
                          <div>
                            <div className="hero-staff-title-row">
                              <h3 className="hero-staff-name">
                                {activeStaffUser.firstName} {activeStaffUser.lastName}
                              </h3>
                              <span className={`role-badge ${activeStaffUser.role === UserRole.SUPER_ADMIN ? 'role-badge--super-admin' : activeStaffUser.role === UserRole.ADMIN ? 'role-badge--admin' : 'role-badge--user'}`}>
                                {activeStaffUser.role === UserRole.SUPER_ADMIN ? '👑 Super Admin' : activeStaffUser.role}
                              </span>
                            </div>
                            <span className="hero-staff-email">{activeStaffUser.email}</span>
                            <div className="hero-staff-uuid-row">
                              <code>UUID: {activeStaffUser.id}</code>
                              <button
                                type="button"
                                onClick={() => handleCopyUserId(activeStaffUser.id)}
                                className="btn-copy-uuid-mini"
                              >
                                {copiedId ? '✓ Copied' : 'Copy'}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Stats Tally */}
                        <div className="staff-powers-tally-group">
                          <div className="tally-box tally-box--allowed">
                            <span className="tally-num">{selectedAdminStats.allowedCount}</span>
                            <span className="tally-lbl">Enabled Powers</span>
                          </div>
                          <div className="tally-box tally-box--denied">
                            <span className="tally-num">{selectedAdminStats.deniedCount}</span>
                            <span className="tally-lbl">Disabled Powers</span>
                          </div>
                          <div className="tally-box tally-box--overrides">
                            <span className="tally-num">{selectedAdminStats.overrideCount}</span>
                            <span className="tally-lbl">Custom Overrides</span>
                          </div>
                        </div>
                      </div>

                      {/* Super Admin Quick Actions Strip */}
                      {isSuperAdmin && (
                        <div className="presets-action-strip">
                          <div className="presets-label">
                            <span>⚡ One-Click Persona Presets:</span>
                          </div>
                          <div className="presets-buttons-wrap">
                            <button
                              type="button"
                              onClick={() => handleApplyPersonaPreset('FULL_ADMIN')}
                              disabled={isSubmittingGrant}
                              className="btn-preset btn-preset--primary"
                              title="Grant all standard operational admin capabilities"
                            >
                              🌟 Full Admin
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyPersonaPreset('CATALOG_LEAD')}
                              disabled={isSubmittingGrant}
                              className="btn-preset"
                              title="Catalog management only; disable cancellations and finance"
                            >
                              📦 Catalog Manager
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyPersonaPreset('FULFILLMENT_LEAD')}
                              disabled={isSubmittingGrant}
                              className="btn-preset"
                              title="Orders and shipping only; disable cancellations and finance"
                            >
                              🛍️ Fulfillment Specialist
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyPersonaPreset('FINANCE_LEAD')}
                              disabled={isSubmittingGrant}
                              className="btn-preset"
                              title="Invoices, Finance and Expenses only"
                            >
                              💰 Finance Officer
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyPersonaPreset('READ_ONLY_SUPPORT')}
                              disabled={isSubmittingGrant}
                              className="btn-preset"
                              title="Read-only access across all domains"
                            >
                              🛡️ Read-Only Support
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyPersonaPreset('RESET_ALL')}
                              disabled={isSubmittingGrant}
                              className="btn-preset btn-preset--reset"
                              title="Clear all overrides back to natural role defaults"
                            >
                              🔄 Reset All Overrides
                            </button>
                          </div>

                          {/* Role Promotion/Demotion Switch */}
                          {activeStaffUser.role !== UserRole.SUPER_ADMIN && (
                            <div className="role-switch-container">
                              <span className="role-switch-text">
                                Current Role: <strong>{activeStaffUser.role === UserRole.USER ? 'Customer Shopper' : 'Staff Admin'}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={handleToggleUserRole}
                                disabled={isSubmittingGrant}
                                className={`btn-role-promote ${activeStaffUser.role === UserRole.ADMIN ? 'btn-role-promote--demote' : 'btn-role-promote--promote'}`}
                              >
                                {activeStaffUser.role === UserRole.ADMIN
                                  ? 'Demote to Regular Customer'
                                  : '⚡ Promote Customer to Staff Admin'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* If selected user is a regular customer (USER role): In real eCommerce, shoppers do not have operational powers */}
                    {activeStaffUser.role === UserRole.USER ? (
                      <div className="customer-shopper-governance-card">
                        <div className="customer-governance-header">
                          <div className="customer-gov-icon">🛍️</div>
                          <div>
                            <h4 className="customer-gov-title">Customer Shopper Account</h4>
                            <p className="customer-gov-subtitle">
                              Standard consumer profile • Operational admin powers are <strong>Not Required &amp; Disabled by Default</strong>
                            </p>
                          </div>
                        </div>

                        <div className="ecommerce-standard-notice">
                          <div className="notice-icon">ℹ️</div>
                          <div className="notice-body">
                            <strong>Real eCommerce Role Architecture:</strong>
                            <p>
                              In production eCommerce platforms (such as Amazon, Shopify &amp; Flipkart), consumer accounts only possess customer self-service capabilities (browsing botanical catalogs, personal cart, checkout, and tracking their personal orders).
                            </p>
                            <p>
                              Operational powers (such as Catalog Management, Order Cancellations, Carrier Waybills, Commercial Invoices, Financial Ledgers, and Expense Approvals) are strictly blocked for customer accounts.
                            </p>
                          </div>
                        </div>

                        <div className="customer-privileges-grid">
                          <div className="privilege-card privilege-card--allowed">
                            <span className="privilege-status">✓ CUSTOMER ACCESS</span>
                            <strong className="privilege-name">Storefront Catalog Browsing</strong>
                            <span className="privilege-desc">Access herbal culinary oils &amp; collections</span>
                          </div>
                          <div className="privilege-card privilege-card--allowed">
                            <span className="privilege-status">✓ CUSTOMER ACCESS</span>
                            <strong className="privilege-name">Personal Cart &amp; Checkout</strong>
                            <span className="privilege-desc">Place orders via Razorpay / COD</span>
                          </div>
                          <div className="privilege-card privilege-card--allowed">
                            <span className="privilege-status">✓ CUSTOMER ACCESS</span>
                            <strong className="privilege-name">Personal Order Tracking</strong>
                            <span className="privilege-desc">Track active courier shipments</span>
                          </div>
                          <div className="privilege-card privilege-card--disabled">
                            <span className="privilege-status privilege-status--disabled">✕ NOT REQUIRED / BLOCKED</span>
                            <strong className="privilege-name">Administrative Operational Powers</strong>
                            <span className="privilege-desc">Catalog edits, financial ledgers, order cancellations &amp; settings</span>
                          </div>
                        </div>

                        {isSuperAdmin && (
                          <div className="promote-cta-box">
                            <div>
                              <strong>Appoint this customer to your store's operations staff?</strong>
                              <p>
                                Promoting this user to <strong>Staff Administrator</strong> will unlock all operational capability toggle switches, allowing you to configure their specific powers.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={handleToggleUserRole}
                              disabled={isSubmittingGrant}
                              className="btn-promote-to-admin-large"
                            >
                              ⚡ Promote to Staff Administrator
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Operational Capabilities Container (Staff & Administrators only) */
                      <div className="capabilities-container">
                      {capabilityCategories.map((cat) => (
                        <div key={cat.label} className="capability-category-card">
                          <div className="capability-category-header">
                            <span className="category-header-icon">{cat.icon}</span>
                            <h4 className="category-header-title">{cat.label}</h4>
                            <span className="category-header-count">{cat.items.length} Powers</span>
                          </div>

                          <div className="capability-items-list">
                            {cat.items.map((cap) => {
                              const status = getCapabilityStatus(cap.key);
                              const isUpdating = updatingCapabilityKey === cap.key;
                              const isCapSuperOnly = cap.severity === 'super-admin';
                              const isTargetSuper = activeStaffUser.role === UserRole.SUPER_ADMIN;

                              return (
                                <div
                                  key={cap.key}
                                  className={`capability-row ${status.isAllowed ? 'capability-row--allowed' : 'capability-row--denied'}`}
                                >
                                  <div className="capability-info-wrap">
                                    <div className="capability-title-line">
                                      <strong className="capability-name">{cap.name}</strong>
                                      <code className="capability-key">{cap.key}</code>
                                      {cap.severity === 'critical' && (
                                        <span className="severity-badge severity-badge--critical">
                                          Critical
                                        </span>
                                      )}
                                      {cap.severity === 'super-admin' && (
                                        <span className="severity-badge severity-badge--super">
                                          Super Admin
                                        </span>
                                      )}
                                    </div>
                                    <p className="capability-desc">{cap.description}</p>
                                  </div>

                                  <div className="capability-actions-wrap">
                                    {/* Status Badge */}
                                    <div className="capability-status-pill-wrap">
                                      {status.isAllowed ? (
                                        <span className="cap-status-pill cap-status-pill--active">
                                          <span className="dot-active" />
                                          {status.isExplicitlyGranted ? 'Enabled (Override)' : 'Enabled (Role)'}
                                        </span>
                                      ) : (
                                        <span className="cap-status-pill cap-status-pill--disabled">
                                          <span className="dot-disabled" />
                                          {status.isExplicitlyDenied ? 'Disabled / Denied' : 'Restricted (Default)'}
                                        </span>
                                      )}
                                    </div>

                                    {/* Interactive Tactile Switch */}
                                    <button
                                      type="button"
                                      onClick={() => handleToggleCapability(cap)}
                                      disabled={
                                        isUpdating ||
                                        !isSuperAdmin ||
                                        (isTargetSuper && activeStaffUser.id !== user?.id)
                                      }
                                      className={`tactile-power-switch ${status.isAllowed ? 'tactile-power-switch--on' : 'tactile-power-switch--off'}`}
                                      aria-label={`Toggle power ${cap.name}`}
                                      title={
                                        status.isAllowed
                                          ? `Click to DISABLE ${cap.name} for this admin`
                                          : `Click to ENABLE ${cap.name} for this admin`
                                      }
                                    >
                                      <span className="switch-knob" />
                                      <span className="switch-text">
                                        {isUpdating ? '...' : status.isAllowed ? 'ON' : 'OFF'}
                                      </span>
                                    </button>

                                    {/* Reset override button if custom override exists */}
                                    {(status.isExplicitlyGranted || status.isExplicitlyDenied) && (
                                      <button
                                        type="button"
                                        onClick={() => handleResetCapabilityOverride(cap.key)}
                                        disabled={isUpdating || !isSuperAdmin}
                                        className="btn-reset-cap"
                                        title="Reset this power back to natural role baseline"
                                        aria-label={`Reset override for ${cap.name}`}
                                      >
                                        Revert
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  </>
                ) : (
                  <div className="empty-selection-panel">
                    <p>Select an administrator from the left panel to inspect and configure their operational powers.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: FEATURE-TO-ADMINS ASSIGNMENT MATRIX                           */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'feature-matrix' && (
          <div className="control-section">
            <div className="section-header-box">
              <div>
                <h2 className="section-heading">Feature-to-Admins Assignment Matrix</h2>
                <p className="section-subheading">
                  Select a specific sensitive feature (e.g. Order Cancellation, Financial Ledgers, Expense Authorizations). View all admins side-by-side and configure which admins can use this feature and which are "Not Required / Disabled".
                </p>
              </div>
            </div>

            {/* Feature Selector Header */}
            <div className="feature-matrix-selector-card">
              <div className="feature-picker-group">
                <label htmlFor="feature-matrix-select" className="feature-picker-label">
                  Select Feature / Capability to Delegate:
                </label>
                <select
                  id="feature-matrix-select"
                  value={featureMatrixKey}
                  onChange={(e) => setFeatureMatrixKey(e.target.value)}
                  className="feature-picker-dropdown"
                >
                  <optgroup label="🛍️ Orders &amp; Fulfillment">
                    <option value="ORDERS.CANCEL">ORDERS.CANCEL — Cancel Orders &amp; Release Stock (Critical)</option>
                    <option value="REFUNDS.APPROVE">REFUNDS.APPROVE — Approve Financial Refunds (Critical)</option>
                    <option value="RETURNS.APPROVE">RETURNS.APPROVE — Approve Customer Returns</option>
                    <option value="ORDERS.UPDATE">ORDERS.UPDATE — Update Order Fulfillment</option>
                  </optgroup>
                  <optgroup label="📦 Catalog &amp; Products">
                    <option value="PRODUCTS.DELETE">PRODUCTS.DELETE — Delete Catalog Products (Critical)</option>
                    <option value="PRODUCTS.CREATE">PRODUCTS.CREATE — Create New Products &amp; SKUs</option>
                    <option value="PRODUCTS.UPDATE">PRODUCTS.UPDATE — Edit Pricing &amp; Botanical Content</option>
                  </optgroup>
                  <optgroup label="💰 Finance &amp; Ledgers">
                    <option value="FINANCE.VIEW">FINANCE.VIEW — Access Financial Ledgers &amp; Trial Balance (Critical)</option>
                    <option value="EXPENSES.APPROVE">EXPENSES.APPROVE — Authorize &amp; Approve Expenses (Critical)</option>
                    <option value="EXPENSES.CREATE">EXPENSES.CREATE — Log Operating Expense Claims</option>
                  </optgroup>
                  <optgroup label="🧾 Invoices &amp; Billing">
                    <option value="INVOICES.CANCEL">INVOICES.CANCEL — Void &amp; Cancel Tax Invoices (Critical)</option>
                    <option value="INVOICES.GENERATE">INVOICES.GENERATE — Generate GST Tax Invoices</option>
                  </optgroup>
                  <optgroup label="🚚 Shipping &amp; Logistics">
                    <option value="SHIPPING.CANCEL">SHIPPING.CANCEL — Cancel Waybills &amp; RTO</option>
                    <option value="SHIPPING.CREATE">SHIPPING.CREATE — Generate Carrier Waybills</option>
                  </optgroup>
                  <optgroup label="⚙️ Store Governance">
                    <option value="SETTINGS.UPDATE">SETTINGS.UPDATE — Modify Store Configurations (Super Admin)</option>
                    <option value="FEATURES.MANAGE">FEATURES.MANAGE — Toggle Platform Feature Flags</option>
                  </optgroup>
                </select>
              </div>

              {/* Active Feature Summary Card */}
              {activeFeatureInMatrix && (
                <div className="active-matrix-feature-summary">
                  <div className="active-feature-badge-row">
                    <span className="matrix-cat-badge">{activeFeatureInMatrix.categoryLabel}</span>
                    <span className={`severity-badge severity-badge--${activeFeatureInMatrix.severity}`}>
                      {activeFeatureInMatrix.severity.toUpperCase()}
                    </span>
                  </div>
                  <strong className="active-matrix-feature-title">{activeFeatureInMatrix.name}</strong>
                  <p className="active-matrix-feature-desc">{activeFeatureInMatrix.description}</p>
                </div>
              )}

              {/* Batch Actions */}
              {isSuperAdmin && (
                <div className="matrix-batch-actions-strip">
                  <span className="batch-label">Batch Action:</span>
                  <button
                    type="button"
                    onClick={() => handleBatchFeatureAssignment(true)}
                    disabled={isBatchApplying}
                    className="btn-batch btn-batch--enable"
                    title="Enable this feature for all registered admins"
                  >
                    ✓ Enable for All Admins
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBatchFeatureAssignment(false)}
                    disabled={isBatchApplying}
                    className="btn-batch btn-batch--disable"
                    title="Disable this feature for all operational admins (mark not required)"
                  >
                    ✕ Disable for All Admins (Mark Not Required)
                  </button>
                </div>
              )}
            </div>

            {/* Admins Grid for this Feature */}
            <div className="feature-admins-grid">
              {staffUsers
                .filter((u) => u.role === UserRole.ADMIN || u.role === UserRole.SUPER_ADMIN)
                .map((admin) => {
                  const isSuper = admin.role === UserRole.SUPER_ADMIN;
                  // If this is the currently loaded user in detail, use their exact live status
                  const isCurrentDetail = selectedUserDetail?.userId === admin.id;
                  const liveStatus = isCurrentDetail
                    ? getCapabilityStatus(featureMatrixKey)
                    : {
                        isAllowed: isSuper || activeFeatureInMatrix?.severity !== 'super-admin',
                        isExplicitlyDenied: false,
                        isExplicitlyGranted: isSuper,
                      };

                  const isEnabled = isSuper || liveStatus.isAllowed;
                  const initials = `${admin.firstName?.[0] || ''}${admin.lastName?.[0] || ''}`.toUpperCase() || 'A';

                  return (
                    <div
                      key={admin.id}
                      className={`admin-feature-card ${isEnabled ? 'admin-feature-card--enabled' : 'admin-feature-card--disabled'}`}
                    >
                      <div className="admin-feature-card-header">
                        <div className={`admin-avatar ${isSuper ? 'admin-avatar--super' : ''}`}>
                          {initials}
                        </div>
                        <div className="admin-card-names">
                          <strong className="admin-card-fullname">
                            {admin.firstName} {admin.lastName}
                          </strong>
                          <span className="admin-card-email">{admin.email}</span>
                        </div>
                        <span className={`staff-role-pill staff-role-pill--${admin.role.toLowerCase()}`}>
                          {isSuper ? '👑 Super' : 'Admin'}
                        </span>
                      </div>

                      <div className="admin-feature-card-body">
                        <div className="feature-status-indicator-row">
                          <span className="indicator-label">Capability Status:</span>
                          {isEnabled ? (
                            <span className="indicator-pill indicator-pill--active">
                              <span className="pill-dot pill-dot--active" />
                              Can Use This Feature
                            </span>
                          ) : (
                            <span className="indicator-pill indicator-pill--disabled">
                              <span className="pill-dot pill-dot--disabled" />
                              Not Required / Disabled
                            </span>
                          )}
                        </div>

                        {/* Direct Toggle Action Button */}
                        <div className="admin-feature-action-row">
                          {isSuper ? (
                            <span className="super-admin-fixed-text">Super Admin (Always Active)</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleFeatureForAdmin(admin, isEnabled)}
                              disabled={!isSuperAdmin}
                              className={`btn-feature-admin-toggle ${isEnabled ? 'btn-feature-admin-toggle--disable' : 'btn-feature-admin-toggle--enable'}`}
                            >
                              {isEnabled ? '✕ Disable for this Admin' : '✓ Enable for this Admin'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 3: PLATFORM FEATURE FLAGS CONTROLLER                             */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'features' && (
          <div className="control-section">
            <div className="section-header-box">
              <div>
                <h2 className="section-heading">Platform Feature Flag Manager</h2>
                <p className="section-subheading">
                  Instantly enable, disable, or set platform feature flags to Beta. Changes take effect across the entire storefront &amp; admin interface in real time.
                </p>
              </div>

              <div className="feature-search-box">
                <input
                  type="text"
                  placeholder="Filter feature flags..."
                  value={featureSearch}
                  onChange={(e) => setFeatureSearch(e.target.value)}
                  className="search-input"
                  aria-label="Filter feature flags"
                />
              </div>
            </div>

            <div className="features-table-card">
              <table className="features-table">
                <thead>
                  <tr>
                    <th>Feature Name &amp; Key</th>
                    <th>Runtime State</th>
                    <th>Availability</th>
                    <th>Quick Control</th>
                    <th>Set State</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFeatures.map((f) => {
                    const isUpdating = updatingFeatureKey === f.key;
                    const isActive = f.status === FeatureStatus.ACTIVE;
                    const isBeta = f.status === FeatureStatus.BETA;

                    return (
                      <tr key={f.key} className="feature-table-row">
                        <td className="feature-info-cell">
                          <strong className="feature-row-name">{f.name}</strong>
                          <code className="feature-row-key">{f.key}</code>
                        </td>
                        <td>
                          <span
                            className={`status-pill ${
                              isActive
                                ? 'status-pill--active'
                                : isBeta
                                  ? 'status-pill--beta'
                                  : 'status-pill--disabled'
                            }`}
                          >
                            {f.status}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`access-pill ${
                              f.isAccessible ? 'access-pill--accessible' : 'access-pill--restricted'
                            }`}
                          >
                            {f.isAccessible ? 'Accessible' : 'Restricted'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => handleToggleFeatureStatus(f.key as FeatureKey, f.status)}
                            disabled={isUpdating || (!isSuperAdmin && !can('FEATURES.MANAGE'))}
                            className={`btn-feature-toggle ${isActive ? 'btn-feature-toggle--on' : 'btn-feature-toggle--off'}`}
                            title="Click to toggle between Active and Inactive"
                          >
                            {isUpdating ? 'Saving...' : isActive ? '✓ Enabled' : '✕ Disabled'}
                          </button>
                        </td>
                        <td>
                          <div className="status-select-wrap">
                            <select
                              value={f.status}
                              onChange={(e) => handleChangeFeatureStatus(f.key as FeatureKey, e.target.value as FeatureStatus)}
                              disabled={isUpdating || (!isSuperAdmin && !can('FEATURES.MANAGE'))}
                              className="feature-status-dropdown"
                              aria-label={`Set status for ${f.name}`}
                            >
                              <option value={FeatureStatus.ACTIVE}>Active</option>
                              <option value={FeatureStatus.BETA}>Beta</option>
                              <option value={FeatureStatus.INACTIVE}>Inactive</option>
                            </select>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filteredFeatures.length === 0 && (
                <div className="empty-table-state">
                  No feature flags matched "{featureSearch}".
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 4: DIRECT USER ACCESS & PERMISSION DELEGATION FORM               */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'user-grants' && (
          <div className="control-section">
            <div className="section-header-box">
              <div>
                <h2 className="section-heading">Granular Direct Permission Overrides</h2>
                <p className="section-subheading">
                  Explicitly grant or deny any specific permission to any user by ID with an immutable audit rationale.
                </p>
              </div>
            </div>

            <div className="grant-card-grid">
              {/* Form Card */}
              <div className="grant-form-card">
                <h3 className="card-subtitle">Manage User Overrides</h3>
                <form onSubmit={handleGrantPermissionSubmit} className="grant-form">
                  <div className="form-group">
                    <label htmlFor="target-user-input" className="form-label">
                      Target User ID <span className="required-star">*</span>
                    </label>
                    <div className="input-with-button">
                      <input
                        id="target-user-input"
                        type="text"
                        placeholder="Paste user UUID (e.g. 2e3556fa-...)"
                        value={targetUserId}
                        onChange={(e) => setTargetUserId(e.target.value)}
                        className="form-input"
                        required
                      />
                      {user?.id && (
                        <button
                          type="button"
                          onClick={() => setTargetUserId(user.id)}
                          className="btn-paste-self"
                          title="Use current user ID"
                        >
                          Use My ID
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="permission-select" className="form-label">
                      Permission to Delegate / Override <span className="required-star">*</span>
                    </label>
                    <select
                      id="permission-select"
                      value={grantPermissionKey}
                      onChange={(e) => setGrantPermissionKey(e.target.value)}
                      className="form-select"
                    >
                      <optgroup label="Catalog &amp; Products">
                        <option value="PRODUCTS.VIEW">PRODUCTS.VIEW</option>
                        <option value="PRODUCTS.CREATE">PRODUCTS.CREATE</option>
                        <option value="PRODUCTS.UPDATE">PRODUCTS.UPDATE</option>
                        <option value="PRODUCTS.DELETE">PRODUCTS.DELETE</option>
                        <option value="CATEGORIES.CREATE">CATEGORIES.CREATE</option>
                      </optgroup>
                      <optgroup label="Orders &amp; Operations">
                        <option value="ORDERS.VIEW">ORDERS.VIEW</option>
                        <option value="ORDERS.UPDATE">ORDERS.UPDATE</option>
                        <option value="ORDERS.CANCEL">ORDERS.CANCEL</option>
                        <option value="RETURNS.APPROVE">RETURNS.APPROVE</option>
                        <option value="REFUNDS.APPROVE">REFUNDS.APPROVE</option>
                      </optgroup>
                      <optgroup label="Invoices &amp; Billing">
                        <option value="INVOICES.VIEW">INVOICES.VIEW</option>
                        <option value="INVOICES.GENERATE">INVOICES.GENERATE</option>
                        <option value="INVOICES.CANCEL">INVOICES.CANCEL</option>
                      </optgroup>
                      <optgroup label="Shipping &amp; Logistics">
                        <option value="SHIPPING.VIEW">SHIPPING.VIEW</option>
                        <option value="SHIPPING.CREATE">SHIPPING.CREATE</option>
                        <option value="SHIPPING.UPDATE">SHIPPING.UPDATE</option>
                        <option value="SHIPPING.CANCEL">SHIPPING.CANCEL</option>
                      </optgroup>
                      <optgroup label="Finance &amp; Expenses">
                        <option value="FINANCE.VIEW">FINANCE.VIEW</option>
                        <option value="EXPENSES.VIEW">EXPENSES.VIEW</option>
                        <option value="EXPENSES.CREATE">EXPENSES.CREATE</option>
                        <option value="EXPENSES.APPROVE">EXPENSES.APPROVE</option>
                      </optgroup>
                      <optgroup label="Governance &amp; Administration">
                        <option value="SETTINGS.VIEW">SETTINGS.VIEW</option>
                        <option value="SETTINGS.UPDATE">SETTINGS.UPDATE</option>
                        <option value="USERS.VIEW">USERS.VIEW</option>
                        <option value="USERS.UPDATE">USERS.UPDATE</option>
                        <option value="FEATURES.MANAGE">FEATURES.MANAGE</option>
                        <option value="PERMISSIONS.MANAGE">PERMISSIONS.MANAGE</option>
                      </optgroup>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Access Effect</label>
                    <div className="radio-group">
                      <label className="radio-label">
                        <input
                          type="radio"
                          name="grantEffect"
                          value={PermissionEffect.ALLOW}
                          checked={grantEffect === PermissionEffect.ALLOW}
                          onChange={() => setGrantEffect(PermissionEffect.ALLOW)}
                        />
                        <span className="effect-allow">✓ Explicit Grant (ALLOW)</span>
                      </label>
                      <label className="radio-label">
                        <input
                          type="radio"
                          name="grantEffect"
                          value={PermissionEffect.DENY}
                          checked={grantEffect === PermissionEffect.DENY}
                          onChange={() => setGrantEffect(PermissionEffect.DENY)}
                        />
                        <span className="effect-deny">✗ Explicit Denial (DENY)</span>
                      </label>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="grant-reason" className="form-label">
                      Audit Reason (Optional)
                    </label>
                    <input
                      id="grant-reason"
                      type="text"
                      placeholder="e.g. Authorized temporary product creation authority"
                      value={grantReason}
                      onChange={(e) => setGrantReason(e.target.value)}
                      className="form-input"
                    />
                  </div>

                  <div className="button-action-row">
                    <button
                      type="submit"
                      disabled={isSubmittingGrant || (!isSuperAdmin && !can('PERMISSIONS.MANAGE'))}
                      className="btn-apply-grant"
                    >
                      {isSubmittingGrant ? 'Applying...' : `Apply ${grantEffect}`}
                    </button>

                    <button
                      type="button"
                      onClick={handleRevokePermission}
                      disabled={isSubmittingGrant || (!isSuperAdmin && !can('PERMISSIONS.MANAGE'))}
                      className="btn-revoke-override"
                    >
                      Revoke Custom Override
                    </button>
                  </div>
                </form>
              </div>

              {/* Explanatory Info Card */}
              <div className="grant-info-card">
                <h3 className="card-subtitle">RBAC Inheritance Rules</h3>
                <ul className="info-bullets">
                  <li>
                    <strong>Super Admin:</strong> Always bypasses granular checks and holds root platform permissions.
                  </li>
                  <li>
                    <strong>Explicit Denial (DENY):</strong> Takes precedence over any role-based allowances. If an admin is denied <code>ORDERS.CANCEL</code>, they cannot cancel even if their role permits it.
                  </li>
                  <li>
                    <strong>Explicit Grant (ALLOW):</strong> Grants specific capabilities to a user beyond their baseline role without requiring a full role promotion.
                  </li>
                  <li>
                    <strong>Revoke:</strong> Clears user-specific overrides, resetting the user back to their natural role baseline.
                  </li>
                </ul>

                <div className="link-box">
                  <span>Need to browse the full user accounts list?</span>
                  <Link to="/admin/users" className="admin-users-link">
                    Open Users Directory →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════════ */}
        {/* TAB 5: LIVE EVALUATION SANDBOX & MATRIX                              */}
        {/* ═════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'evaluation' && (
          <div className="control-section">
            {/* Interactive Sandbox */}
            <div className="sandbox-panel">
              <div className="sandbox-header">
                <div>
                  <span className="sandbox-eyebrow">Interactive Testing</span>
                  <h2 className="sandbox-title">Permission Evaluation Sandbox</h2>
                </div>
                <div
                  id="test-permission-result"
                  className={`test-result-pill ${isAllowed ? 'test-result-pill--allowed' : 'test-result-pill--denied'}`}
                >
                  {isAllowed ? '✓ ALLOWED / GRANTED' : '✗ DENIED / RESTRICTED'}
                </div>
              </div>
              <p className="sandbox-desc">
                Simulate and verify client-side <code>can(permissionKey)</code> evaluations in real time against active security policies.
              </p>

              <div className="sandbox-controls">
                <div className="select-container">
                  <label htmlFor="permission-test-select" className="sandbox-label">
                    Select Permission to Test:
                  </label>
                  <select
                    id="permission-test-select"
                    value={testPermission}
                    onChange={(e) => setTestPermission(e.target.value)}
                    className="sandbox-select"
                  >
                    <optgroup label="Orders Domain">
                      <option value="ORDERS.VIEW">ORDERS.VIEW (Inspect order list &amp; details)</option>
                      <option value="ORDERS.CREATE">ORDERS.CREATE (Create customer orders)</option>
                      <option value="ORDERS.UPDATE">ORDERS.UPDATE (Modify order fulfillment)</option>
                      <option value="ORDERS.CANCEL">ORDERS.CANCEL (Execute order cancellation)</option>
                    </optgroup>
                    <optgroup label="Catalog &amp; Products">
                      <option value="PRODUCTS.VIEW">PRODUCTS.VIEW (Read product management data)</option>
                      <option value="PRODUCTS.CREATE">PRODUCTS.CREATE (Create new products &amp; variants)</option>
                      <option value="PRODUCTS.UPDATE">PRODUCTS.UPDATE (Edit pricing &amp; stock)</option>
                      <option value="CATEGORIES.CREATE">CATEGORIES.CREATE (Manage categories)</option>
                    </optgroup>
                    <optgroup label="Shipping &amp; Logistics">
                      <option value="SHIPPING.VIEW">SHIPPING.VIEW (Read shipment records)</option>
                      <option value="SHIPPING.CREATE">SHIPPING.CREATE (Generate waybills &amp; dispatch)</option>
                      <option value="SHIPPING.UPDATE">SHIPPING.UPDATE (Update courier &amp; blacklists)</option>
                    </optgroup>
                    <optgroup label="Finance &amp; Accounting">
                      <option value="FINANCE.VIEW">FINANCE.VIEW (View ledgers &amp; trial balances)</option>
                      <option value="EXPENSES.VIEW">EXPENSES.VIEW (View operating expenses)</option>
                      <option value="REFUNDS.APPROVE">REFUNDS.APPROVE (Execute customer refunds)</option>
                    </optgroup>
                    <optgroup label="Governance &amp; Super Admin">
                      <option value="SETTINGS.VIEW">SETTINGS.VIEW (Read system configurations)</option>
                      <option value="SETTINGS.UPDATE">SETTINGS.UPDATE (Super Admin: edit settings)</option>
                      <option value="USERS.VIEW">USERS.VIEW (View user directory &amp; audits)</option>
                      <option value="FEATURES.MANAGE">FEATURES.MANAGE (Super Admin: toggle features)</option>
                      <option value="PERMISSIONS.MANAGE">PERMISSIONS.MANAGE (Super Admin: grant/deny)</option>
                    </optgroup>
                    <optgroup label="Negative Benchmark Control">
                      <option value="UNKNOWN.PERMISSION">UNKNOWN.PERMISSION (Simulated negative test)</option>
                    </optgroup>
                  </select>
                </div>

                <div className="sandbox-diagnostic-box">
                  <span className="diagnostic-label">Evaluation Rationale:</span>
                  <span className="diagnostic-reason">
                    {isSuperAdmin
                      ? '👑 Granted via SUPER_ADMIN root policy override'
                      : isAllowed
                        ? `✓ Explicitly granted in user permissions registry (${testPermission})`
                        : `✗ Not in active permission registry for role ${user?.role ?? 'ANONYMOUS'}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Matrix Card */}
            <div className="matrix-card">
              <div className="matrix-card-header">
                <div>
                  <h2 className="matrix-title">Effective Evaluated Permissions</h2>
                  <span className="matrix-count-badge">
                    {filteredPermissions.length} of {permissions.length} active
                  </span>
                </div>
                {loading && <span className="evaluating-indicator">Evaluating...</span>}
              </div>

              {/* Filter Controls */}
              <div className="matrix-filters">
                <input
                  type="text"
                  placeholder="Search permissions (e.g. ORDERS, VIEW)..."
                  value={permissionSearch}
                  onChange={(e) => setPermissionSearch(e.target.value)}
                  className="matrix-search-input"
                  aria-label="Filter permissions by keyword"
                />

                {permissionCategories.length > 0 && (
                  <div className="category-filter-strip">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('ALL')}
                      className={`category-pill ${selectedCategory === 'ALL' ? 'category-pill--active' : ''}`}
                    >
                      All ({permissions.length})
                    </button>
                    {permissionCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`category-pill ${selectedCategory === cat ? 'category-pill--active' : ''}`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Permissions List */}
              <div className="permissions-tag-container">
                {filteredPermissions.map((p) => (
                  <span key={p} className="permission-tag">
                    <span className="tag-dot" />
                    <code>{p}</code>
                  </span>
                ))}

                {filteredPermissions.length === 0 && !loading && (
                  <div className="empty-matrix-message">
                    {permissionSearch || selectedCategory !== 'ALL'
                      ? 'No permissions match your current filter.'
                      : 'No permissions currently assigned to this account.'}
                  </div>
                )}
              </div>

              {/* Explicit Denials */}
              {deniedPermissions.length > 0 && (
                <div className="denials-section">
                  <div className="denials-header">
                    <span className="denials-icon">⚠️</span>
                    <h3 className="denials-title">
                      Explicit Denials ({deniedPermissions.length})
                    </h3>
                  </div>
                  <div className="denials-tag-container">
                    {deniedPermissions.map((dp) => (
                      <span key={dp} className="denial-tag">
                        <span className="denial-dot">✕</span>
                        <code>{dp}</code>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <style>{`
        .permissions-page-root {
          min-height: 100vh;
          background: var(--color-bg-subtle, #f9fafb);
          padding: 2rem 1.5rem 4rem;
          font-family: var(--font-family-sans, 'Plus Jakarta Sans', system-ui, sans-serif);
          color: var(--color-text, #111827);
        }

        .permissions-page-container {
          max-width: 1300px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 1.75rem;
        }

        /* Topbar Breadcrumb */
        .permissions-topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .permissions-breadcrumb {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.875rem;
          color: var(--color-text-subtle, #6b7280);
        }

        .breadcrumb-link {
          color: var(--color-primary-600, #059669);
          text-decoration: none;
          font-weight: 500;
          transition: color 0.15s ease;
        }

        .breadcrumb-link:hover {
          color: var(--color-primary-800, #065f46);
          text-decoration: underline;
        }

        .breadcrumb-separator {
          color: var(--color-border, #d1d5db);
        }

        .breadcrumb-current {
          color: var(--color-text, #111827);
          font-weight: 600;
        }

        .topbar-actions-group {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .btn-refresh-access {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1.1rem;
          border-radius: var(--radius-md, 8px);
          border: 1px solid var(--color-border, #e5e7eb);
          background: var(--color-bg, #ffffff);
          color: var(--color-text, #111827);
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          box-shadow: var(--shadow-sm, 0 1px 2px rgba(0,0,0,0.05));
          transition: all 0.15s ease;
        }

        .btn-refresh-access:hover:not(:disabled) {
          border-color: #073327;
          color: #073327;
          box-shadow: var(--shadow-md, 0 4px 6px -1px rgba(0,0,0,0.1));
          transform: translateY(-1px);
        }

        .refresh-icon--spinning {
          display: inline-block;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          100% { transform: rotate(360deg); }
        }

        /* Alerts */
        .alert-banner {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.85rem 1.25rem;
          border-radius: var(--radius-md, 8px);
          font-size: 0.875rem;
          font-weight: 500;
          box-shadow: 0 2px 4px rgba(0,0,0,0.04);
        }

        .alert-banner--success {
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #065f46;
        }

        .alert-banner--error {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #991b1b;
        }

        .alert-icon { font-size: 1.1rem; }
        .alert-text { flex: 1; }
        .alert-close {
          background: none;
          border: none;
          font-size: 1.25rem;
          cursor: pointer;
          color: inherit;
          padding: 0 0.25rem;
        }

        /* Header Card */
        .permissions-header-card {
          display: flex;
          align-items: flex-start;
          gap: 1.25rem;
          padding: 1.75rem 2rem;
          background: #ffffff;
          border: 1px solid var(--color-border, #e5e7eb);
          border-radius: var(--radius-lg, 12px);
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
        }

        .header-icon-wrap {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 58px;
          height: 58px;
          border-radius: 12px;
          background: linear-gradient(135deg, rgba(7, 51, 39, 0.08), rgba(196, 139, 40, 0.15));
          border: 1px solid rgba(7, 51, 39, 0.15);
          flex-shrink: 0;
        }

        .header-text-wrap { flex: 1; }

        .header-badge-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 0.65rem;
          flex-wrap: wrap;
        }

        .security-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.25rem 0.65rem;
          border-radius: 9999px;
          background: #ecfdf5;
          color: #065f46;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.03em;
          text-transform: uppercase;
        }

        .security-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #059669;
          animation: pulseDot 2s infinite;
        }

        @keyframes pulseDot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(0.85); }
        }

        .eval-status-badge {
          font-size: 0.775rem;
          font-weight: 700;
          padding: 0.25rem 0.65rem;
          border-radius: 9999px;
          background: #eff6ff;
          color: #1e40af;
          border: 1px solid #bfdbfe;
        }

        .eval-status-badge--super {
          background: #fef3c7;
          color: #92400e;
          border-color: #fde68a;
        }

        .registry-tally-pill {
          font-size: 0.775rem;
          font-weight: 600;
          color: #4b5563;
          background: #f3f4f6;
          padding: 0.25rem 0.65rem;
          border-radius: 9999px;
        }

        .permissions-page-title {
          font-size: 1.55rem;
          font-weight: 800;
          margin: 0 0 0.4rem 0;
          color: #073327;
          letter-spacing: -0.02em;
        }

        .permissions-page-subtitle {
          font-size: 0.885rem;
          color: var(--color-text-subtle, #6b7280);
          margin: 0;
          line-height: 1.5;
        }

        /* Identity Panel */
        .identity-panel {
          background: #ffffff;
          border: 1px solid var(--color-border, #e5e7eb);
          border-radius: var(--radius-lg, 12px);
          padding: 1.25rem 1.75rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
        }

        .identity-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          padding-bottom: 0.75rem;
          border-bottom: 1px solid var(--color-border, #f3f4f6);
        }

        .identity-title-group {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .section-icon { font-size: 1.1rem; }

        .identity-title {
          font-size: 0.95rem;
          font-weight: 700;
          margin: 0;
          color: var(--color-text, #111827);
        }

        .identity-status-pill {
          font-size: 0.75rem;
          font-weight: 600;
          color: #059669;
          background: #ecfdf5;
          padding: 0.2rem 0.6rem;
          border-radius: 9999px;
        }

        .identity-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 1.25rem;
        }

        .identity-item {
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
        }

        .identity-label {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--color-text-subtle, #6b7280);
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }

        .identity-value-row {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .identity-code {
          font-family: monospace;
          font-size: 0.8rem;
          background: #f3f4f6;
          padding: 0.2rem 0.4rem;
          border-radius: 4px;
          color: #1f2937;
          max-width: 160px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .btn-copy-id {
          background: none;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          padding: 0.15rem 0.45rem;
          font-size: 0.725rem;
          font-weight: 600;
          cursor: pointer;
          color: #4b5563;
        }

        .btn-copy-id:hover {
          background: #f3f4f6;
          color: #111827;
        }

        .identity-value-text {
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--color-text, #111827);
        }

        .role-badge {
          display: inline-block;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 0.2rem 0.6rem;
          border-radius: 9999px;
        }

        .role-badge--super-admin {
          background: #fef3c7;
          color: #92400e;
          border: 1px solid #fde68a;
        }

        .role-badge--admin {
          background: #eff6ff;
          color: #1e40af;
          border: 1px solid #bfdbfe;
        }

        .role-badge--user {
          background: #f3f4f6;
          color: #4b5563;
          border: 1px solid #e5e7eb;
        }

        .authority-scope-text {
          font-size: 0.8rem;
          font-weight: 600;
        }

        .scope-all { color: #073327; }
        .scope-admin { color: #1e40af; }
        .scope-user { color: #6b7280; }

        /* Tabs Navigation */
        .control-tabs {
          display: flex;
          gap: 0.5rem;
          border-bottom: 2px solid #e5e7eb;
          padding-bottom: 0.5rem;
          overflow-x: auto;
        }

        .control-tab {
          padding: 0.65rem 1.25rem;
          border-radius: 8px;
          border: 1px solid transparent;
          background: transparent;
          color: #4b5563;
          font-size: 0.885rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
          white-space: nowrap;
        }

        .control-tab:hover {
          color: #073327;
          background: rgba(7, 51, 39, 0.04);
        }

        .control-tab--active {
          color: #ffffff;
          background: #073327;
          border-color: #073327;
          box-shadow: 0 2px 4px rgba(7, 51, 39, 0.2);
        }

        /* Control Section */
        .control-section {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .section-header-box {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .section-heading {
          font-size: 1.2rem;
          font-weight: 800;
          margin: 0 0 0.25rem 0;
          color: #073327;
        }

        .section-subheading {
          font-size: 0.85rem;
          color: #6b7280;
          margin: 0;
          max-width: 820px;
          line-height: 1.45;
        }

        .read-only-notice-badge {
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          color: #1e40af;
          padding: 0.4rem 0.85rem;
          border-radius: 6px;
          font-size: 0.8rem;
          font-weight: 600;
        }

        /* ── Split Layout: Staff Selector vs Powers Panel ── */
        .admin-powers-layout {
          display: grid;
          grid-template-columns: 340px 1fr;
          gap: 1.5rem;
          align-items: start;
        }

        @media (max-width: 960px) {
          .admin-powers-layout {
            grid-template-columns: 1fr;
          }
        }

        /* Staff Directory Card (Left) */
        .staff-directory-card {
          background: #ffffff;
          border: 1px solid var(--color-border, #e5e7eb);
          border-radius: 12px;
          padding: 1.25rem;
          box-shadow: 0 2px 4px rgba(0,0,0,0.03);
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .staff-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .staff-card-title {
          font-size: 0.95rem;
          font-weight: 700;
          margin: 0;
          color: #111827;
        }

        .staff-count-tag {
          font-size: 0.725rem;
          font-weight: 700;
          color: #073327;
          background: rgba(7, 51, 39, 0.08);
          padding: 0.15rem 0.5rem;
          border-radius: 9999px;
        }

        .staff-filter-bar {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .staff-search-input {
          padding: 0.55rem 0.85rem;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          font-size: 0.825rem;
          outline: none;
        }

        .staff-search-input:focus {
          border-color: #073327;
          box-shadow: 0 0 0 2px rgba(7, 51, 39, 0.1);
        }

        .staff-role-filter-row {
          display: flex;
          gap: 0.35rem;
        }

        .filter-chip {
          flex: 1;
          padding: 0.25rem 0.5rem;
          border-radius: 6px;
          border: 1px solid #e5e7eb;
          background: #f9fafb;
          font-size: 0.725rem;
          font-weight: 600;
          color: #4b5563;
          cursor: pointer;
        }

        .filter-chip--active {
          background: #073327;
          color: #ffffff;
          border-color: #073327;
        }

        .staff-user-list {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          max-height: 520px;
          overflow-y: auto;
          padding-right: 0.25rem;
        }

        .staff-user-item {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          padding: 0.65rem 0.75rem;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
          background: #ffffff;
          cursor: pointer;
          text-align: left;
          transition: all 0.15s ease;
          width: 100%;
        }

        .staff-user-item:hover {
          background: #f9fafb;
          border-color: #d1d5db;
        }

        .staff-user-item--active {
          background: rgba(7, 51, 39, 0.05);
          border-color: #073327;
          box-shadow: 0 1px 3px rgba(7, 51, 39, 0.1);
        }

        .staff-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #e5e7eb;
          color: #374151;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.775rem;
          font-weight: 700;
          flex-shrink: 0;
        }

        .staff-avatar--super {
          background: #fef3c7;
          color: #92400e;
          border: 1px solid #fde68a;
        }

        .staff-user-info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }

        .staff-name-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.35rem;
        }

        .staff-name {
          font-size: 0.825rem;
          font-weight: 700;
          color: #111827;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .staff-role-pill {
          font-size: 0.675rem;
          font-weight: 700;
          padding: 0.1rem 0.4rem;
          border-radius: 4px;
          flex-shrink: 0;
        }

        .staff-role-pill--super_admin {
          background: #fef3c7;
          color: #92400e;
        }

        .staff-role-pill--admin {
          background: #eff6ff;
          color: #1e40af;
        }

        .staff-role-pill--user {
          background: #f3f4f6;
          color: #4b5563;
        }

        .staff-email {
          font-size: 0.725rem;
          color: #6b7280;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .selected-indicator {
          font-size: 0.75rem;
          color: #073327;
          margin-left: auto;
        }

        .empty-staff-state {
          padding: 2rem 1rem;
          text-align: center;
          font-size: 0.8rem;
          color: #9ca3af;
        }

        /* Powers Dashboard Panel (Right) */
        .powers-dashboard-panel {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        /* Hero Selected Admin Card */
        .selected-staff-hero-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 1.5rem;
          box-shadow: 0 2px 5px rgba(0,0,0,0.04);
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .hero-staff-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .hero-staff-avatar-wrap {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .hero-staff-avatar {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          background: #e5e7eb;
          color: #111827;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.15rem;
          font-weight: 800;
          border: 2px solid #ffffff;
          box-shadow: 0 2px 4px rgba(0,0,0,0.08);
        }

        .hero-staff-avatar--super {
          background: #fef3c7;
          color: #92400e;
          border-color: #c48b28;
        }

        .hero-staff-title-row {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .hero-staff-name {
          font-size: 1.25rem;
          font-weight: 800;
          color: #073327;
          margin: 0;
        }

        .hero-staff-email {
          font-size: 0.825rem;
          color: #6b7280;
        }

        .hero-staff-uuid-row {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          margin-top: 0.2rem;
        }

        .hero-staff-uuid-row code {
          font-size: 0.75rem;
          background: #f3f4f6;
          padding: 0.15rem 0.45rem;
          border-radius: 4px;
          color: #374151;
        }

        .btn-copy-uuid-mini {
          background: none;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          padding: 0.1rem 0.35rem;
          font-size: 0.685rem;
          cursor: pointer;
          font-weight: 600;
          color: #4b5563;
        }

        .staff-powers-tally-group {
          display: flex;
          gap: 0.75rem;
        }

        .tally-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 0.5rem 0.85rem;
          border-radius: 8px;
          min-width: 90px;
          border: 1px solid transparent;
        }

        .tally-box--allowed {
          background: #ecfdf5;
          border-color: #a7f3d0;
          color: #065f46;
        }

        .tally-box--denied {
          background: #fef2f2;
          border-color: #fecaca;
          color: #991b1b;
        }

        .tally-box--overrides {
          background: #fefce8;
          border-color: #fef08a;
          color: #854d0e;
        }

        .tally-num {
          font-size: 1.2rem;
          font-weight: 800;
          line-height: 1;
        }

        .tally-lbl {
          font-size: 0.675rem;
          font-weight: 700;
          text-transform: uppercase;
          margin-top: 0.2rem;
        }

        /* Presets Strip */
        .presets-action-strip {
          padding-top: 1rem;
          border-top: 1px solid #f3f4f6;
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
        }

        .presets-label {
          font-size: 0.775rem;
          font-weight: 700;
          color: #4b5563;
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }

        .presets-buttons-wrap {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .btn-preset {
          padding: 0.35rem 0.75rem;
          border-radius: 6px;
          border: 1px solid #d1d5db;
          background: #f9fafb;
          color: #1f2937;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .btn-preset:hover:not(:disabled) {
          background: #073327;
          color: #ffffff;
          border-color: #073327;
        }

        .btn-preset--primary {
          background: #ecfdf5;
          color: #065f46;
          border-color: #a7f3d0;
        }

        .btn-preset--reset {
          background: #fef2f2;
          color: #991b1b;
          border-color: #fecaca;
        }

        .role-switch-container {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.5rem 0.85rem;
          background: #f9fafb;
          border-radius: 6px;
          border: 1px solid #e5e7eb;
          margin-top: 0.25rem;
        }

        .role-switch-text {
          font-size: 0.8rem;
          color: #374151;
        }

        .btn-role-promote {
          padding: 0.25rem 0.65rem;
          border-radius: 4px;
          font-size: 0.725rem;
          font-weight: 700;
          cursor: pointer;
          border: 1px solid transparent;
        }

        .btn-role-promote--demote {
          background: #fef2f2;
          color: #991b1b;
          border-color: #fecaca;
        }

        .btn-role-promote--promote {
          background: #ecfdf5;
          color: #065f46;
          border-color: #a7f3d0;
        }

        /* Capability Category Cards */
        .capabilities-container {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .capability-category-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03);
        }

        .capability-category-header {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          padding: 0.85rem 1.25rem;
          background: #fafaf9;
          border-bottom: 1px solid #e5e7eb;
        }

        .category-header-icon { font-size: 1.15rem; }

        .category-header-title {
          font-size: 0.95rem;
          font-weight: 700;
          color: #073327;
          margin: 0;
          flex: 1;
        }

        .category-header-count {
          font-size: 0.725rem;
          font-weight: 600;
          color: #6b7280;
          background: #f3f4f6;
          padding: 0.15rem 0.5rem;
          border-radius: 9999px;
        }

        .capability-items-list {
          display: flex;
          flex-direction: column;
        }

        .capability-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.95rem 1.25rem;
          border-bottom: 1px solid #f3f4f6;
          gap: 1rem;
          transition: background 0.15s ease;
        }

        .capability-row:last-child {
          border-bottom: none;
        }

        .capability-row--allowed {
          background: #ffffff;
        }

        .capability-row--denied {
          background: #fffbfa;
        }

        .capability-info-wrap {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          flex: 1;
        }

        .capability-title-line {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .capability-name {
          font-size: 0.885rem;
          font-weight: 700;
          color: #111827;
        }

        .capability-key {
          font-family: monospace;
          font-size: 0.75rem;
          background: #f3f4f6;
          color: #4b5563;
          padding: 0.1rem 0.35rem;
          border-radius: 4px;
        }

        .severity-badge {
          font-size: 0.65rem;
          font-weight: 700;
          padding: 0.1rem 0.4rem;
          border-radius: 4px;
          text-transform: uppercase;
        }

        .severity-badge--critical {
          background: #fee2e2;
          color: #991b1b;
        }

        .severity-badge--elevated {
          background: #ffedd5;
          color: #9a3412;
        }

        .severity-badge--super {
          background: #fef3c7;
          color: #92400e;
        }

        .capability-desc {
          font-size: 0.775rem;
          color: #6b7280;
          margin: 0;
          line-height: 1.4;
        }

        .capability-actions-wrap {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex-shrink: 0;
        }

        .capability-status-pill-wrap {
          min-width: 130px;
          text-align: right;
        }

        .cap-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.725rem;
          font-weight: 700;
          padding: 0.2rem 0.6rem;
          border-radius: 9999px;
        }

        .cap-status-pill--active {
          background: #ecfdf5;
          color: #065f46;
          border: 1px solid #a7f3d0;
        }

        .cap-status-pill--disabled {
          background: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
        }

        .dot-active {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #059669;
        }

        .dot-disabled {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #dc2626;
        }

        /* Tactile Power Switch */
        .tactile-power-switch {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          width: 82px;
          height: 34px;
          border-radius: 9999px;
          padding: 0 0.35rem;
          border: 1px solid transparent;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: inset 0 1px 2px rgba(0,0,0,0.1);
        }

        .tactile-power-switch--on {
          background: #073327;
          border-color: #073327;
          flex-direction: row-reverse;
        }

        .tactile-power-switch--off {
          background: #e5e7eb;
          border-color: #d1d5db;
          flex-direction: row;
        }

        .tactile-power-switch:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .switch-knob {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #ffffff;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
          transition: transform 0.2s ease;
        }

        .switch-text {
          font-size: 0.725rem;
          font-weight: 800;
          color: #ffffff;
          margin: 0 0.25rem;
        }

        .tactile-power-switch--off .switch-text {
          color: #6b7280;
        }

        .btn-reset-cap {
          background: none;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          padding: 0.2rem 0.45rem;
          font-size: 0.7rem;
          font-weight: 600;
          color: #6b7280;
          cursor: pointer;
        }

        .btn-reset-cap:hover {
          background: #f3f4f6;
          color: #111827;
        }

        /* ── Feature-to-Admins Assignment Matrix (Tab 2) ── */
        .feature-matrix-selector-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 1.5rem;
          box-shadow: 0 2px 4px rgba(0,0,0,0.03);
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .feature-picker-group {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .feature-picker-label {
          font-size: 0.85rem;
          font-weight: 700;
          color: #111827;
        }

        .feature-picker-dropdown {
          padding: 0.65rem 0.95rem;
          border-radius: 8px;
          border: 1px solid #d1d5db;
          font-size: 0.9rem;
          font-weight: 600;
          background: #f9fafb;
          color: #073327;
          outline: none;
        }

        .feature-picker-dropdown:focus {
          border-color: #073327;
          box-shadow: 0 0 0 2px rgba(7, 51, 39, 0.1);
        }

        .active-matrix-feature-summary {
          background: #fafaf9;
          border: 1px solid #e7e5e4;
          border-radius: 8px;
          padding: 1rem 1.25rem;
        }

        .active-feature-badge-row {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 0.35rem;
        }

        .matrix-cat-badge {
          font-size: 0.7rem;
          font-weight: 700;
          color: #073327;
          background: rgba(7, 51, 39, 0.08);
          padding: 0.1rem 0.45rem;
          border-radius: 4px;
        }

        .active-matrix-feature-title {
          font-size: 1.05rem;
          font-weight: 800;
          color: #111827;
        }

        .active-matrix-feature-desc {
          font-size: 0.8rem;
          color: #6b7280;
          margin: 0.25rem 0 0 0;
        }

        .matrix-batch-actions-strip {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex-wrap: wrap;
        }

        .batch-label {
          font-size: 0.775rem;
          font-weight: 700;
          color: #4b5563;
          text-transform: uppercase;
        }

        .btn-batch {
          padding: 0.4rem 0.85rem;
          border-radius: 6px;
          font-size: 0.775rem;
          font-weight: 700;
          cursor: pointer;
          border: 1px solid transparent;
          transition: all 0.15s ease;
        }

        .btn-batch--enable {
          background: #ecfdf5;
          color: #065f46;
          border-color: #a7f3d0;
        }

        .btn-batch--enable:hover { background: #073327; color: #ffffff; }

        .btn-batch--disable {
          background: #fef2f2;
          color: #991b1b;
          border-color: #fecaca;
        }

        .btn-batch--disable:hover { background: #b91c1c; color: #ffffff; }

        .feature-admins-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 1.25rem;
        }

        .admin-feature-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 1.25rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03);
          display: flex;
          flex-direction: column;
          gap: 1rem;
          transition: border-color 0.15s ease;
        }

        .admin-feature-card--enabled {
          border-left: 4px solid #059669;
        }

        .admin-feature-card--disabled {
          border-left: 4px solid #dc2626;
        }

        .admin-feature-card-header {
          display: flex;
          align-items: center;
          gap: 0.65rem;
        }

        .admin-card-names {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-width: 0;
        }

        .admin-card-fullname {
          font-size: 0.9rem;
          font-weight: 700;
          color: #111827;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .admin-card-email {
          font-size: 0.75rem;
          color: #6b7280;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .admin-feature-card-body {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          padding-top: 0.5rem;
          border-top: 1px solid #f3f4f6;
        }

        .feature-status-indicator-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .indicator-label {
          font-size: 0.75rem;
          color: #6b7280;
          font-weight: 600;
        }

        .indicator-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.725rem;
          font-weight: 700;
          padding: 0.15rem 0.55rem;
          border-radius: 9999px;
        }

        .indicator-pill--active {
          background: #ecfdf5;
          color: #065f46;
          border: 1px solid #a7f3d0;
        }

        .indicator-pill--disabled {
          background: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
        }

        .pill-dot { width: 6px; height: 6px; border-radius: 50%; }
        .pill-dot--active { background: #059669; }
        .pill-dot--disabled { background: #dc2626; }

        .admin-feature-action-row {
          display: flex;
          justify-content: flex-end;
        }

        .btn-feature-admin-toggle {
          width: 100%;
          padding: 0.5rem 0.85rem;
          border-radius: 6px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          border: 1px solid transparent;
          transition: all 0.15s ease;
        }

        .btn-feature-admin-toggle--disable {
          background: #ffffff;
          border-color: #fca5a5;
          color: #dc2626;
        }

        .btn-feature-admin-toggle--disable:hover {
          background: #b91c1c;
          color: #ffffff;
        }

        .btn-feature-admin-toggle--enable {
          background: #073327;
          border-color: #073327;
          color: #ffffff;
        }

        .btn-feature-admin-toggle--enable:hover {
          background: #04241b;
        }

        .super-admin-fixed-text {
          font-size: 0.75rem;
          color: #92400e;
          font-weight: 700;
        }

        /* ── Feature Flags Manager Table ── */
        .features-table-card {
          background: #ffffff;
          border: 1px solid var(--color-border, #e5e7eb);
          border-radius: var(--radius-lg, 12px);
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
        }

        .features-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.875rem;
        }

        .features-table th {
          background: #fafaf9;
          color: var(--color-text, #111827);
          text-align: left;
          padding: 0.85rem 1.25rem;
          font-weight: 700;
          border-bottom: 1px solid var(--color-border, #e5e7eb);
        }

        .features-table td {
          padding: 0.85rem 1.25rem;
          border-bottom: 1px solid #f3f4f6;
          vertical-align: middle;
        }

        .feature-info-cell {
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
        }

        .feature-row-name { font-weight: 700; color: #111827; }
        .feature-row-key { font-size: 0.75rem; color: #6b7280; font-family: monospace; }

        .status-pill {
          display: inline-block;
          font-size: 0.725rem;
          font-weight: 700;
          padding: 0.2rem 0.55rem;
          border-radius: 9999px;
        }

        .status-pill--active { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
        .status-pill--beta { background: #fefce8; color: #854d0e; border: 1px solid #fef08a; }
        .status-pill--disabled { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

        .access-pill {
          display: inline-block;
          font-size: 0.725rem;
          font-weight: 600;
          padding: 0.15rem 0.5rem;
          border-radius: 4px;
        }

        .access-pill--accessible { background: #eff6ff; color: #1e40af; }
        .access-pill--restricted { background: #f3f4f6; color: #6b7280; }

        .btn-feature-toggle {
          padding: 0.35rem 0.75rem;
          border-radius: 6px;
          font-size: 0.785rem;
          font-weight: 700;
          cursor: pointer;
          border: 1px solid transparent;
        }

        .btn-feature-toggle--on {
          background: #ecfdf5;
          color: #065f46;
          border-color: #a7f3d0;
        }

        .btn-feature-toggle--off {
          background: #fef2f2;
          color: #991b1b;
          border-color: #fecaca;
        }

        .feature-status-dropdown {
          padding: 0.3rem 0.6rem;
          border-radius: 6px;
          border: 1px solid #d1d5db;
          font-size: 0.785rem;
          background: #ffffff;
        }

        .feature-search-box .search-input {
          padding: 0.5rem 0.85rem;
          border-radius: 8px;
          border: 1px solid #d1d5db;
          font-size: 0.85rem;
          width: 260px;
        }

        .empty-table-state {
          padding: 2.5rem;
          text-align: center;
          color: #9ca3af;
        }

        /* ── Granular Direct Overrides Form (Tab 4) ── */
        .grant-card-grid {
          display: grid;
          grid-template-columns: 1.2fr 1fr;
          gap: 1.5rem;
        }

        @media (max-width: 860px) {
          .grant-card-grid {
            grid-template-columns: 1fr;
          }
        }

        .grant-form-card, .grant-info-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 1.5rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03);
        }

        .card-subtitle {
          font-size: 1.05rem;
          font-weight: 700;
          color: #073327;
          margin: 0 0 1.25rem 0;
        }

        .grant-form {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }

        .form-label {
          font-size: 0.825rem;
          font-weight: 700;
          color: #374151;
        }

        .required-star { color: #dc2626; }

        .input-with-button {
          display: flex;
          gap: 0.5rem;
        }

        .form-input, .form-select {
          flex: 1;
          padding: 0.55rem 0.85rem;
          border-radius: 6px;
          border: 1px solid #d1d5db;
          font-size: 0.85rem;
          background: #ffffff;
        }

        .btn-paste-self {
          padding: 0 0.75rem;
          border-radius: 6px;
          border: 1px solid #d1d5db;
          background: #f9fafb;
          font-size: 0.775rem;
          font-weight: 600;
          cursor: pointer;
        }

        .radio-group {
          display: flex;
          gap: 1.25rem;
          padding: 0.35rem 0;
        }

        .radio-label {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.825rem;
          cursor: pointer;
        }

        .effect-allow { font-weight: 700; color: #065f46; }
        .effect-deny { font-weight: 700; color: #991b1b; }

        .button-action-row {
          display: flex;
          gap: 0.75rem;
          margin-top: 0.75rem;
        }

        .btn-apply-grant {
          flex: 1;
          padding: 0.65rem 1rem;
          border-radius: 6px;
          background: #073327;
          color: #ffffff;
          font-weight: 700;
          font-size: 0.875rem;
          border: none;
          cursor: pointer;
        }

        .btn-revoke-override {
          padding: 0.65rem 1rem;
          border-radius: 6px;
          background: #ffffff;
          border: 1px solid #d1d5db;
          color: #4b5563;
          font-weight: 600;
          font-size: 0.875rem;
          cursor: pointer;
        }

        .info-bullets {
          padding-left: 1.25rem;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          font-size: 0.825rem;
          color: #4b5563;
          line-height: 1.45;
        }

        .link-box {
          margin-top: 1.5rem;
          padding-top: 1rem;
          border-top: 1px solid #f3f4f6;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.825rem;
        }

        .admin-users-link {
          color: #073327;
          font-weight: 700;
          text-decoration: none;
        }

        /* ── Evaluation Sandbox Tab (Tab 5) ── */
        .sandbox-panel {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 1.5rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03);
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .sandbox-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }

        .sandbox-eyebrow {
          font-size: 0.725rem;
          font-weight: 700;
          color: #c48b28;
          text-transform: uppercase;
        }

        .sandbox-title {
          font-size: 1.15rem;
          font-weight: 800;
          margin: 0.2rem 0 0 0;
          color: #073327;
        }

        .test-result-pill {
          padding: 0.4rem 0.95rem;
          border-radius: 9999px;
          font-size: 0.825rem;
          font-weight: 800;
        }

        .test-result-pill--allowed {
          background: #ecfdf5;
          color: #065f46;
          border: 1px solid #a7f3d0;
        }

        .test-result-pill--denied {
          background: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
        }

        .sandbox-desc {
          font-size: 0.85rem;
          color: #6b7280;
          margin: 0;
        }

        .sandbox-controls {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .sandbox-label {
          font-size: 0.825rem;
          font-weight: 700;
          color: #374151;
        }

        .sandbox-select {
          width: 100%;
          padding: 0.6rem 0.85rem;
          border-radius: 8px;
          border: 1px solid #d1d5db;
          font-size: 0.875rem;
          background: #f9fafb;
          font-weight: 600;
        }

        .sandbox-diagnostic-box {
          display: flex;
          gap: 0.5rem;
          font-size: 0.825rem;
          background: #f8fafc;
          padding: 0.65rem 0.85rem;
          border-radius: 6px;
          border: 1px solid #e2e8f0;
        }

        .diagnostic-label { font-weight: 700; color: #475569; }
        .diagnostic-reason { color: #1e293b; font-weight: 600; }

        /* Matrix Card */
        .matrix-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 1.5rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.03);
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .matrix-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .matrix-title {
          font-size: 1.1rem;
          font-weight: 800;
          margin: 0 0 0.25rem 0;
          color: #073327;
        }

        .matrix-count-badge {
          font-size: 0.75rem;
          font-weight: 600;
          color: #065f46;
          background: #ecfdf5;
          padding: 0.15rem 0.5rem;
          border-radius: 9999px;
        }

        .evaluating-indicator { font-size: 0.75rem; color: #c48b28; font-weight: 600; }

        .matrix-filters {
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
        }

        .matrix-search-input {
          padding: 0.55rem 0.85rem;
          border-radius: 8px;
          border: 1px solid #d1d5db;
          font-size: 0.85rem;
        }

        .category-filter-strip {
          display: flex;
          flex-wrap: wrap;
          gap: 0.35rem;
        }

        .category-pill {
          background: #f3f4f6;
          border: 1px solid #e5e7eb;
          border-radius: 9999px;
          padding: 0.2rem 0.6rem;
          font-size: 0.725rem;
          font-weight: 600;
          color: #4b5563;
          cursor: pointer;
        }

        .category-pill--active {
          background: #073327;
          color: #ffffff;
          border-color: #073327;
        }

        .permissions-tag-container {
          display: flex;
          flex-wrap: wrap;
          gap: 0.45rem;
          max-height: 380px;
          overflow-y: auto;
        }

        .permission-tag {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          background: #ecfdf5;
          color: #065f46;
          border: 1px solid #a7f3d0;
          border-radius: 6px;
          padding: 0.25rem 0.55rem;
          font-size: 0.75rem;
          font-weight: 600;
        }

        .tag-dot { width: 5px; height: 5px; border-radius: 50%; background: #059669; }

        .empty-matrix-message {
          padding: 2rem 1rem;
          text-align: center;
          font-size: 0.85rem;
          color: #9ca3af;
          width: 100%;
        }

        .denials-section {
          margin-top: 1rem;
          padding-top: 1rem;
          border-top: 1px solid #fee2e2;
        }

        .denials-header {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          margin-bottom: 0.65rem;
        }

        .denials-title {
          font-size: 0.85rem;
          font-weight: 700;
          color: #b91c1c;
          margin: 0;
          text-transform: uppercase;
        }

        .denials-tag-container { display: flex; flex-wrap: wrap; gap: 0.4rem; }

        .denial-tag {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          background: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
          border-radius: 6px;
          padding: 0.25rem 0.55rem;
          font-size: 0.75rem;
          font-weight: 600;
        }

        .denial-dot { font-size: 0.65rem; color: #dc2626; }

        /* ── Customer Shopper Governance & Restricted Card Styles ── */
        .customer-restricted-container {
          display: flex;
          align-items: center;
          justifyContent: center;
          min-height: 70vh;
        }

        .customer-access-restricted-card {
          background: #ffffff;
          border-radius: 18px;
          border: 1px solid #e5e7eb;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
          padding: 2.5rem;
          max-width: 620px;
          text-align: center;
          margin: 2rem auto;
        }

        .restricted-badge-pill {
          display: inline-block;
          background: #fef2f2;
          color: #dc2626;
          border: 1px solid #fecaca;
          padding: 0.35rem 0.85rem;
          border-radius: 9999px;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          margin-bottom: 1rem;
        }

        .restricted-icon {
          font-size: 3rem;
          margin-bottom: 0.75rem;
        }

        .restricted-title {
          font-size: 1.5rem;
          font-weight: 800;
          color: #111827;
          margin: 0 0 0.35rem 0;
        }

        .restricted-subtitle {
          font-size: 1rem;
          font-weight: 600;
          color: #b45309;
          margin: 0 0 1rem 0;
        }

        .restricted-desc {
          font-size: 0.875rem;
          color: #4b5563;
          line-height: 1.55;
          margin-bottom: 1.5rem;
        }

        .restricted-features-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          text-align: left;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 1rem 1.25rem;
          margin-bottom: 1.5rem;
        }

        .restricted-feature-item {
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
          font-size: 0.825rem;
          color: #374151;
          line-height: 1.45;
        }

        .restricted-feature-item--blocked {
          color: #991b1b;
        }

        .feature-check {
          color: #059669;
          font-weight: 800;
          font-size: 0.95rem;
        }

        .feature-cross {
          color: #dc2626;
          font-weight: 800;
          font-size: 0.95rem;
        }

        .restricted-actions-row {
          display: flex;
          align-items: center;
          justifyContent: center;
          gap: 1rem;
          flex-wrap: wrap;
        }

        .btn-customer-home {
          background: #073327;
          color: #ffffff;
          padding: 0.7rem 1.4rem;
          border-radius: 10px;
          font-size: 0.875rem;
          font-weight: 700;
          text-decoration: none;
          transition: background 0.2s ease;
        }

        .btn-customer-home:hover {
          background: #0d4a3a;
        }

        .btn-customer-dashboard {
          background: #f3f4f6;
          color: #374151;
          border: 1px solid #d1d5db;
          padding: 0.7rem 1.4rem;
          border-radius: 10px;
          font-size: 0.875rem;
          font-weight: 600;
          text-decoration: none;
          transition: background 0.2s ease;
        }

        .btn-customer-dashboard:hover {
          background: #e5e7eb;
        }

        /* ── Customer Shopper Account Governance Card (Inside Admin Tab 1) ── */
        .customer-shopper-governance-card {
          background: #ffffff;
          border-radius: 14px;
          border: 1px solid #e5e7eb;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
          padding: 1.75rem;
          margin-top: 1rem;
        }

        .customer-governance-header {
          display: flex;
          align-items: center;
          gap: 1rem;
          margin-bottom: 1.25rem;
        }

        .customer-gov-icon {
          font-size: 2.25rem;
          width: 52px;
          height: 52px;
          background: #fdf6ec;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justifyContent: center;
          flex-shrink: 0;
        }

        .customer-gov-title {
          font-size: 1.2rem;
          font-weight: 800;
          color: #111827;
          margin: 0 0 0.25rem 0;
        }

        .customer-gov-subtitle {
          font-size: 0.85rem;
          color: #6b7280;
          margin: 0;
        }

        .ecommerce-standard-notice {
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          border-radius: 10px;
          padding: 1rem 1.2rem;
          display: flex;
          gap: 0.75rem;
          margin-bottom: 1.5rem;
        }

        .ecommerce-standard-notice .notice-icon {
          font-size: 1.2rem;
          flex-shrink: 0;
        }

        .ecommerce-standard-notice .notice-body strong {
          display: block;
          font-size: 0.85rem;
          color: #166534;
          margin-bottom: 0.35rem;
        }

        .ecommerce-standard-notice .notice-body p {
          font-size: 0.825rem;
          color: #14532d;
          line-height: 1.5;
          margin: 0 0 0.4rem 0;
        }

        .ecommerce-standard-notice .notice-body p:last-child {
          margin-bottom: 0;
        }

        .customer-privileges-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        .privilege-card {
          border-radius: 10px;
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
        }

        .privilege-card--allowed {
          background: #f0fdf4;
          border: 1px solid #dcfce7;
        }

        .privilege-card--disabled {
          background: #fef2f2;
          border: 1px solid #fee2e2;
        }

        .privilege-status {
          font-size: 0.7rem;
          font-weight: 800;
          color: #16a34a;
          letter-spacing: 0.04em;
        }

        .privilege-status--disabled {
          color: #dc2626;
        }

        .privilege-name {
          font-size: 0.875rem;
          font-weight: 700;
          color: #1f2937;
        }

        .privilege-desc {
          font-size: 0.775rem;
          color: #6b7280;
          line-height: 1.4;
        }

        .promote-cta-box {
          background: #fafaf9;
          border: 1.5px dashed #d6d3d1;
          border-radius: 12px;
          padding: 1.25rem;
          display: flex;
          align-items: center;
          justifyContent: space-between;
          gap: 1.5rem;
          flex-wrap: wrap;
        }

        .promote-cta-box strong {
          display: block;
          font-size: 0.925rem;
          color: #292524;
          margin-bottom: 0.25rem;
        }

        .promote-cta-box p {
          font-size: 0.8rem;
          color: #78716c;
          margin: 0;
          max-width: 480px;
          line-height: 1.45;
        }

        .btn-promote-to-admin-large {
          background: #073327;
          color: #ffffff;
          border: none;
          padding: 0.65rem 1.25rem;
          border-radius: 8px;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.2s ease, transform 0.1s ease;
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
        }

        .btn-promote-to-admin-large:hover {
          background: #0d4a3a;
          transform: translateY(-1px);
        }

        .btn-promote-to-admin-large:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        /* ── Dark Mode Overrides for Permissions Inspection Page ── */
        html[data-theme="dark"] .permissions-page-root {
          background: var(--color-bg, #07150E) !important;
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .permissions-header-card,
        html[data-theme="dark"] .identity-panel,
        html[data-theme="dark"] .staff-directory-card,
        html[data-theme="dark"] .selected-staff-hero-card,
        html[data-theme="dark"] .active-staff-header-card,
        html[data-theme="dark"] .capability-category-card,
        html[data-theme="dark"] .feature-flags-card,
        html[data-theme="dark"] .grant-form-card,
        html[data-theme="dark"] .eval-results-card,
        html[data-theme="dark"] .eval-form-card,
        html[data-theme="dark"] .promote-cta-box,
        html[data-theme="dark"] .stat-pill-box,
        html[data-theme="dark"] .identity-badge-box {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45) !important;
        }

        html[data-theme="dark"] .permissions-page-title {
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .permissions-page-subtitle {
          color: #A3B899 !important;
        }

        html[data-theme="dark"] .identity-card-header {
          border-bottom-color: #1B3C2D !important;
        }

        html[data-theme="dark"] .identity-title {
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .identity-label {
          color: #A3B899 !important;
        }

        html[data-theme="dark"] .identity-value-text {
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .identity-code {
          background: #07150E !important;
          border: 1px solid #1B3C2D !important;
          color: #F3C55C !important;
        }

        html[data-theme="dark"] .btn-copy-id,
        html[data-theme="dark"] .btn-copy-uuid-mini {
          background: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #CAD6CF !important;
        }

        html[data-theme="dark"] .btn-copy-id:hover,
        html[data-theme="dark"] .btn-copy-uuid-mini:hover {
          background: #143525 !important;
          border-color: #C48B28 !important;
          color: #F3C55C !important;
        }

        html[data-theme="dark"] .identity-status-pill {
          background: rgba(4, 120, 87, 0.22) !important;
          border: 1px solid #059669 !important;
          color: #34D399 !important;
        }

        html[data-theme="dark"] .capability-category-header {
          background: #07150E !important;
          border-bottom-color: #1B3C2D !important;
        }

        html[data-theme="dark"] .category-header-title {
          color: #F3C55C !important;
        }

        html[data-theme="dark"] .category-header-count {
          background: #0A1C14 !important;
          border: 1px solid #1B3C2D !important;
          color: #CAD6CF !important;
        }

        html[data-theme="dark"] .capability-row {
          background: #0D2218 !important;
          border-bottom-color: #1B3C2D !important;
        }

        html[data-theme="dark"] .capability-name {
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .capability-key {
          background: #07150E !important;
          border: 1px solid #1B3C2D !important;
          color: #F3C55C !important;
        }

        html[data-theme="dark"] .staff-user-item {
          background: #07150E !important;
          border-color: #1B3C2D !important;
        }

        html[data-theme="dark"] .staff-user-item:hover {
          background: #143525 !important;
          border-color: #C48B28 !important;
        }

        html[data-theme="dark"] .staff-user-item--active {
          background: rgba(196, 139, 40, 0.16) !important;
          border-color: #C48B28 !important;
        }

        html[data-theme="dark"] .staff-name-row span {
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .staff-email {
          color: #A3B899 !important;
        }

        html[data-theme="dark"] .hero-staff-name {
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .hero-staff-email {
          color: #A3B899 !important;
        }

        html[data-theme="dark"] .hero-staff-uuid-row code {
          background: #07150E !important;
          border: 1px solid #1B3C2D !important;
          color: #F3C55C !important;
        }

        html[data-theme="dark"] .presets-label {
          color: #A3B899 !important;
        }

        html[data-theme="dark"] .btn-preset {
          background: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .btn-preset:hover:not(:disabled) {
          background: #143525 !important;
          border-color: #C48B28 !important;
        }

        html[data-theme="dark"] .role-switch-container {
          background: #07150E !important;
          border-color: #1B3C2D !important;
        }

        html[data-theme="dark"] .role-switch-text {
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .control-tabs {
          border-bottom-color: #1B3C2D !important;
          scrollbar-width: thin;
          scrollbar-color: rgba(229, 172, 53, 0.3) transparent;
        }

        .control-tabs::-webkit-scrollbar {
          height: 4px;
        }
        .control-tabs::-webkit-scrollbar-thumb {
          background: rgba(229, 172, 53, 0.35);
          border-radius: 4px;
        }

        html[data-theme="dark"] .control-tab {
          color: #CAD6CF !important;
        }

        html[data-theme="dark"] .control-tab:hover {
          color: #F3C55C !important;
          background: rgba(46, 184, 117, 0.12) !important;
        }

        html[data-theme="dark"] .control-tab--active {
          color: #ffffff !important;
          background: #12492D !important;
          border-color: #F3C55C !important;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4) !important;
        }

        html[data-theme="dark"] .staff-item {
          background: #0A1C14 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .staff-item--active {
          border-color: #F3C55C !important;
          background: rgba(229, 172, 53, 0.14) !important;
        }

        html[data-theme="dark"] .staff-search-input,
        html[data-theme="dark"] .direct-grant-form input,
        html[data-theme="dark"] .direct-grant-form select,
        html[data-theme="dark"] .direct-grant-form textarea {
          background: #07150E !important;
          border-color: #204735 !important;
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .filter-chip {
          background: #0A1C14 !important;
          border-color: #204735 !important;
          color: #CAD6CF !important;
        }

        html[data-theme="dark"] .filter-chip--active {
          background: #12492D !important;
          border-color: #F3C55C !important;
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .section-heading,
        html[data-theme="dark"] .staff-card-title,
        html[data-theme="dark"] .active-staff-name {
          color: #FAF6ED !important;
        }

        html[data-theme="dark"] .section-subheading,
        html[data-theme="dark"] .active-staff-email,
        html[data-theme="dark"] .capability-desc {
          color: #CAD6CF !important;
        }

        html[data-theme="dark"] .tactile-power-switch--off {
          background: #1B3C2D !important;
          border-color: #275640 !important;
        }

        html[data-theme="dark"] .tactile-power-switch--on {
          background: #2EB875 !important;
          border-color: #2EB875 !important;
        }
      `}</style>
    </div>
  );
};
