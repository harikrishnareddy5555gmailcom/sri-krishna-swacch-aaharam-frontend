import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '@vishkaraa/types';
import { useAuth } from './AuthContext';
import { hasRequiredRole } from '../permissions/roleGuard';

interface ProtectedRouteProps {
  children: React.ReactNode;
  /**
   * If provided, the user must have at least this role to access the route.
   * If omitted, any authenticated user can access.
   */
  requiredRole?: UserRole;
  /** Where to redirect if not authenticated. Defaults to /login */
  redirectTo?: string;
}

/**
 * Route guard component.
 *
 * Usage:
 *   <ProtectedRoute>
 *     <Dashboard />
 *   </ProtectedRoute>
 *
 *   <ProtectedRoute requiredRole={UserRole.ADMIN}>
 *     <AdminPanel />
 *   </ProtectedRoute>
 *
 * IMPORTANT: This is a frontend convenience guard only.
 * The backend MUST independently enforce authorization.
 * Hiding a route does NOT make an action secure.
 */
export function ProtectedRoute({
  children,
  requiredRole,
  redirectTo = '/login',
}: ProtectedRouteProps): React.ReactElement {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    // Show nothing while checking session — prevents flash of redirect
    return <div aria-label="Loading authentication state..." />;
  }

  if (!isAuthenticated || !user) {
    const fullPath = `${location.pathname}${location.search}${location.hash}`;
    const targetUrl = redirectTo.includes('?')
      ? `${redirectTo}&redirect=${encodeURIComponent(fullPath)}`
      : `${redirectTo}?redirect=${encodeURIComponent(fullPath)}`;
    return <Navigate to={targetUrl} state={{ from: location }} replace />;
  }

  if (requiredRole && !hasRequiredRole(user.role, requiredRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
