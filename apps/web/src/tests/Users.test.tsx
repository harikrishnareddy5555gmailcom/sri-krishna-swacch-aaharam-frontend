import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import ProfilePage from '../pages/ProfilePage.js';
import AdminUsersPage from '../pages/admin/AdminUsersPage.js';
import { usersApi, type UserProfile, type AdminUserDetail, type PaginatedUsersResponse } from '../api/users.js';
import { UserRole, UserStatus } from '@vishkaraa/types';

const mockUserProfile: UserProfile = {
  id: 'user-123',
  email: 'alice@example.com',
  firstName: 'Alice',
  lastName: 'Ander',
  role: UserRole.USER,
  status: UserStatus.ACTIVE,
  emailVerifiedAt: null,
  createdAt: '2026-09-01T00:00:00.000Z',
  updatedAt: '2026-09-01T00:00:00.000Z',
};

const mockAdminUser: UserProfile = {
  id: 'admin-456',
  email: 'admin@vishkaraa.local',
  firstName: 'Arthur',
  lastName: 'Admin',
  role: UserRole.ADMIN,
  status: UserStatus.ACTIVE,
  emailVerifiedAt: null,
  createdAt: '2026-09-01T00:00:00.000Z',
  updatedAt: '2026-09-01T00:00:00.000Z',
};

const mockSuperAdmin: UserProfile = {
  id: 'super-789',
  email: 'super@vishkaraa.local',
  firstName: 'Sybil',
  lastName: 'Super',
  role: UserRole.SUPER_ADMIN,
  status: UserStatus.ACTIVE,
  emailVerifiedAt: null,
  createdAt: '2026-09-01T00:00:00.000Z',
  updatedAt: '2026-09-01T00:00:00.000Z',
};

const mockPaginatedUsers: PaginatedUsersResponse = {
  users: [mockUserProfile, mockAdminUser, mockSuperAdmin],
  total: 3,
  page: 1,
  pageSize: 10,
  totalPages: 1,
};

const mockUserDetail: AdminUserDetail = {
  ...mockUserProfile,
  orderCount: 5,
};

const { mockState } = vi.hoisted(() => ({
  mockState: {
    allowedPermissions: ['USERS.VIEW', 'USERS.UPDATE'],
    featuresEnabled: [{ key: 'USER_MANAGEMENT', isEnabled: true }],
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
    patch: vi.fn().mockResolvedValue({ data: {} }),
  },
  tokenStore: {
    get: () => 'mock-token',
    set: vi.fn(),
    clear: vi.fn(),
  },
}));

vi.mock('../api/auth.api', () => ({
  authApi: {
    refreshToken: vi.fn().mockResolvedValue({
      success: true,
      data: { accessToken: 'mock-token', expiresIn: 3600 },
    }),
    getProfile: vi.fn().mockResolvedValue({
      success: true,
      data: {
        id: 'admin-456',
        email: 'admin@vishkaraa.local',
        firstName: 'Arthur',
        lastName: 'Admin',
        role: 'ADMIN',
        permissions: ['USERS.VIEW', 'USERS.UPDATE'],
      },
    }),
  },
}));

vi.mock('../api/notifications', () => ({
  notificationsApi: {
    getUnreadCount: vi.fn().mockResolvedValue({ success: true, data: { count: 0 } }),
  },
}));

vi.mock('../api/users', () => ({
  usersApi: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
    getAdminUsers: vi.fn(),
    getAdminUserDetail: vi.fn(),
    adminUpdateUser: vi.fn(),
    deactivateUser: vi.fn(),
    reactivateUser: vi.fn(),
    getAddresses: vi.fn().mockResolvedValue({ success: true, data: [] }),
    createAddress: vi.fn(),
    updateAddress: vi.fn(),
    deleteAddress: vi.fn(),
    setDefaultAddress: vi.fn(),
  },
}));

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <PermissionProvider>{ui}</PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Phase 17 Frontend: Customer & User Management UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usersApi.getAdminUsers).mockResolvedValue({
      success: true,
      data: mockPaginatedUsers,
    });
    vi.mocked(usersApi.getProfile).mockResolvedValue({
      success: true,
      data: mockUserProfile,
    });
    vi.mocked(usersApi.getAddresses).mockResolvedValue({
      success: true,
      data: [],
    });
  });

  // ===========================================================================
  // ProfilePage Tests
  // ===========================================================================
  describe('ProfilePage', () => {
    it('renders user profile details and summary cards', async () => {
      vi.mocked(usersApi.getProfile).mockResolvedValueOnce({
        success: true,
        data: mockUserProfile,
      });

      renderWithProviders(<ProfilePage />);

      expect(screen.getByTestId('profile-loading')).toBeDefined();

      await waitFor(() => {
        expect(screen.getByText('My Profile & Security')).toBeDefined();
        expect(screen.getByText('alice@example.com')).toBeDefined();
        expect(screen.getByDisplayValue('Alice')).toBeDefined();
        expect(screen.getByDisplayValue('Ander')).toBeDefined();
      });
    });

    it('submits updated profile information', async () => {
      vi.mocked(usersApi.getProfile).mockResolvedValueOnce({
        success: true,
        data: mockUserProfile,
      });
      vi.mocked(usersApi.updateProfile).mockResolvedValueOnce({
        success: true,
        data: { ...mockUserProfile, firstName: 'Alicia', lastName: 'Anderson' },
      });

      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByDisplayValue('Alice')).toBeDefined();
      });

      const firstNameInput = screen.getByTestId('input-first-name');
      fireEvent.change(firstNameInput, { target: { value: 'Alicia' } });

      const saveBtn = screen.getByTestId('btn-save-profile');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(usersApi.updateProfile).toHaveBeenCalledWith({
          firstName: 'Alicia',
          lastName: 'Ander',
        });
        expect(screen.getByTestId('profile-success-banner')).toBeDefined();
      });
    });

    it('validates password mismatch on password form', async () => {
      vi.mocked(usersApi.getProfile).mockResolvedValueOnce({
        success: true,
        data: mockUserProfile,
      });

      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByTestId('btn-change-password')).toBeDefined();
      });

      fireEvent.change(screen.getByTestId('input-current-password'), {
        target: { value: 'CurrentPass123!' },
      });
      fireEvent.change(screen.getByTestId('input-new-password'), {
        target: { value: 'NewSecurePass456!' },
      });
      fireEvent.change(screen.getByTestId('input-confirm-password'), {
        target: { value: 'DifferentPass789!' },
      });

      fireEvent.click(screen.getByTestId('btn-change-password'));

      await waitFor(() => {
        expect(screen.getByTestId('password-error-banner')).toBeDefined();
        expect(
          screen.getByText('New password and confirmation do not match'),
        ).toBeDefined();
      });
      expect(usersApi.changePassword).not.toHaveBeenCalled();
    });

    it('successfully changes password when inputs satisfy policy', async () => {
      vi.mocked(usersApi.getProfile).mockResolvedValueOnce({
        success: true,
        data: mockUserProfile,
      });
      vi.mocked(usersApi.changePassword).mockResolvedValueOnce({
        success: true,
        data: { message: 'Password changed successfully' },
      });

      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByTestId('btn-change-password')).toBeDefined();
      });

      fireEvent.change(screen.getByTestId('input-current-password'), {
        target: { value: 'CurrentPass123!' },
      });
      fireEvent.change(screen.getByTestId('input-new-password'), {
        target: { value: 'NewSecurePass456!' },
      });
      fireEvent.change(screen.getByTestId('input-confirm-password'), {
        target: { value: 'NewSecurePass456!' },
      });

      fireEvent.click(screen.getByTestId('btn-change-password'));

      await waitFor(() => {
        expect(usersApi.changePassword).toHaveBeenCalledWith({
          currentPassword: 'CurrentPass123!',
          newPassword: 'NewSecurePass456!',
        });
        expect(screen.getByTestId('password-success-banner')).toBeDefined();
      });
    });

    it('displays error banner when updateProfile API rejects', async () => {
      vi.mocked(usersApi.getProfile).mockResolvedValueOnce({
        success: true,
        data: mockUserProfile,
      });
      vi.mocked(usersApi.updateProfile).mockRejectedValueOnce(
        new Error('Failed to update profile: Name contains invalid characters'),
      );

      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByDisplayValue('Alice')).toBeDefined();
      });

      fireEvent.change(screen.getByTestId('input-first-name'), { target: { value: 'Alicia' } });
      fireEvent.click(screen.getByTestId('btn-save-profile'));

      await waitFor(() => {
        expect(screen.getByTestId('profile-error-banner')).toBeDefined();
        expect(
          screen.getByText('Failed to update profile: Name contains invalid characters'),
        ).toBeDefined();
      });
    });

    it('displays error banner when changePassword API rejects', async () => {
      vi.mocked(usersApi.getProfile).mockResolvedValueOnce({
        success: true,
        data: mockUserProfile,
      });
      vi.mocked(usersApi.changePassword).mockRejectedValueOnce(
        new Error('Current password is incorrect'),
      );

      renderWithProviders(<ProfilePage />);

      await waitFor(() => {
        expect(screen.getByTestId('btn-change-password')).toBeDefined();
      });

      fireEvent.change(screen.getByTestId('input-current-password'), {
        target: { value: 'WrongPass123!' },
      });
      fireEvent.change(screen.getByTestId('input-new-password'), {
        target: { value: 'NewSecurePass456!' },
      });
      fireEvent.change(screen.getByTestId('input-confirm-password'), {
        target: { value: 'NewSecurePass456!' },
      });

      fireEvent.click(screen.getByTestId('btn-change-password'));

      await waitFor(() => {
        expect(screen.getByTestId('password-error-banner')).toBeDefined();
        expect(screen.getByText('Current password is incorrect')).toBeDefined();
      });
    });
  });

  // ===========================================================================
  // AdminUsersPage Tests
  // ===========================================================================
  describe('AdminUsersPage', () => {
    it('renders admin users directory with search and table', async () => {
      renderWithProviders(<AdminUsersPage />);

      await waitFor(() => {
        expect(usersApi.getAdminUsers).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(screen.getByTestId('users-table')).toBeDefined();
      });

      expect(screen.getByTestId('admin-users-heading')).toBeDefined();
      expect(screen.getByTestId('input-search-users')).toBeDefined();
      expect(screen.getByText('alice@example.com')).toBeDefined();
      expect(screen.getByText('super@vishkaraa.local')).toBeDefined();
    });

    it('filters users directory on search submission', async () => {
      vi.mocked(usersApi.getAdminUsers).mockResolvedValueOnce({
        success: true,
        data: mockPaginatedUsers,
      });
      vi.mocked(usersApi.getAdminUsers).mockResolvedValueOnce({
        success: true,
        data: {
          users: [mockUserProfile],
          total: 1,
          page: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });

      renderWithProviders(<AdminUsersPage />);

      await waitFor(() => {
        expect(screen.getByTestId('input-search-users')).toBeDefined();
      });

      fireEvent.change(screen.getByTestId('input-search-users'), {
        target: { value: 'alice' },
      });
      fireEvent.click(screen.getByTestId('btn-search-users'));

      await waitFor(() => {
        expect(usersApi.getAdminUsers).toHaveBeenCalledWith(
          expect.objectContaining({ search: 'alice', page: 1 }),
        );
      });
    });

    it('opens and closes user inspection detail modal', async () => {
      vi.mocked(usersApi.getAdminUsers).mockResolvedValueOnce({
        success: true,
        data: mockPaginatedUsers,
      });
      vi.mocked(usersApi.getAdminUserDetail).mockResolvedValueOnce({
        success: true,
        data: mockUserDetail,
      });

      renderWithProviders(<AdminUsersPage />);

      await waitFor(() => {
        expect(screen.getByTestId(`btn-view-user-${mockUserProfile.id}`)).toBeDefined();
      });

      fireEvent.click(screen.getByTestId(`btn-view-user-${mockUserProfile.id}`));

      await waitFor(() => {
        expect(usersApi.getAdminUserDetail).toHaveBeenCalledWith(mockUserProfile.id);
        expect(screen.getByTestId('modal-user-detail')).toBeDefined();
        expect(screen.getByText('User Account Inspection')).toBeDefined();
        expect(screen.getByText('5')).toBeDefined(); // Order count
      });

      fireEvent.click(screen.getByTestId('btn-close-detail'));

      await waitFor(() => {
        expect(screen.queryByTestId('modal-user-detail')).toBeNull();
      });
    });

    it('opens deactivate modal, inputs reason, and deactivates account', async () => {
      vi.mocked(usersApi.getAdminUsers).mockResolvedValue({
        success: true,
        data: mockPaginatedUsers,
      });
      vi.mocked(usersApi.deactivateUser).mockResolvedValueOnce({
        success: true,
        data: { ...mockUserProfile, status: UserStatus.SUSPENDED },
      });

      renderWithProviders(<AdminUsersPage />);

      await waitFor(() => {
        expect(
          screen.getByTestId(`btn-deactivate-user-${mockUserProfile.id}`),
        ).toBeDefined();
      });

      fireEvent.click(
        screen.getByTestId(`btn-deactivate-user-${mockUserProfile.id}`),
      );

      await waitFor(() => {
        expect(screen.getByTestId('modal-deactivate-confirm')).toBeDefined();
      });

      fireEvent.change(screen.getByTestId('input-deactivate-reason'), {
        target: { value: 'Suspicious login pattern detected' },
      });

      fireEvent.click(screen.getByTestId('btn-confirm-deactivate'));

      await waitFor(() => {
        expect(usersApi.deactivateUser).toHaveBeenCalledWith(
          mockUserProfile.id,
          'Suspicious login pattern detected',
        );
        expect(screen.getByTestId('users-success-banner')).toBeDefined();
      });
    });

    it('renders empty state when no users are returned', async () => {
      vi.mocked(usersApi.getAdminUsers).mockResolvedValueOnce({
        success: true,
        data: {
          users: [],
          total: 0,
          page: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });

      renderWithProviders(<AdminUsersPage />);

      await waitFor(() => {
        expect(screen.getByTestId('users-empty-state')).toBeDefined();
        expect(
          screen.getByText('No users found matching your criteria.'),
        ).toBeDefined();
      });
    });
  });
});
