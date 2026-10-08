import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { AdminShell } from './AdminShell.js';
import { useAuth } from '../auth/AuthContext.js';
import { UserRole } from '@vishkaraa/types';

/**
 * AdminLayout — Persistent layout wrapper for all administrative routes.
 *
 * Ensures all admin subroutes share a single, persistent AdminShell
 * without duplicating shell markup, nesting shells, or displaying
 * customer-facing headers or footers.
 *
 * Real eCommerce protection: Regular customers (USER) must NEVER enter Admin Layout.
 */
export function AdminLayout(): React.ReactElement {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div aria-label="Loading authentication state..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const isAdmin = user.role === UserRole.ADMIN || user.role === UserRole.SUPER_ADMIN;
  if (!isAdmin) {
    return <Navigate to="/unauthorized" replace />;
  }

  return (
    <AdminShell>
      <Outlet />
    </AdminShell>
  );
}

export default AdminLayout;
