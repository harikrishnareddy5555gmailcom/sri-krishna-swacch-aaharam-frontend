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
  login: (email: string, password: string) => Promise<void>;
  loginWithPhoneOtp: (payload: PhoneOtpVerifyPayload) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) => Promise<void>;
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
   * On mount: attempt to restore session via refresh token cookie.
   * If the user has a valid refresh token cookie, get a new access token.
   */
  useEffect(() => {
    if (!hasRestoredRef.current) {
      hasRestoredRef.current = true;
      const restoreSession = async (): Promise<void> => {
        try {
          const response = await authApi.refreshToken();
          tokenStore.set(response.data.accessToken);
          const profileResponse = await authApi.getProfile();
          setState({
            user: profileResponse.data,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch {
          // No valid session — this is normal for unauthenticated visitors
          setState({ user: null, isAuthenticated: false, isLoading: false });
        }
      };

      void restoreSession();
    }

    const handleSessionExpired = () => {
      tokenStore.clear();
      setState({ user: null, isAuthenticated: false, isLoading: false });
    };

    window.addEventListener('vishkaraa:auth:expired', handleSessionExpired);
    return () => {
      window.removeEventListener('vishkaraa:auth:expired', handleSessionExpired);
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<void> => {
    const response = await authApi.login({ email, password });
    tokenStore.set(response.data.tokens.accessToken);
    setState({ user: response.data.user, isAuthenticated: true, isLoading: false });
  }, []);

  const loginWithPhoneOtp = useCallback(async (payload: PhoneOtpVerifyPayload): Promise<void> => {
    const response = await authApi.verifyPhoneOtp(payload);
    tokenStore.set(response.data.tokens.accessToken);
    setState({ user: response.data.user, isAuthenticated: true, isLoading: false });
  }, []);

  const loginWithGoogle = useCallback(async (idToken: string): Promise<void> => {
    const response = await authApi.loginWithGoogle(idToken);
    tokenStore.set(response.data.tokens.accessToken);
    setState({ user: response.data.user, isAuthenticated: true, isLoading: false });
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authApi.logout();
    } finally {
      tokenStore.clear();
      setState({ user: null, isAuthenticated: false, isLoading: false });
    }
  }, []);

  const register = useCallback(
    async (data: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
    }): Promise<void> => {
      const response = await authApi.register(data);
      tokenStore.set(response.data.tokens.accessToken);
      setState({ user: response.data.user, isAuthenticated: true, isLoading: false });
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

