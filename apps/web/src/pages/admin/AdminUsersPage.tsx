import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.js';
import { usePermissions } from '../../permissions/PermissionContext.js';
import {
  usersApi,
  type UserProfile,
  type AdminUserDetail,
} from '../../api/users.js';
import { Permissions, UserRole, UserStatus } from '@vishkaraa/types';
import { ArtisanalFoliageCorner } from '../../components/ArtisanalIcons.js';

export default function AdminUsersPage(): React.ReactElement {
  const { user: currentActor } = useAuth();
  const { can } = usePermissions();

  const canUpdate = can(Permissions.USERS_UPDATE);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Detail Modal State
  const [selectedUser, setSelectedUser] = useState<AdminUserDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);

  // Deactivate Modal State
  const [deactivatingUser, setDeactivatingUser] = useState<UserProfile | null>(null);
  const [deactivateReason, setDeactivateReason] = useState<string>('');
  const [isProcessingAction, setIsProcessingAction] = useState<boolean>(false);

  // Reactivate Modal State
  const [reactivatingUser, setReactivatingUser] = useState<UserProfile | null>(null);
  const [reactivateReason, setReactivateReason] = useState<string>('');

  const fetchUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const params: {
        page: number;
        pageSize: number;
        search?: string;
        role?: UserRole;
        status?: UserStatus;
      } = { page, pageSize };

      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.role = roleFilter as UserRole;
      if (statusFilter) params.status = statusFilter as UserStatus;

      const res = await usersApi.getAdminUsers(params);
      if (res.data) {
        setUsers(res.data.users);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load user directory';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, search, roleFilter, statusFilter]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    void fetchUsers();
  };

  const handleClearFilters = () => {
    setSearch('');
    setRoleFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const handleOpenDetail = async (userId: string) => {
    try {
      setIsLoadingDetail(true);
      setError(null);
      const res = await usersApi.getAdminUserDetail(userId);
      if (res.data) {
        setSelectedUser(res.data);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load user details';
      setError(msg);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivatingUser) return;
    if (!deactivateReason.trim()) {
      setError('A reason is required to deactivate an account.');
      return;
    }

    try {
      setIsProcessingAction(true);
      setError(null);
      await usersApi.deactivateUser(deactivatingUser.id, deactivateReason.trim());
      setSuccessMessage(`Account for ${deactivatingUser.email} has been deactivated.`);
      setDeactivatingUser(null);
      setDeactivateReason('');
      void fetchUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Deactivation failed';
      setError(msg);
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleConfirmReactivate = async () => {
    if (!reactivatingUser) return;

    try {
      setIsProcessingAction(true);
      setError(null);
      await usersApi.reactivateUser(reactivatingUser.id, reactivateReason.trim());
      setSuccessMessage(`Account for ${reactivatingUser.email} has been reactivated.`);
      setReactivatingUser(null);
      setReactivateReason('');
      void fetchUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Reactivation failed';
      setError(msg);
    } finally {
      setIsProcessingAction(false);
    }
  };

  return (
    <main
      id="admin-users-page"
      style={{
        minHeight: '85vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: 'clamp(1rem, 3vw, 2.5rem) clamp(0.75rem, 3vw, 1.5rem)',
        fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
        backgroundColor: '#FAF8F4',
        boxSizing: 'border-box',
        width: '100%',
        overflowX: 'hidden',
      }}
    >
      <div style={{ maxWidth: '1100px', width: '100%' }}>
        {/* Navigation Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem',
          }}
        >
          <Link
            to="/admin"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 1rem',
              backgroundColor: '#FFFFFF',
              color: '#073327',
              border: '1px solid #E8DFD1',
              borderRadius: '9999px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.875rem',
              boxShadow: '0 2px 6px rgba(7, 51, 39, 0.04)',
            }}
          >
            ← Back to Admin Dashboard
          </Link>
        </div>

        {/* Title */}
        <div style={{ marginBottom: '2rem' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: 'rgba(7, 51, 39, 0.08)',
              color: '#073327',
              padding: '0.3rem 0.85rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '0.5rem',
            }}
          >
            👥 Directory &amp; Accounts
          </div>
          <h1
            id="admin-users-heading"
            data-testid="admin-users-heading"
            style={{
              fontSize: '1.875rem',
              fontWeight: 800,
              color: '#073327',
              margin: 0,
              fontFamily: "'Playfair Display', Georgia, serif",
              letterSpacing: '-0.02em',
            }}
          >
            User &amp; Customer Management
          </h1>
          <p style={{ color: '#667085', fontSize: '0.875rem', marginTop: '0.35rem' }}>
            View, inspect, and manage platform user accounts and lifecycle status
          </p>
        </div>

        {/* Feedback Banners */}
        {error && (
          <div
            data-testid="users-error-banner"
            style={{
              padding: '1rem 1.25rem',
              backgroundColor: '#FEF2F2',
              color: '#991B1B',
              borderRadius: '16px',
              fontSize: '0.875rem',
              marginBottom: '1.5rem',
              border: '1px solid #FECACA',
            }}
          >
            {error}
          </div>
        )}

        {successMessage && (
          <div
            data-testid="users-success-banner"
            style={{
              padding: '1rem 1.25rem',
              backgroundColor: '#F4F8F5',
              color: '#073327',
              borderRadius: '16px',
              fontSize: '0.875rem',
              marginBottom: '1.5rem',
              border: '1px solid #A7F3D0',
              fontWeight: 600,
            }}
          >
            {successMessage}
          </div>
        )}

        {/* Filters and Search Bar */}
        <div
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '20px',
            border: '1px solid #E8DFD1',
            padding: '1.25rem 1.5rem',
            marginBottom: '1.75rem',
            boxShadow: '0 4px 16px rgba(7, 51, 39, 0.03)',
          }}
        >
          <form
            onSubmit={handleSearchSubmit}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              alignItems: 'center',
            }}
          >
            <div style={{ flex: '1 1 240px' }}>
              <input
                id="search-users-input"
                data-testid="input-search-users"
                type="text"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 1.25rem',
                  border: '1px solid #E8DFD1',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  boxSizing: 'border-box',
                  backgroundColor: '#FFFFFF',
                  color: '#1F2937',
                  minHeight: '44px',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ minWidth: 'min(140px, 45%)', flex: '1' }}>
              <select
                id="role-filter-select"
                data-testid="select-role-filter"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
                style={{
                  width: '100%',
                  padding: '0.625rem 1.25rem',
                  border: '1px solid #E8DFD1',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  backgroundColor: '#FFFFFF',
                  color: '#1F2937',
                  minHeight: '44px',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="">All Roles</option>
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              </select>
            </div>

            <div style={{ minWidth: 'min(150px, 45%)', flex: '1' }}>
              <select
                id="status-filter-select"
                data-testid="select-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                style={{
                  width: '100%',
                  padding: '0.625rem 1.25rem',
                  border: '1px solid #E8DFD1',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  backgroundColor: '#FFFFFF',
                  color: '#1F2937',
                  minHeight: '44px',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
                <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
              </select>
            </div>

            <button
              type="submit"
              data-testid="btn-search-users"
              style={{
                padding: '0.625rem 1.35rem',
                backgroundColor: '#073327',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '9999px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                minHeight: '44px',
                boxShadow: '0 2px 8px rgba(7, 51, 39, 0.15)',
              }}
            >
              Search
            </button>

            {(search || roleFilter || statusFilter) && (
              <button
                type="button"
                data-testid="btn-clear-filters"
                onClick={handleClearFilters}
                style={{
                  padding: '0.625rem 1.15rem',
                  backgroundColor: '#FAF8F4',
                  color: '#073327',
                  border: '1px solid #E8DFD1',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  minHeight: '44px',
                  fontWeight: 600,
                }}
              >
                Clear
              </button>
            )}
          </form>
        </div>

        {/* User Table */}
        <div
          style={{
            position: 'relative',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '24px',
            border: '1px solid #E8DFD1',
            overflow: 'hidden',
            boxShadow: '0 4px 24px rgba(7, 51, 39, 0.04)',
            marginBottom: '1.75rem',
          }}
        >
          <ArtisanalFoliageCorner size={32} opacity={0.3} />

          {isLoading ? (
            <div data-testid="users-loading" style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: '#667085' }}>
              <div
                style={{
                  display: 'inline-block',
                  width: '2.25rem',
                  height: '2.25rem',
                  border: '3px solid #E8DFD1',
                  borderTopColor: '#073327',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                }}
              />
              <p style={{ marginTop: '0.85rem', fontSize: '0.875rem', fontWeight: 500, color: '#073327' }}>Loading user directory...</p>
            </div>
          ) : users.length === 0 ? (
            <div data-testid="users-empty-state" style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: '#667085' }}>
              <div style={{ fontSize: '2.25rem', marginBottom: '0.75rem' }}>👥</div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#073327', margin: 0, fontFamily: "'Playfair Display', Georgia, serif" }}>
                No users found
              </h3>
              <p style={{ fontSize: '0.875rem', marginTop: '0.35rem', color: '#667085' }}>
                No users found matching your criteria.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table
                data-testid="users-table"
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  textAlign: 'left',
                  fontSize: '0.875rem',
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: '#FAF8F4', borderBottom: '1px solid #E8DFD1' }}>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327' }}>User</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327' }}>Role</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327' }}>Status</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327' }}>Joined</th>
                    <th style={{ padding: '0.875rem 1.25rem', fontWeight: 700, color: '#073327', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isTargetSuperAdmin = u.role === UserRole.SUPER_ADMIN;
                    const isCurrentActorAdmin = currentActor?.role === UserRole.ADMIN;
                    const isSelf = currentActor?.id === u.id;
                    const canDeactivate = canUpdate && !isSelf && !(isCurrentActorAdmin && isTargetSuperAdmin);
                    const canReactivate = canUpdate && !(isCurrentActorAdmin && isTargetSuperAdmin);

                    return (
                      <tr
                        key={u.id}
                        data-testid={`user-row-${u.id}`}
                        style={{ borderBottom: '1px solid #E8DFD1', transition: 'background-color 0.15s ease' }}
                      >
                        <td style={{ padding: '0.875rem 1.25rem' }}>
                          <div style={{ fontWeight: 700, color: '#073327' }}>
                            {u.firstName} {u.lastName}
                          </div>
                          <div style={{ fontSize: '0.8125rem', color: '#667085' }}>{u.email}</div>
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.25rem 0.65rem',
                              borderRadius: '9999px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              backgroundColor:
                                u.role === UserRole.SUPER_ADMIN
                                  ? 'rgba(196, 139, 40, 0.15)'
                                  : u.role === UserRole.ADMIN
                                  ? 'rgba(7, 51, 39, 0.1)'
                                  : '#FAF8F4',
                              color:
                                u.role === UserRole.SUPER_ADMIN
                                  ? '#92400e'
                                  : u.role === UserRole.ADMIN
                                  ? '#073327'
                                  : '#4B5563',
                              border:
                                u.role === UserRole.SUPER_ADMIN
                                  ? '1px solid rgba(196, 139, 40, 0.3)'
                                  : u.role === UserRole.ADMIN
                                  ? '1px solid rgba(7, 51, 39, 0.2)'
                                  : '1px solid #E8DFD1',
                            }}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.25rem 0.65rem',
                              borderRadius: '9999px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              backgroundColor:
                                u.status === UserStatus.ACTIVE
                                  ? '#F4F8F5'
                                  : u.status === UserStatus.SUSPENDED
                                  ? '#FEF2F2'
                                  : '#FFFBEB',
                              color:
                                u.status === UserStatus.ACTIVE
                                  ? '#073327'
                                  : u.status === UserStatus.SUSPENDED
                                  ? '#991B1B'
                                  : '#92400E',
                              border:
                                u.status === UserStatus.ACTIVE
                                  ? '1px solid #A7F3D0'
                                  : u.status === UserStatus.SUSPENDED
                                  ? '1px solid #FECACA'
                                  : '1px solid #FDE68A',
                            }}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', color: '#667085' }}>
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '0.875rem 1.25rem', textAlign: 'right' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <button
                              data-testid={`btn-view-user-${u.id}`}
                              onClick={() => { void handleOpenDetail(u.id); }}
                              style={{
                                padding: '0.4rem 0.85rem',
                                backgroundColor: '#FAF8F4',
                                border: '1px solid #E8DFD1',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                color: '#073327',
                                cursor: 'pointer',
                                minHeight: '32px',
                              }}
                            >
                              Details
                            </button>

                            {u.status === UserStatus.ACTIVE && canDeactivate && (
                              <button
                                data-testid={`btn-deactivate-user-${u.id}`}
                                onClick={() => {
                                  setDeactivatingUser(u);
                                  setDeactivateReason('');
                                }}
                                style={{
                                  padding: '0.4rem 0.85rem',
                                  backgroundColor: '#FEF2F2',
                                  color: '#991B1B',
                                  border: '1px solid #FECACA',
                                  borderRadius: '9999px',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  minHeight: '32px',
                                }}
                              >
                                Deactivate
                              </button>
                            )}

                            {u.status === UserStatus.SUSPENDED && canReactivate && (
                              <button
                                data-testid={`btn-reactivate-user-${u.id}`}
                                onClick={() => {
                                  setReactivatingUser(u);
                                  setReactivateReason('');
                                }}
                                style={{
                                  padding: '0.4rem 0.85rem',
                                  backgroundColor: '#F4F8F5',
                                  color: '#073327',
                                  border: '1px solid #A7F3D0',
                                  borderRadius: '9999px',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  minHeight: '32px',
                                }}
                              >
                                Reactivate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination Bar */}
        <div
          data-testid="pagination-users"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.875rem',
            color: '#667085',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            Showing {users.length} of {total} registered users
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              data-testid="btn-prev-page"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{
                padding: '0.5rem 1rem',
                border: '1px solid #E8DFD1',
                borderRadius: '9999px',
                backgroundColor: page <= 1 ? '#FAF8F4' : '#FFFFFF',
                color: page <= 1 ? '#A0AEC0' : '#073327',
                cursor: page <= 1 ? 'not-allowed' : 'pointer',
                opacity: page <= 1 ? 0.6 : 1,
                fontWeight: 600,
                minHeight: '38px',
              }}
            >
              Previous
            </button>
            <span style={{ fontWeight: 600, color: '#073327', padding: '0 0.5rem' }}>
              Page {page} of {totalPages}
            </span>
            <button
              data-testid="btn-next-page"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{
                padding: '0.5rem 1rem',
                border: '1px solid #E8DFD1',
                borderRadius: '9999px',
                backgroundColor: page >= totalPages ? '#FAF8F4' : '#FFFFFF',
                color: page >= totalPages ? '#A0AEC0' : '#073327',
                cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                opacity: page >= totalPages ? 0.6 : 1,
                fontWeight: 600,
                minHeight: '38px',
              }}
            >
              Next
            </button>
          </div>
        </div>

        {/* User Detail Modal */}
        {selectedUser && (
          <div
            data-testid="modal-user-detail"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(7, 51, 39, 0.45)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
              zIndex: 50,
            }}
          >
            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                borderRadius: '24px',
                border: '1px solid #E8DFD1',
                maxWidth: '550px',
                width: '100%',
                padding: '2rem',
                boxShadow: '0 20px 40px rgba(7, 51, 39, 0.15)',
              }}
            >
              <ArtisanalFoliageCorner size={28} opacity={0.35} />

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.25rem',
                  borderBottom: '1px solid #E8DFD1',
                  paddingBottom: '0.75rem',
                }}
              >
                <h3
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    color: '#073327',
                    margin: 0,
                    fontFamily: "'Playfair Display', Georgia, serif",
                  }}
                >
                  User Account Inspection
                </h3>
                <button
                  data-testid="btn-close-detail"
                  onClick={() => setSelectedUser(null)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    fontSize: '1.25rem',
                    cursor: 'pointer',
                    color: '#667085',
                  }}
                >
                  ✕
                </button>
              </div>

              {isLoadingDetail ? (
                <p style={{ color: '#667085' }}>Loading details...</p>
              ) : (
                <div style={{ fontSize: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div>
                    <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>USER ID</span>
                    <code style={{ color: '#073327', wordBreak: 'break-all', backgroundColor: '#FAF8F4', padding: '0.2rem 0.4rem', borderRadius: '4px', border: '1px solid #E8DFD1' }}>{selectedUser.id}</code>
                  </div>
                  <div>
                    <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>FULL NAME</span>
                    <strong style={{ color: '#073327', fontSize: '1rem' }}>
                      {selectedUser.firstName} {selectedUser.lastName}
                    </strong>
                  </div>
                  <div>
                    <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>EMAIL</span>
                    <span style={{ color: '#1F2937' }}>{selectedUser.email}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>ROLE</span>
                      <strong style={{ color: '#073327' }}>{selectedUser.role}</strong>
                    </div>
                    <div>
                      <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>STATUS</span>
                      <strong style={{ color: selectedUser.status === UserStatus.ACTIVE ? '#073327' : '#DC2626' }}>
                        {selectedUser.status}
                      </strong>
                    </div>
                  </div>
                  <div>
                    <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>TOTAL ORDERS</span>
                    <strong style={{ color: '#073327' }}>{selectedUser.orderCount}</strong>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>JOINED</span>
                      <span style={{ color: '#667085' }}>
                        {new Date(selectedUser.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span style={{ color: '#667085', display: 'block', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.04em' }}>LAST UPDATED</span>
                      <span style={{ color: '#667085' }}>
                        {new Date(selectedUser.updatedAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div style={{ marginTop: '1.75rem', textAlign: 'right' }}>
                <button
                  onClick={() => setSelectedUser(null)}
                  style={{
                    padding: '0.55rem 1.25rem',
                    backgroundColor: '#FAF8F4',
                    border: '1px solid #E8DFD1',
                    borderRadius: '9999px',
                    fontSize: '0.875rem',
                    color: '#073327',
                    fontWeight: 600,
                    cursor: 'pointer',
                    minHeight: '38px',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Deactivate Account Confirmation Modal */}
        {deactivatingUser && (
          <div
            data-testid="modal-deactivate-confirm"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(7, 51, 39, 0.45)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
              zIndex: 50,
            }}
          >
            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                borderRadius: '24px',
                border: '1px solid #E8DFD1',
                maxWidth: '480px',
                width: '100%',
                padding: '2rem',
                boxShadow: '0 20px 40px rgba(7, 51, 39, 0.15)',
              }}
            >
              <ArtisanalFoliageCorner size={28} opacity={0.35} />

              <h3
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: '#991B1B',
                  margin: '0 0 0.5rem 0',
                  fontFamily: "'Playfair Display', Georgia, serif",
                }}
              >
                Deactivate Account: {deactivatingUser.email}
              </h3>
              <p style={{ color: '#4B5563', fontSize: '0.875rem', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                Deactivating this user will suspend access immediately and terminate all active sessions.
              </p>

              <div style={{ marginBottom: '1.25rem' }}>
                <label
                  htmlFor="deactivate-reason-input"
                  style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#073327', marginBottom: '0.35rem' }}
                >
                  Reason for deactivation (required for audit logging):
                </label>
                <textarea
                  id="deactivate-reason-input"
                  data-testid="input-deactivate-reason"
                  rows={3}
                  value={deactivateReason}
                  onChange={(e) => setDeactivateReason(e.target.value)}
                  placeholder="e.g. Account security alert or user requested suspension..."
                  style={{
                    width: '100%',
                    padding: '0.625rem 0.85rem',
                    border: '1px solid #E8DFD1',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box',
                    backgroundColor: '#FFFFFF',
                    color: '#1F2937',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  data-testid="btn-cancel-deactivate"
                  disabled={isProcessingAction}
                  onClick={() => setDeactivatingUser(null)}
                  style={{
                    padding: '0.625rem 1.25rem',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8DFD1',
                    borderRadius: '9999px',
                    fontSize: '0.875rem',
                    color: '#073327',
                    fontWeight: 600,
                    cursor: 'pointer',
                    minHeight: '40px',
                  }}
                >
                  Cancel
                </button>
                <button
                  data-testid="btn-confirm-deactivate"
                  disabled={isProcessingAction || !deactivateReason.trim()}
                  onClick={() => { void handleConfirmDeactivate(); }}
                  style={{
                    padding: '0.625rem 1.25rem',
                    backgroundColor: '#991B1B',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '9999px',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: isProcessingAction || !deactivateReason.trim() ? 'not-allowed' : 'pointer',
                    opacity: isProcessingAction || !deactivateReason.trim() ? 0.6 : 1,
                    minHeight: '40px',
                    boxShadow: '0 2px 8px rgba(153, 27, 27, 0.25)',
                  }}
                >
                  {isProcessingAction ? 'Deactivating...' : 'Confirm Deactivation'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reactivate Account Confirmation Modal */}
        {reactivatingUser && (
          <div
            data-testid="modal-reactivate-confirm"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(7, 51, 39, 0.45)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
              zIndex: 50,
            }}
          >
            <div
              style={{
                position: 'relative',
                background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
                borderRadius: '24px',
                border: '1px solid #E8DFD1',
                maxWidth: '480px',
                width: '100%',
                padding: '2rem',
                boxShadow: '0 20px 40px rgba(7, 51, 39, 0.15)',
              }}
            >
              <ArtisanalFoliageCorner size={28} opacity={0.35} />

              <h3
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: '#073327',
                  margin: '0 0 0.5rem 0',
                  fontFamily: "'Playfair Display', Georgia, serif",
                }}
              >
                Reactivate Account: {reactivatingUser.email}
              </h3>
              <p style={{ color: '#4B5563', fontSize: '0.875rem', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                Reactivating this user will restore account access immediately.
              </p>

              <div style={{ marginBottom: '1.25rem' }}>
                <label
                  htmlFor="reactivate-reason-input"
                  style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#073327', marginBottom: '0.35rem' }}
                >
                  Reason for reactivation (optional):
                </label>
                <textarea
                  id="reactivate-reason-input"
                  data-testid="input-reactivate-reason"
                  rows={2}
                  value={reactivateReason}
                  onChange={(e) => setReactivateReason(e.target.value)}
                  placeholder="e.g. Identity re-verified..."
                  style={{
                    width: '100%',
                    padding: '0.625rem 0.85rem',
                    border: '1px solid #E8DFD1',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box',
                    backgroundColor: '#FFFFFF',
                    color: '#1F2937',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  data-testid="btn-cancel-reactivate"
                  disabled={isProcessingAction}
                  onClick={() => setReactivatingUser(null)}
                  style={{
                    padding: '0.625rem 1.25rem',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8DFD1',
                    borderRadius: '9999px',
                    fontSize: '0.875rem',
                    color: '#073327',
                    fontWeight: 600,
                    cursor: 'pointer',
                    minHeight: '40px',
                  }}
                >
                  Cancel
                </button>
                <button
                  data-testid="btn-confirm-reactivate"
                  disabled={isProcessingAction}
                  onClick={() => { void handleConfirmReactivate(); }}
                  style={{
                    padding: '0.625rem 1.25rem',
                    backgroundColor: '#073327',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '9999px',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: isProcessingAction ? 'not-allowed' : 'pointer',
                    opacity: isProcessingAction ? 0.6 : 1,
                    minHeight: '40px',
                    boxShadow: '0 2px 8px rgba(7, 51, 39, 0.2)',
                  }}
                >
                  {isProcessingAction ? 'Reactivating...' : 'Confirm Reactivation'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @media (max-width: 640px) {
          #admin-users-page, main {
            padding: 0.75rem 0.5rem !important;
          }
          [data-testid="users-table"] th,
          [data-testid="users-table"] td {
            padding: 0.65rem 0.75rem !important;
          }
          button[data-testid^="btn-view-user-"],
          button[data-testid^="btn-deactivate-user-"] {
            min-height: 40px !important;
            padding: 0.45rem 0.85rem !important;
          }
          #search-users-input,
          #role-filter-select,
          #status-filter-select {
            min-height: 48px !important;
          }
        }
      `}</style>
    </main>
  );
}
