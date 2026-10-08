import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.js';
import { usersApi, type UserProfile, type UserAddress } from '../api/users.js';
import { Header, Footer, AddressCard, AddressFormModal, Modal } from '../components/index.js';
import { UserRole, UserStatus } from '@vishkaraa/types';
import { ArtisanalShieldIcon, ArtisanalScrollsIcon, ArtisanalFoliageCorner } from '../components/ArtisanalIcons.js';

export default function ProfilePage(): React.ReactElement {
  const { user: authUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Profile form state
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState<boolean>(false);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [isChangingPassword, setIsChangingPassword] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Saved addresses state (Phase 20D.8.2B & 20F.4)
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState<boolean>(true);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [addressSuccess, setAddressSuccess] = useState<string | null>(null);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState<boolean>(false);
  const [addressToEdit, setAddressToEdit] = useState<UserAddress | null>(null);
  const [isAddressActionLoading, setIsAddressActionLoading] = useState<boolean>(false);

  // Address deletion confirmation dialog state (Phase 20F.4)
  const [addressToDelete, setAddressToDelete] = useState<UserAddress | null>(null);
  const [isDeletingAddress, setIsDeletingAddress] = useState<boolean>(false);
  const [deleteDialogError, setDeleteDialogError] = useState<string | null>(null);
  const deleteTriggerRef = useRef<HTMLElement | null>(null);
  const isDeletingRef = useRef<boolean>(false);
  const cancelDeleteBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    void loadProfile();
    void loadAddresses();
  }, []);

  const loadAddresses = async () => {
    try {
      setIsLoadingAddresses(true);
      setAddressError(null);
      const res = await usersApi.getAddresses();
      setAddresses(res.data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load addresses';
      setAddressError(msg);
    } finally {
      setIsLoadingAddresses(false);
    }
  };

  const handleSetDefaultAddress = async (addr: UserAddress) => {
    try {
      setIsAddressActionLoading(true);
      setAddressError(null);
      setAddressSuccess(null);
      await usersApi.setDefaultAddress(addr.id);
      setAddressSuccess('✓ Default delivery address updated');
      await loadAddresses();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to set default address';
      setAddressError(msg);
    } finally {
      setIsAddressActionLoading(false);
    }
  };

  const handleRequestDeleteAddress = (addr: UserAddress, triggerEl?: HTMLElement) => {
    deleteTriggerRef.current = triggerEl || document.getElementById(`btn-delete-address-${addr.id}`);
    setAddressToDelete(addr);
    setDeleteDialogError(null);
  };

  const handleCloseDeleteDialog = () => {
    if (!isDeletingAddress) {
      setAddressToDelete(null);
      setDeleteDialogError(null);
    }
  };

  const handleConfirmDeleteAddress = async (addr: UserAddress) => {
    if (isDeletingRef.current) return;
    isDeletingRef.current = true;
    setIsDeletingAddress(true);
    setDeleteDialogError(null);

    try {
      await usersApi.deleteAddress(addr.id);
      setAddressToDelete(null);
      setAddressSuccess('✓ Delivery address deleted successfully');
      await loadAddresses();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete address';
      setDeleteDialogError(msg);
    } finally {
      setIsDeletingAddress(false);
      isDeletingRef.current = false;
    }
  };

  const handleAddAddress = () => {
    setAddressToEdit(null);
    setIsAddressModalOpen(true);
  };

  const handleEditAddress = (addr: UserAddress) => {
    setAddressToEdit(addr);
    setIsAddressModalOpen(true);
  };

  const handleAddressSaved = async () => {
    setAddressSuccess(addressToEdit ? '✓ Address updated successfully' : '✓ Address added successfully');
    await loadAddresses();
  };


  const loadProfile = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await usersApi.getProfile();
      if (res.data) {
        setProfile(res.data);
        setFirstName(res.data.firstName);
        setLastName(res.data.lastName);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load profile';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsUpdatingProfile(true);
      setError(null);
      setSuccessMessage(null);

      const res = await usersApi.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });

      if (res.data) {
        setProfile(res.data);
        setSuccessMessage('Profile updated successfully');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile';
      setError(msg);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long');
      return;
    }

    if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPasswordError('Password must contain at least one uppercase letter, one lowercase letter, and one number');
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError('New password must be different from current password');
      return;
    }

    try {
      setIsChangingPassword(true);
      const res = await usersApi.changePassword({
        currentPassword,
        newPassword,
      });

      setPasswordSuccess(res.data?.message || 'Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to change password';
      setPasswordError(msg);
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#FAF8F4' }}>
        <Header />
        <main
          id="profile-page"
          data-testid="profile-loading"
          style={{
            flex: 1,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
            backgroundColor: '#FAF8F4',
          }}
        >
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div style={{ width: '40px', height: '40px', border: '3px solid #E8DFD1', borderTop: '3px solid #073327', borderRadius: '50%', margin: '0 auto 1rem', animation: 'spin 1s linear infinite' }} />
            <p style={{ color: '#5C6E66', fontSize: '1rem', fontWeight: 500 }}>Loading user profile...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#FAF8F4' }}>
      <Header />
      <main
        id="profile-page"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '2.5rem 1.5rem',
          fontFamily: 'var(--font-family-sans, system-ui, sans-serif)',
          backgroundColor: '#FAF8F4',
          width: '100%',
          maxWidth: '100vw',
          overflowX: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        <style>{`
          @media (max-width: 640px) {
            #profile-page {
              padding: 1.25rem 0.75rem 2.5rem !important;
            }
          }
        `}</style>
        <div style={{ maxWidth: '760px', width: '100%', boxSizing: 'border-box' }}>
        {/* Navigation & Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem',
          }}
        >
          <Link
            to="/dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 1rem',
              borderRadius: '9999px',
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #E8DFD1',
              color: '#073327',
              textDecoration: 'none',
              fontSize: '0.85rem',
              fontWeight: 600,
              boxShadow: '0 2px 8px rgba(7, 51, 39, 0.04)',
              transition: 'all 0.2s ease',
            }}
          >
            ← Back to Dashboard
          </Link>
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#C48B28' }}>
            Account &amp; Security Settings
          </span>
          <h1
            id="profile-heading"
            style={{ fontSize: 'clamp(1.75rem, 3vw, 2.25rem)', fontWeight: 700, color: '#073327', marginTop: '0.35rem', marginBottom: '0.4rem', fontFamily: 'serif' }}
          >
            My Profile &amp; Security
          </h1>
          <p style={{ color: '#5C6E66', fontSize: '0.9rem', margin: 0 }}>
            Manage your personal details, credentials, and account settings
          </p>
        </div>

        {/* Global Notifications */}
        {error && (
          <div
            data-testid="profile-error-banner"
            style={{
              padding: '0.875rem 1.25rem',
              backgroundColor: '#FFF5F5',
              color: '#C53030',
              borderRadius: '12px',
              fontSize: '0.875rem',
              marginBottom: '1.5rem',
              border: '1.5px solid #FED7D7',
              boxShadow: '0 2px 8px rgba(197, 48, 48, 0.08)',
            }}
          >
            {error}
          </div>
        )}

        {successMessage && (
          <div
            data-testid="profile-success-banner"
            style={{
              padding: '0.875rem 1.25rem',
              backgroundColor: '#F0FDF4',
              color: '#166534',
              borderRadius: '12px',
              fontSize: '0.875rem',
              marginBottom: '1.5rem',
              border: '1.5px solid #BBF7D0',
              boxShadow: '0 2px 8px rgba(22, 101, 52, 0.08)',
            }}
          >
            {successMessage}
          </div>
        )}

        {/* Account Details Card */}
        <section
          style={{
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '20px',
            border: '1.5px solid #E8DFD1',
            padding: '1.75rem',
            marginBottom: '1.75rem',
            boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
          }}
        >
          <ArtisanalFoliageCorner size={48} color="#073327" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
            <ArtisanalShieldIcon size={22} color="#073327" />
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#073327', margin: 0, fontFamily: 'serif' }}>
              Account Summary
            </h2>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1.25rem',
              fontSize: '0.875rem',
            }}
          >
            <div style={{ background: '#FFFFFF', padding: '1rem', borderRadius: '14px', border: '1px solid #F0EAE1' }}>
              <span style={{ color: '#7A8C82', display: 'block', fontSize: '0.8rem', fontWeight: 500, marginBottom: '0.35rem' }}>Email Address</span>
              <strong style={{ color: '#073327', wordBreak: 'break-all' }}>{profile?.email || authUser?.email}</strong>
            </div>
            <div style={{ background: '#FFFFFF', padding: '1rem', borderRadius: '14px', border: '1px solid #F0EAE1' }}>
              <span style={{ color: '#7A8C82', display: 'block', fontSize: '0.8rem', fontWeight: 500, marginBottom: '0.35rem' }}>Role</span>
              <span
                style={{
                  display: 'inline-block',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  backgroundColor: profile?.role === UserRole.SUPER_ADMIN ? 'rgba(196, 139, 40, 0.15)' : profile?.role === UserRole.ADMIN ? 'rgba(7, 51, 39, 0.1)' : '#F3F4F6',
                  color: profile?.role === UserRole.SUPER_ADMIN ? '#8E6014' : profile?.role === UserRole.ADMIN ? '#073327' : '#374151',
                  border: profile?.role === UserRole.SUPER_ADMIN ? '1px solid rgba(196, 139, 40, 0.3)' : profile?.role === UserRole.ADMIN ? '1px solid rgba(7, 51, 39, 0.2)' : '1px solid #E5E7EB',
                }}
              >
                {profile?.role || authUser?.role}
              </span>
            </div>
            <div style={{ background: '#FFFFFF', padding: '1rem', borderRadius: '14px', border: '1px solid #F0EAE1' }}>
              <span style={{ color: '#7A8C82', display: 'block', fontSize: '0.8rem', fontWeight: 500, marginBottom: '0.35rem' }}>Account Status</span>
              <span
                style={{
                  display: 'inline-block',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  backgroundColor: profile?.status === UserStatus.ACTIVE ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                  color: profile?.status === UserStatus.ACTIVE ? '#047857' : '#B91C1C',
                  border: profile?.status === UserStatus.ACTIVE ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(239, 68, 68, 0.25)',
                }}
              >
                {profile?.status || 'ACTIVE'}
              </span>
            </div>
            <div style={{ background: '#FFFFFF', padding: '1rem', borderRadius: '14px', border: '1px solid #F0EAE1' }}>
              <span style={{ color: '#7A8C82', display: 'block', fontSize: '0.8rem', fontWeight: 500, marginBottom: '0.35rem' }}>Member Since</span>
              <strong style={{ color: '#073327' }}>
                {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : 'N/A'}
              </strong>
            </div>
          </div>
        </section>

        {/* Edit Personal Information Form */}
        <section
          style={{
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '20px',
            border: '1.5px solid #E8DFD1',
            padding: '1.75rem',
            marginBottom: '1.75rem',
            boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
            <ArtisanalScrollsIcon size={22} color="#073327" />
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#073327', margin: 0, fontFamily: 'serif' }}>
              Personal Information
            </h2>
          </div>
          <form onSubmit={(e) => { void handleUpdateProfile(e); }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <label
                  htmlFor="first-name"
                  style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#073327', marginBottom: '0.4rem' }}
                >
                  First Name
                </label>
                <input
                  id="first-name"
                  data-testid="input-first-name"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem 0.85rem',
                    border: '1.5px solid #E8DFD1',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    backgroundColor: '#FFFDF9',
                    color: '#111827',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              </div>
              <div>
                <label
                  htmlFor="last-name"
                  style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#073327', marginBottom: '0.4rem' }}
                >
                  Last Name
                </label>
                <input
                  id="last-name"
                  data-testid="input-last-name"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem 0.85rem',
                    border: '1.5px solid #E8DFD1',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    backgroundColor: '#FFFDF9',
                    color: '#111827',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              data-testid="btn-save-profile"
              disabled={isUpdatingProfile}
              style={{
                minHeight: '44px',
                padding: '0.65rem 1.75rem',
                background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                color: '#FFFDF9',
                border: '1.5px solid rgba(196, 139, 40, 0.4)',
                borderRadius: '9999px',
                fontSize: '0.875rem',
                fontWeight: 700,
                cursor: isUpdatingProfile ? 'not-allowed' : 'pointer',
                opacity: isUpdatingProfile ? 0.7 : 1,
                boxShadow: '0 4px 14px rgba(7, 51, 39, 0.16)',
                transition: 'all 0.2s ease',
              }}
            >
              {isUpdatingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </section>

        {/* Saved Addresses Section (Phase 20D.8.2B) */}
        <section
          id="saved-addresses-section"
          data-testid="saved-addresses-section"
          style={{
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '20px',
            border: '1.5px solid #E8DFD1',
            padding: '1.75rem',
            marginBottom: '1.75rem',
            boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#073327', margin: '0 0 0.35rem 0', fontFamily: 'serif' }}>
                📍 Saved Delivery Addresses
              </h2>
              <p style={{ color: '#5C6E66', fontSize: '0.85rem', margin: 0 }}>
                Manage your delivery destinations for quick and easy checkout
              </p>
            </div>
            <button
              type="button"
              data-testid="btn-add-address"
              onClick={handleAddAddress}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                minHeight: '44px',
                padding: '0.55rem 1.25rem',
                background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                color: '#FFFDF9',
                border: '1.5px solid rgba(196, 139, 40, 0.35)',
                borderRadius: '9999px',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(7, 51, 39, 0.12)',
                transition: 'all 0.2s ease',
              }}
            >
              <span>+</span> Add New Address
            </button>
          </div>

          {addressError && (
            <div
              data-testid="address-error-banner"
              style={{
                padding: '0.75rem 1.25rem',
                backgroundColor: '#FFF5F5',
                color: '#C53030',
                borderRadius: '12px',
                fontSize: '0.8125rem',
                marginBottom: '1rem',
                border: '1.5px solid #FED7D7',
              }}
            >
              {addressError}
            </div>
          )}

          {addressSuccess && (
            <div
              data-testid="address-success-banner"
              style={{
                padding: '0.75rem 1.25rem',
                backgroundColor: '#F0FDF4',
                color: '#166534',
                borderRadius: '12px',
                fontSize: '0.8125rem',
                marginBottom: '1rem',
                border: '1.5px solid #BBF7D0',
              }}
            >
              {addressSuccess}
            </div>
          )}

          {isLoadingAddresses ? (
            <div data-testid="addresses-loading" style={{ padding: '2.5rem 0', textAlign: 'center', color: '#5C6E66', fontSize: '0.875rem' }}>
              <div style={{ width: '30px', height: '30px', border: '2.5px solid #E8DFD1', borderTop: '2.5px solid #073327', borderRadius: '50%', margin: '0 auto 0.75rem', animation: 'spin 1s linear infinite' }} />
              Loading your saved addresses...
            </div>
          ) : addresses.length === 0 ? (
            <div
              data-testid="addresses-empty-state"
              style={{
                textAlign: 'center',
                padding: '2.5rem 1.5rem',
                backgroundColor: '#FFFDF9',
                borderRadius: '16px',
                border: '1.5px dashed #D4C9BA',
              }}
            >
              <div style={{ fontSize: '2.25rem', marginBottom: '0.5rem' }}>📍</div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#073327', margin: '0 0 0.35rem 0', fontFamily: 'serif' }}>
                No saved addresses yet
              </h3>
              <p style={{ color: '#5C6E66', fontSize: '0.875rem', margin: '0 0 1.25rem 0' }}>
                Add your home or work address for seamless one-click checkout.
              </p>
              <button
                type="button"
                data-testid="btn-add-first-address"
                onClick={handleAddAddress}
                style={{
                  minHeight: '44px',
                  padding: '0.65rem 1.5rem',
                  background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                  color: '#FFFDF9',
                  border: '1.5px solid rgba(196, 139, 40, 0.4)',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(7, 51, 39, 0.12)',
                }}
              >
                + Add Your First Address
              </button>
            </div>
          ) : (
            <div
              data-testid="addresses-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
                gap: '1rem',
              }}
            >
              {addresses.map((addr) => (
                <AddressCard
                  key={addr.id}
                  address={addr}
                  onEdit={handleEditAddress}
                  onDelete={(addressToDel, triggerEl) => {
                    handleRequestDeleteAddress(addressToDel, triggerEl);
                  }}
                  onSetDefault={(addrToSet) => {
                    void handleSetDefaultAddress(addrToSet);
                  }}
                  isActionLoading={isAddressActionLoading}
                />
              ))}
            </div>
          )}
        </section>

        {/* Change Password Form */}
        <section
          id="password"
          style={{
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%)',
            borderRadius: '20px',
            border: '1.5px solid #E8DFD1',
            padding: '1.75rem',
            marginBottom: '1.75rem',
            boxShadow: '0 8px 24px rgba(7, 51, 39, 0.05)',
          }}
        >
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#073327', margin: '0 0 0.35rem 0', fontFamily: 'serif' }}>
            Change Password
          </h2>
          <p style={{ color: '#5C6E66', fontSize: '0.85rem', margin: '0 0 1.25rem 0' }}>
            Must be at least 8 characters with at least one uppercase letter, one lowercase letter, and one number.
          </p>

          {passwordError && (
            <div
              data-testid="password-error-banner"
              style={{
                padding: '0.75rem 1.25rem',
                backgroundColor: '#FFF5F5',
                color: '#C53030',
                borderRadius: '12px',
                fontSize: '0.8125rem',
                marginBottom: '1rem',
                border: '1.5px solid #FED7D7',
              }}
            >
              {passwordError}
            </div>
          )}

          {passwordSuccess && (
            <div
              data-testid="password-success-banner"
              style={{
                padding: '0.75rem 1.25rem',
                backgroundColor: '#F0FDF4',
                color: '#166534',
                borderRadius: '12px',
                fontSize: '0.8125rem',
                marginBottom: '1rem',
                border: '1.5px solid #BBF7D0',
              }}
            >
              {passwordSuccess}
            </div>
          )}

          <form onSubmit={(e) => { void handleChangePassword(e); }}>
            <div style={{ marginBottom: '1.25rem' }}>
              <label
                htmlFor="current-password"
                style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#073327', marginBottom: '0.4rem' }}
              >
                Current Password
              </label>
              <input
                id="current-password"
                data-testid="input-current-password"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.85rem',
                  border: '1.5px solid #E8DFD1',
                  borderRadius: '12px',
                  fontSize: '0.875rem',
                  backgroundColor: '#FFFDF9',
                  color: '#111827',
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <label
                  htmlFor="new-password"
                  style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#073327', marginBottom: '0.4rem' }}
                >
                  New Password
                </label>
                <input
                  id="new-password"
                  data-testid="input-new-password"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem 0.85rem',
                    border: '1.5px solid #E8DFD1',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    backgroundColor: '#FFFDF9',
                    color: '#111827',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              </div>
              <div>
                <label
                  htmlFor="confirm-password"
                  style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#073327', marginBottom: '0.4rem' }}
                >
                  Confirm New Password
                </label>
                <input
                  id="confirm-password"
                  data-testid="input-confirm-password"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem 0.85rem',
                    border: '1.5px solid #E8DFD1',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    backgroundColor: '#FFFDF9',
                    color: '#111827',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              data-testid="btn-change-password"
              disabled={isChangingPassword}
              style={{
                minHeight: '44px',
                padding: '0.65rem 1.75rem',
                background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                color: '#FFFDF9',
                border: '1.5px solid rgba(196, 139, 40, 0.4)',
                borderRadius: '9999px',
                fontSize: '0.875rem',
                fontWeight: 700,
                cursor: isChangingPassword ? 'not-allowed' : 'pointer',
                opacity: isChangingPassword ? 0.7 : 1,
                boxShadow: '0 4px 14px rgba(7, 51, 39, 0.16)',
                transition: 'all 0.2s ease',
              }}
            >
              {isChangingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </section>

        {/* Address Form Modal (Phase 20D.8.2B) */}
        <AddressFormModal
          isOpen={isAddressModalOpen}
          onClose={() => setIsAddressModalOpen(false)}
          onSuccess={() => {
            void handleAddressSaved();
          }}
          addressToEdit={addressToEdit}
        />

        {/* Delete Address Confirmation Dialog (Phase 20F.4) */}
        <Modal
          isOpen={Boolean(addressToDelete)}
          onClose={handleCloseDeleteDialog}
          title="Delete Delivery Address"
          role="alertdialog"
          ariaDescribedBy="delete-address-description"
          initialFocusRef={cancelDeleteBtnRef}
          triggerRef={deleteTriggerRef}
          preventEscapeClose={isDeletingAddress}
          maxWidth="480px"
          footer={
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', width: '100%' }}>
              <button
                type="button"
                id="btn-cancel-delete-address"
                data-testid="btn-cancel-delete-address"
                ref={cancelDeleteBtnRef}
                disabled={isDeletingAddress}
                onClick={handleCloseDeleteDialog}
                style={{
                  minHeight: '44px',
                  padding: '0.625rem 1.25rem',
                  backgroundColor: '#FFFDF9',
                  color: '#5C6E66',
                  border: '1.5px solid #E8DFD1',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  cursor: isDeletingAddress ? 'not-allowed' : 'pointer',
                  opacity: isDeletingAddress ? 0.6 : 1,
                  transition: 'all 0.2s ease',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                id="btn-confirm-delete-address"
                data-testid="btn-confirm-delete-address"
                disabled={isDeletingAddress}
                onClick={() => {
                  if (addressToDelete) {
                    void handleConfirmDeleteAddress(addressToDelete);
                  }
                }}
                style={{
                  minHeight: '44px',
                  padding: '0.625rem 1.25rem',
                  backgroundColor: '#DC2626',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  cursor: isDeletingAddress ? 'not-allowed' : 'pointer',
                  opacity: isDeletingAddress ? 0.7 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 2px 8px rgba(220, 38, 38, 0.25)',
                }}
              >
                {isDeletingAddress ? 'Deleting address...' : 'Delete address'}
              </button>
            </div>
          }
        >
          {addressToDelete && (
            <div data-testid="delete-address-modal-content">
              {deleteDialogError && (
                <div
                  id="delete-address-dialog-error"
                  data-testid="delete-address-dialog-error"
                  role="alert"
                  style={{
                    padding: '0.75rem 1rem',
                    backgroundColor: '#FFF5F5',
                    color: '#C53030',
                    borderRadius: '12px',
                    fontSize: '0.8125rem',
                    marginBottom: '1rem',
                    border: '1.5px solid #FED7D7',
                  }}
                >
                  {deleteDialogError}
                </div>
              )}

              <p
                id="delete-address-description"
                data-testid="delete-address-description"
                style={{
                  color: '#5C6E66',
                  fontSize: '0.875rem',
                  margin: '0 0 1rem 0',
                  lineHeight: 1.5,
                }}
              >
                Are you sure you want to delete this saved delivery address? This action cannot be undone and you will need to re-enter the address if you wish to use it in the future.
              </p>

              <div
                id="delete-address-preview"
                data-testid="delete-address-preview"
                style={{
                  backgroundColor: '#FFFDF9',
                  border: '1.5px solid #E8DFD1',
                  borderRadius: '14px',
                  padding: '0.875rem 1rem',
                  fontSize: '0.875rem',
                  color: '#073327',
                  lineHeight: 1.4,
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span>{addressToDelete.recipientName}</span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      padding: '0.125rem 0.5rem',
                      borderRadius: '9999px',
                      backgroundColor: '#e5e7eb',
                      color: '#374151',
                    }}
                  >
                    {addressToDelete.label || 'Saved Address'}
                  </span>
                </div>
                <div style={{ color: '#4b5563', fontSize: '0.8125rem' }}>
                  {addressToDelete.line1 || (addressToDelete as unknown as { addressLine1?: string }).addressLine1}
                  {(addressToDelete.line2 || (addressToDelete as unknown as { addressLine2?: string }).addressLine2)
                    ? `, ${addressToDelete.line2 || (addressToDelete as unknown as { addressLine2?: string }).addressLine2}`
                    : ''}
                </div>
                <div style={{ color: '#6b7280', fontSize: '0.8125rem' }}>
                  {addressToDelete.city}, {addressToDelete.state} {addressToDelete.postalCode}
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </main>

    <style>{`
      [data-theme='dark'] #profile-page,
      [data-theme='dark'] #profile-page-wrapper {
        background-color: var(--color-bg, #07150E) !important;
      }

      [data-theme='dark'] #profile-page h1,
      [data-theme='dark'] #profile-page h2,
      [data-theme='dark'] #profile-page h3 {
        color: #FAF6ED !important;
      }

      [data-theme='dark'] #profile-page p {
        color: #A3B899 !important;
      }

      [data-theme='dark'] #profile-page > div > div,
      [data-theme='dark'] #profile-page section {
        background: #0D2218 !important;
        border-color: #1B3C2D !important;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35) !important;
      }

      [data-theme='dark'] #profile-page label {
        color: #CAD6CF !important;
      }

      [data-theme='dark'] #profile-page input {
        background-color: #0A1C14 !important;
        border-color: #204735 !important;
        color: #FAF6ED !important;
      }

      [data-theme='dark'] #profile-page button:not([type="submit"]):not([style*="linear-gradient"]):not([style*="#dc2626"]) {
        background-color: #0A1C14 !important;
        border-color: #1B3C2D !important;
        color: #FAF6ED !important;
      }
    `}</style>

    <Footer />
  </div>
  );
}

