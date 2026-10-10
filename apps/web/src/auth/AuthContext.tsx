import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { PublicUser, PhoneOtpVerifyPayload } from '@vishkaraa/types';
import { authApi } from '../api/auth.api';
import { tokenStore } from '../api/client';

/**
 * Auth Context
 *
 * Central authentication state for the frontend.
 *
 * RESPONSIBILITIES:
 * - Track whether the user is authenticated
 * - Store the current user object (public, non-sensitive fields)
 * - Provide login/logout methods (email/pass, phone OTP, Google OAuth)
 * - Handle token persistence (in-memory only for access tokens)
 * - Silently refresh the access token on load (via httpOnly cookie)
 *
 * SECURITY:
 * - Access tokens are stored in memory ONLY (never in localStorage)
 * - Refresh tokens are handled as httpOnly cookies by the server
 * - User object stored here contains NO sensitive fields
 */

interface AuthState {
  user: PublicUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<PublicUser>;
  loginWithPhoneOtp: (payload: PhoneOtpVerifyPayload) => Promise<PublicUser>;
  loginWithGoogle: (idToken: string) => Promise<PublicUser>;
  logout: () => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) => Promise<PublicUser>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true, // Start loading while we check for existing session
  });

  const hasRestoredRef = useRef(false);

  /**
   * On mount: attempt to restore session smoothly.
   * If an active token already exists, verify via getProfile() first.
   * If expired or session flag present without token, attempt refreshToken().
   * If visitor is completely new (no token, no session flag), skip network call to avoid 401 in console.
   */
  useEffect(() => {
    if (!hasRestoredRef.current) {
      hasRestoredRef.current = true;
      const restoreSession = async (): Promise<void> => {
        const existingToken = tokenStore.get();
        const hasSessionFlag =
          typeof window !== 'undefined' && localStorage.getItem('sksa_has_session') === 'true';

        // Fast-path: completely unauthenticated visitor with no prior session
        if (!existingToken && !hasSessionFlag) {
          setState({ user: null, isAuthenticated: false, isLoading: false });
          return;
        }

        // 1. If we already hold an access token in tokenStore, try getProfile() directly first
        if (existingToken) {
          try {
            const profileResponse = await authApi.getProfile();
            setState({
              user: profileResponse.data,
              isAuthenticated: true,
              isLoading: false,
            });
            return;
          } catch {
            // Access token might be expired, fall through to refresh attempt
          }
        }

        // 2. If access token was expired or absent, attempt cookie-based silent refresh
        try {
          const response = await authApi.refreshToken();
          tokenStore.set(response.data.accessToken);
          try {
            localStorage.setItem('sksa_has_session', 'true');
          } catch {}
          const profileResponse = await authApi.getProfile();
          setState({
            user: profileResponse.data,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch {
          // No valid session
          tokenStore.clear();
          try {
            localStorage.removeItem('sksa_has_session');
          } catch {}
          setState({ user: null, isAuthenticated: false, isLoading: false });
        }
      };

      void restoreSession();
    }

    const handleSessionExpired = () => {
      tokenStore.clear();
      try {
        localStorage.removeItem('sksa_has_session');
      } catch {}
      setState({ user: null, isAuthenticated: false, isLoading: false });
    };

    window.addEventListener('vishkaraa:auth:expired', handleSessionExpired);
    return () => {
      window.removeEventListener('vishkaraa:auth:expired', handleSessionExpired);
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<PublicUser> => {
    const response = await authApi.login({ email, password });
    tokenStore.set(response.data.tokens.accessToken);
    try {
      localStorage.setItem('sksa_has_session', 'true');
    } catch {}
    setState({ user: response.data.user, isAuthenticated: true, isLoading: false });
    return response.data.user;
  }, []);

  const loginWithPhoneOtp = useCallback(async (payload: PhoneOtpVerifyPayload): Promise<PublicUser> => {
    const response = await authApi.verifyPhoneOtp(payload);
    tokenStore.set(response.data.tokens.accessToken);
    try {
      localStorage.setItem('sksa_has_session', 'true');
    } catch {}
    setState({ user: response.data.user, isAuthenticated: true, isLoading: false });
    return response.data.user;
  }, []);

  const loginWithGoogle = useCallback(async (idToken: string): Promise<PublicUser> => {
    const response = await authApi.loginWithGoogle(idToken);
    tokenStore.set(response.data.tokens.accessToken);
    try {
      localStorage.setItem('sksa_has_session', 'true');
    } catch {}
    setState({ user: response.data.user, isAuthenticated: true, isLoading: false });
    return response.data.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authApi.logout();
    } catch {
      // Ignore network errors on logout
    } finally {
      tokenStore.clear();
      try {
        localStorage.removeItem('sksa_has_session');
        sessionStorage.clear();
      } catch {}
      setState({ user: null, isAuthenticated: false, isLoading: false });
    }
  }, []);

  const register = useCallback(
    async (data: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
    }): Promise<PublicUser> => {
      const response = await authApi.register(data);
      tokenStore.set(response.data.tokens.accessToken);
      try {
        localStorage.setItem('sksa_has_session', 'true');
      } catch {}
      setState({ user: response.data.user, isAuthenticated: true, isLoading: false });
      return response.data.user;
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        loginWithPhoneOtp,
        loginWithGoogle,
        logout,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access the authentication context.
 * Must be used within an <AuthProvider>.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

