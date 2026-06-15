import React, { createContext, useContext, useEffect, useReducer, useCallback } from 'react';
import { tokenStorage } from '@/src/lib/tokenStorage';
import { authEventEmitter } from '@/src/lib/apiClient';
import apiClient from '@/src/lib/apiClient';
import type { AuthState, AuthAction, AuthUser, AuthTokens } from '@/src/types/auth';

const initialState: AuthState = {
  user: null,
  tokens: null,
  isLoading: true,
  isAuthenticated: false,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'RESTORE':
    case 'LOGIN':
      return {
        ...state,
        user: action.user,
        tokens: action.tokens,
        isAuthenticated: true,
        isLoading: false,
      };
    case 'LOGOUT':
      return {
        ...initialState,
        isLoading: false,
      };
    case 'SET_LOADING':
      return { ...state, isLoading: action.value };
    case 'UPDATE_USER':
      return { ...state, user: action.user };
    default:
      return state;
  }
}

interface AuthContextType extends AuthState {
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Restore session on app boot
  useEffect(() => {
    async function restore() {
      try {
        const [access, refresh, user] = await Promise.all([
          tokenStorage.getAccess(),
          tokenStorage.getRefresh(),
          tokenStorage.getUser(),
        ]);

        if (access && refresh && user) {
          dispatch({
            type: 'RESTORE',
            user,
            tokens: { access, refresh },
          });
        } else {
          dispatch({ type: 'LOGOUT' });
        }
      } catch {
        dispatch({ type: 'LOGOUT' });
      }
    }

    restore();
  }, []);

  // Listen for forced logout from API interceptor
  useEffect(() => {
    const unsub = authEventEmitter.on('logout', () => {
      dispatch({ type: 'LOGOUT' });
    });
    return unsub;
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const { data: tokens } = await apiClient.post<AuthTokens>('/api/v1/auth/login/', {
      username,
      password,
    });

    await tokenStorage.setTokens(tokens.access, tokens.refresh);

    const { data: user } = await apiClient.get<AuthUser>('/api/v1/auth/me/');

    // Only employees can use the mobile app
    if (user.role !== 'employee') {
      await tokenStorage.clear();
      throw new Error('This app is for employees only. Use the admin panel instead.');
    }

    await tokenStorage.setUser(user);
    dispatch({ type: 'LOGIN', user, tokens });
  }, []);

  const logout = useCallback(async () => {
    try {
      const refresh = await tokenStorage.getRefresh();
      if (refresh) {
        await apiClient.post('/api/v1/auth/logout/', { refresh });
      }
    } catch {
      // Ignore logout API errors — clear locally regardless
    } finally {
      await tokenStorage.clear();
      dispatch({ type: 'LOGOUT' });
    }
  }, []);

  const updateUser = useCallback((user: AuthUser) => {
    dispatch({ type: 'UPDATE_USER', user });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
