/**
 * Auth Navigation & Safe Redirect Utilities
 *
 * Enforces safe internal-only redirection targets after Login and Registration.
 * Strictly prevents open-redirect vulnerabilities (e.g. //evil.com, https://attacker.com, javascript:).
 * Fully preserves path, query strings (e.g. Buy Now parameters), and hashes.
 */

/**
 * Validates whether a given destination URL is a safe internal relative path.
 *
 * Rules:
 * 1. Must be a non-empty string.
 * 2. Must start with a single '/' (not '//' or '/\').
 * 3. Must not contain protocol schemes (e.g. 'http:', 'https:', 'javascript:', 'data:').
 */
export function isSafeInternalRoute(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();

  // Must begin with a single forward slash
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return false;
  }

  // Must not contain scheme delimiter
  if (trimmed.includes('://')) {
    return false;
  }

  // Must not begin with dangerous protocols
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('/javascript:') || lower.startsWith('/data:') || lower.startsWith('/vbscript:')) {
    return false;
  }

  return true;
}

/**
 * Returns the sanitized internal redirect target, or fallback if invalid or unsafe.
 */
export function getSafeRedirectTarget(
  target: string | null | undefined,
  fallback = '/',
): string {
  if (isSafeInternalRoute(target)) {
    return target!.trim();
  }
  return fallback;
}

/**
 * Resolves the destination after authentication from search params (?redirect=...)
 * or from React Router's location.state ({ from: Location | string }).
 *
 * Rules:
 * - Admin/Super Admin logs in -> directly open /admin/finance by default.
 * - Regular user/Customer logs in -> open the home page (/) by default.
 * - If a regular user has an /admin or /permissions redirect target, ignore it and route to /.
 */
export function resolveAuthRedirect(
  locationSearch: string,
  locationState: unknown,
  fallbackOrRole?: string,
  userRole?: string,
): string {
  let fallback = '/';
  let role: string | undefined = undefined;

  if (fallbackOrRole && (fallbackOrRole === 'ADMIN' || fallbackOrRole === 'SUPER_ADMIN' || fallbackOrRole === 'USER')) {
    role = fallbackOrRole;
    fallback = role === 'ADMIN' || role === 'SUPER_ADMIN' ? '/admin/finance' : '/';
  } else {
    fallback = fallbackOrRole && fallbackOrRole.startsWith('/') ? fallbackOrRole : '/';
    role = userRole;
  }

  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
  const effectiveFallback = isAdmin ? '/admin/finance' : fallback;

  let target: string | null = null;

  // 1. Prioritize ?redirect= query param
  if (locationSearch) {
    const searchParams = new URLSearchParams(locationSearch);
    const redirectParam = searchParams.get('redirect');
    if (redirectParam && isSafeInternalRoute(redirectParam)) {
      target = redirectParam.trim();
    }
  }

  // 2. Inspect location.state.from
  if (!target) {
    const stateFrom = (locationState as { from?: { pathname?: string; search?: string; hash?: string } | string } | null)?.from;

    if (typeof stateFrom === 'string') {
      if (isSafeInternalRoute(stateFrom)) {
        target = stateFrom.trim();
      }
    } else if (stateFrom && typeof stateFrom === 'object') {
      const full = `${stateFrom.pathname || ''}${stateFrom.search || ''}${stateFrom.hash || ''}`;
      if (isSafeInternalRoute(full)) {
        target = full.trim();
      }
    }
  }

  // If no target, return effective fallback
  if (!target || target === '/login' || target === '/register') {
    return effectiveFallback;
  }

  // CRITICAL SECURITY & UX GUARD:
  // If user is a normal user (not verified admin), NEVER redirect them into /admin or /permissions!
  if (!isAdmin && (target.startsWith('/admin') || target.startsWith('/permissions'))) {
    return '/';
  }

  // If user IS an admin and destination was generic root or customer dashboard, send directly to /admin/finance
  if (isAdmin && (target === '/' || target === '/dashboard')) {
    return '/admin/finance';
  }

  return target;
}
