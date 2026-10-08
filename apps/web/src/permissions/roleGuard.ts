import { UserRole, ROLE_HIERARCHY } from '@vishkaraa/types';

/**
 * Role Guard Utilities
 *
 * Frontend authorization helpers.
 *
 * CRITICAL REMINDER:
 * These are client-side convenience helpers ONLY.
 * They improve UX by hiding/showing UI elements.
 * They do NOT provide actual security.
 * The backend MUST enforce all authorization independently.
 *
 * Never trust the frontend to enforce security.
 */

/**
 * Check if a user's role meets or exceeds the required role.
 * Uses the role hierarchy to determine authority.
 *
 * Example:
 *   hasRequiredRole(UserRole.ADMIN, UserRole.USER) → true
 *   hasRequiredRole(UserRole.USER, UserRole.ADMIN) → false
 */
export function hasRequiredRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

/**
 * Check if the user is a Super Admin.
 */
export function isSuperAdmin(role: UserRole): boolean {
  return role === UserRole.SUPER_ADMIN;
}

/**
 * Check if the user is an Admin or above.
 */
export function isAdminOrAbove(role: UserRole): boolean {
  return hasRequiredRole(role, UserRole.ADMIN);
}
