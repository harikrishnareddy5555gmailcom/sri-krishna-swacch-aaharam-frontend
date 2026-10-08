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
  fallback = '/dashboard',
): string {
  if (isSafeInternalRoute(target)) {
    return target!.trim();
  }
  return fallback;
}

/**
 * Resolves the destination after authentication from search params (?redirect=...)
 * or from React Router's location.state ({ from: Location | string }).
 */
export function resolveAuthRedirect(
  locationSearch: string,
  locationState: unknown,
  fallback = '/dashboard',
): string {
  // 1. Prioritize ?redirect= query param
  if (locationSearch) {
    const searchParams = new URLSearchParams(locationSearch);
    const redirectParam = searchParams.get('redirect');
    if (redirectParam && isSafeInternalRoute(redirectParam)) {
      return redirectParam.trim();
    }
  }

  // 2. Inspect location.state.from
  const stateFrom = (locationState as { from?: { pathname?: string; search?: string; hash?: string } | string } | null)?.from;

  if (typeof stateFrom === 'string') {
    if (isSafeInternalRoute(stateFrom)) {
      return stateFrom.trim();
    }
  } else if (stateFrom && typeof stateFrom === 'object') {
    const full = `${stateFrom.pathname || ''}${stateFrom.search || ''}${stateFrom.hash || ''}`;
    if (isSafeInternalRoute(full)) {
      return full.trim();
    }
  }

  return fallback;
}
