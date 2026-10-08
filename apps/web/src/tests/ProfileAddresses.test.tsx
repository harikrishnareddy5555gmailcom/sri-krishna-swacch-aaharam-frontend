import React from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext.js';
import { PermissionProvider } from '../permissions/PermissionContext.js';
import ProfilePage from '../pages/ProfilePage.js';
import { usersApi, type UserAddress, type UserProfile } from '../api/users.js';
import { AddressLabel, UserRole, UserStatus } from '@vishkaraa/types';

const mockUserProfile: UserProfile = {
  id: 'user-123',
  email: 'customer@vishkaraa.local',
  firstName: 'Priya',
  lastName: 'Sharma',
  role: UserRole.USER,
  status: UserStatus.ACTIVE,
  emailVerifiedAt: null,
  createdAt: '2026-09-01T00:00:00.000Z',
  updatedAt: '2026-09-01T00:00:00.000Z',
};

const mockAddress1: UserAddress = {
  id: 'addr-1',
  userId: 'user-123',
  label: AddressLabel.HOME,
  recipientName: 'Priya Sharma',
  phone: '9876543210',
  line1: '123 Lotus Blvd',
  line2: 'Apt 4B',
  landmark: 'Near Lake View',
  city: 'Bengaluru',
  state: 'Karnataka',
  postalCode: '560001',
  country: 'IN',
  isDefault: true,
  createdAt: new Date('2026-10-01T00:00:00.000Z'),
  updatedAt: new Date('2026-10-01T00:00:00.000Z'),
};

const mockAddress2: UserAddress = {
  id: 'addr-2',
  userId: 'user-123',
  label: AddressLabel.WORK,
  recipientName: 'Priya Work',
  phone: '9876543210',
  line1: '456 IT Expressway',
  line2: 'Tower B, 5th Floor',
  landmark: null,
  city: 'Bengaluru',
  state: 'Karnataka',
  postalCode: '560100',
  country: 'IN',
  isDefault: false,
  createdAt: new Date('2026-10-02T00:00:00.000Z'),
  updatedAt: new Date('2026-10-02T00:00:00.000Z'),
};

vi.mock('../api/client', () => ({
  apiClient: {
    get: vi.fn().mockImplementation((url: string) => {
      if (url === '/me/permissions') {
        return Promise.resolve({ data: { allowed: [], denied: [] } });
      }
      if (url === '/me/features') {
        return Promise.resolve({ data: [] });
      }
      return Promise.resolve({ data: {} });
    }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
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
        id: 'user-123',
        email: 'customer@vishkaraa.local',
        firstName: 'Priya',
        lastName: 'Sharma',
        role: 'USER',
        permissions: [],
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
  AddressLabel: {
    HOME: 'HOME',
    WORK: 'WORK',
    OTHER: 'OTHER',
  },
  usersApi: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
    getAddresses: vi.fn(),
    createAddress: vi.fn(),
    updateAddress: vi.fn(),
    deleteAddress: vi.fn(),
    setDefaultAddress: vi.fn(),
  },
}));

function renderProfilePage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <PermissionProvider>
          <ProfilePage />
        </PermissionProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Phase 20D.8.2B: Profile Saved Addresses Frontend Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usersApi.getProfile).mockResolvedValue({
      success: true,
      data: mockUserProfile,
    });
    vi.mocked(usersApi.getAddresses).mockResolvedValue({
      success: true,
      data: [mockAddress1, mockAddress2],
    });
  });

  it('loads and renders saved delivery addresses with badges and details', async () => {
    renderProfilePage();

    await waitFor(() => {
      expect(screen.getByText(/Saved Delivery Addresses/)).toBeInTheDocument();
    });

    expect(screen.getByText(/123 Lotus Blvd/)).toBeInTheDocument();
    expect(screen.getByText(/456 IT Expressway/)).toBeInTheDocument();
    expect(screen.getByText('Priya Sharma')).toBeInTheDocument();
    expect(screen.getByText('Priya Work')).toBeInTheDocument();

    // Check badges
    expect(screen.getByText('✓ Default')).toBeInTheDocument();
    expect(screen.getByText('🏠 Home')).toBeInTheDocument();
    expect(screen.getByText('🏢 Work')).toBeInTheDocument();
  });

  it('renders helpful empty state when no saved addresses exist', async () => {
    vi.mocked(usersApi.getAddresses).mockResolvedValueOnce({
      success: true,
      data: [],
    });

    renderProfilePage();

    await waitFor(() => {
      expect(screen.getByTestId('addresses-empty-state')).toBeInTheDocument();
    });

    expect(screen.getByText('No saved addresses yet')).toBeInTheDocument();
    expect(screen.getByText('Add your home or work address for seamless one-click checkout.')).toBeInTheDocument();
    expect(screen.getByTestId('btn-add-first-address')).toBeInTheDocument();
  });

  it('opens Add Address modal and submits valid new address', async () => {
    const newAddress: UserAddress = {
      id: 'addr-3',
      userId: 'user-123',
      label: AddressLabel.HOME,
      recipientName: 'Kavita Patel',
      phone: '9123456780',
      line1: '789 Heritage Road',
      line2: 'Flat 12',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      country: 'IN',
      isDefault: false,
      createdAt: new Date('2026-10-03T00:00:00.000Z'),
      updatedAt: new Date('2026-10-03T00:00:00.000Z'),
    };

    vi.mocked(usersApi.createAddress).mockResolvedValueOnce({
      success: true,
      data: newAddress,
    });
    vi.mocked(usersApi.getAddresses)
      .mockResolvedValueOnce({ success: true, data: [mockAddress1] })
      .mockResolvedValueOnce({ success: true, data: [mockAddress1, newAddress] });

    renderProfilePage();

    await waitFor(() => {
      expect(screen.getByTestId('btn-add-address')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('btn-add-address'));

    expect(screen.getByText('Add New Delivery Address')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('input-recipient-name'), { target: { value: 'Kavita Patel' } });
    fireEvent.change(screen.getByTestId('input-phone'), { target: { value: '9123456780' } });
    fireEvent.change(screen.getByTestId('input-line1'), { target: { value: '789 Heritage Road' } });
    fireEvent.change(screen.getByTestId('input-city'), { target: { value: 'Pune' } });
    fireEvent.change(screen.getByTestId('input-state'), { target: { value: 'Maharashtra' } });
    fireEvent.change(screen.getByTestId('input-postal-code'), { target: { value: '411001' } });

    fireEvent.click(screen.getByTestId('btn-submit-address'));

    await waitFor(() => {
      expect(usersApi.createAddress).toHaveBeenCalledWith(
        expect.objectContaining({
          recipientName: 'Kavita Patel',
          phone: '9123456780',
          line1: '789 Heritage Road',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          label: AddressLabel.HOME,
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByText('✓ Address added successfully')).toBeInTheDocument();
    });
  });

  it('validates required fields and shows field errors in modal', async () => {
    renderProfilePage();

    await waitFor(() => {
      expect(screen.getByTestId('btn-add-address')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('btn-add-address'));

    // Try submitting with empty fields
    fireEvent.click(screen.getByTestId('btn-submit-address'));

    expect(screen.getByText('Recipient name is required')).toBeInTheDocument();
    expect(screen.getByText('Phone number is required')).toBeInTheDocument();
    expect(screen.getByText('Address line 1 is required')).toBeInTheDocument();
    expect(screen.getByText('City is required')).toBeInTheDocument();
    expect(screen.getByText('State is required')).toBeInTheDocument();
    expect(screen.getByText('Postal / PIN code is required')).toBeInTheDocument();

    expect(usersApi.createAddress).not.toHaveBeenCalled();
  });

  it('opens Edit Address modal with prefilled data and updates address', async () => {
    const updatedAddress: UserAddress = {
      ...mockAddress2,
      recipientName: 'Priya S. Office',
      line1: '999 Tech Park North',
    };

    vi.mocked(usersApi.updateAddress).mockResolvedValueOnce({
      success: true,
      data: updatedAddress,
    });
    vi.mocked(usersApi.getAddresses)
      .mockResolvedValueOnce({ success: true, data: [mockAddress1, mockAddress2] })
      .mockResolvedValueOnce({ success: true, data: [mockAddress1, updatedAddress] });

    renderProfilePage();

    await waitFor(() => {
      expect(screen.getByTestId('btn-edit-address-addr-2')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('btn-edit-address-addr-2'));

    expect(screen.getByText('Edit Delivery Address')).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/recipient full name/i);
    expect(nameInput).toHaveValue('Priya Work');

    fireEvent.change(nameInput, { target: { value: 'Priya S. Office' } });
    fireEvent.click(screen.getByTestId('btn-submit-address'));

    await waitFor(() => {
      expect(usersApi.updateAddress).toHaveBeenCalledWith(
        'addr-2',
        expect.objectContaining({
          recipientName: 'Priya S. Office',
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByText('✓ Address updated successfully')).toBeInTheDocument();
    });
  });

  describe('Phase 20F.4: Accessible Address Deletion Confirmation', () => {
    it('opening the delete confirmation dialog does not call delete API and renders accessible dialog semantics and address preview', async () => {
      renderProfilePage();

      await waitFor(() => {
        expect(screen.getByTestId('btn-delete-address-addr-2')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('btn-delete-address-addr-2'));

      // Check dialog presence and accessibility
      const dialog = screen.getByRole('alertdialog');
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(screen.getByText('Delete Delivery Address')).toBeInTheDocument();

      // Check description and preview
      const description = screen.getByTestId('delete-address-description');
      expect(description).toBeInTheDocument();
      expect(description).toHaveTextContent(/cannot be undone/i);
      expect(dialog).toHaveAttribute('aria-describedby', 'delete-address-description');

      const preview = screen.getByTestId('delete-address-preview');
      expect(preview).toHaveTextContent('Priya Work');
      expect(preview).toHaveTextContent('456 IT Expressway');

      // Verify no API call made merely by opening
      expect(usersApi.deleteAddress).not.toHaveBeenCalled();
    });

    it('cancels deletion when user clicks Cancel without calling delete API', async () => {
      renderProfilePage();

      await waitFor(() => {
        expect(screen.getByTestId('btn-delete-address-addr-2')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('btn-delete-address-addr-2'));
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('btn-cancel-delete-address'));

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      });

      expect(usersApi.deleteAddress).not.toHaveBeenCalled();
      expect(within(screen.getByTestId('addresses-grid')).getByText('Priya Work')).toBeInTheDocument();
    });

    it('explicit confirmation calls the correct delete API exactly once and updates address list', async () => {
      vi.mocked(usersApi.deleteAddress).mockResolvedValueOnce({ success: true, data: { message: 'Address deleted' } });
      vi.mocked(usersApi.getAddresses)
        .mockResolvedValueOnce({ success: true, data: [mockAddress1, mockAddress2] })
        .mockResolvedValueOnce({ success: true, data: [mockAddress1] });

      renderProfilePage();

      await waitFor(() => {
        expect(screen.getByTestId('btn-delete-address-addr-2')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('btn-delete-address-addr-2'));
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('btn-confirm-delete-address'));

      await waitFor(() => {
        expect(usersApi.deleteAddress).toHaveBeenCalledTimes(1);
        expect(usersApi.deleteAddress).toHaveBeenCalledWith('addr-2');
      });

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(screen.getByText('✓ Delivery address deleted successfully')).toBeInTheDocument();
      });
    });

    it('prevents duplicate confirmation while delete request is pending', async () => {
      let resolveDelete: (val: unknown) => void;
      const pendingDeletePromise = new Promise((resolve) => {
        resolveDelete = resolve;
      });
      vi.mocked(usersApi.deleteAddress).mockReturnValueOnce(pendingDeletePromise as unknown as ReturnType<typeof usersApi.deleteAddress>);
      vi.mocked(usersApi.getAddresses)
        .mockResolvedValueOnce({ success: true, data: [mockAddress1, mockAddress2] })
        .mockResolvedValueOnce({ success: true, data: [mockAddress1] });

      renderProfilePage();

      await waitFor(() => {
        expect(screen.getByTestId('btn-delete-address-addr-2')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('btn-delete-address-addr-2'));
      const confirmBtn = screen.getByTestId('btn-confirm-delete-address');
      const cancelBtn = screen.getByTestId('btn-cancel-delete-address');

      fireEvent.click(confirmBtn);

      // Verify pending loading state and disabled buttons
      expect(confirmBtn).toHaveTextContent('Deleting address...');
      expect(confirmBtn).toBeDisabled();
      expect(cancelBtn).toBeDisabled();

      // Attempt second click while pending
      fireEvent.click(confirmBtn);
      expect(usersApi.deleteAddress).toHaveBeenCalledTimes(1);

      // Resolve the request
      resolveDelete!({ success: true, data: { message: 'Deleted' } });

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      });
    });

    it('failed deletion displays an understandable error in dialog and preserves the address', async () => {
      vi.mocked(usersApi.deleteAddress).mockRejectedValueOnce(new Error('Network error: Unable to reach server to delete address'));

      renderProfilePage();

      await waitFor(() => {
        expect(screen.getByTestId('btn-delete-address-addr-2')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('btn-delete-address-addr-2'));
      fireEvent.click(screen.getByTestId('btn-confirm-delete-address'));

      await waitFor(() => {
        expect(screen.getByTestId('delete-address-dialog-error')).toBeInTheDocument();
      });

      expect(screen.getByText('Network error: Unable to reach server to delete address')).toBeInTheDocument();
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      expect(within(screen.getByTestId('addresses-grid')).getByText('Priya Work')).toBeInTheDocument();
    });

    it('dismisses confirmation dialog on Escape key and restores focus to triggering delete button', async () => {
      renderProfilePage();

      await waitFor(() => {
        expect(screen.getByTestId('btn-delete-address-addr-2')).toBeInTheDocument();
      });

      const deleteBtn = screen.getByTestId('btn-delete-address-addr-2');
      deleteBtn.focus();
      expect(document.activeElement).toBe(deleteBtn);

      fireEvent.click(deleteBtn);
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();

      fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      });

      expect(usersApi.deleteAddress).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(deleteBtn);
    });
  });

  it('sets an address as default successfully', async () => {
    const updatedDefault: UserAddress = { ...mockAddress2, isDefault: true };
    const updatedOld: UserAddress = { ...mockAddress1, isDefault: false };

    vi.mocked(usersApi.setDefaultAddress).mockResolvedValueOnce({
      success: true,
      data: updatedDefault,
    });
    vi.mocked(usersApi.getAddresses)
      .mockResolvedValueOnce({ success: true, data: [mockAddress1, mockAddress2] })
      .mockResolvedValueOnce({ success: true, data: [updatedOld, updatedDefault] });

    renderProfilePage();

    await waitFor(() => {
      expect(screen.getByTestId('btn-set-default-addr-2')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('btn-set-default-addr-2'));

    await waitFor(() => {
      expect(usersApi.setDefaultAddress).toHaveBeenCalledWith('addr-2');
    });

    await waitFor(() => {
      expect(screen.getByText('✓ Default delivery address updated')).toBeInTheDocument();
    });
  });

  it('handles address fetch failure gracefully', async () => {
    vi.mocked(usersApi.getAddresses).mockRejectedValueOnce(new Error('Failed to load saved addresses'));

    renderProfilePage();

    await waitFor(() => {
      expect(screen.getByTestId('address-error-banner')).toBeInTheDocument();
    });
    expect(screen.getByText('Failed to load saved addresses')).toBeInTheDocument();
  });

  it('closes modal when Escape key is pressed', async () => {
    renderProfilePage();

    await waitFor(() => {
      expect(screen.getByTestId('btn-add-address')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('btn-add-address'));

    expect(screen.getByText('Add New Delivery Address')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByText('Add New Delivery Address')).not.toBeInTheDocument();
    });
  });
});
