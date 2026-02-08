/**
 * AuthContext — global authentication state management.
 *
 * Architecture: useReducer for predictable state transitions.
 * The provider wraps the entire app and exposes:
 *   - state: { user, isLoading, isAuthenticated }
 *   - actions: login, register, logout, refreshUser
 *
 * On app mount, attempts to restore session from AsyncStorage.
 */
import React, { createContext, useContext, useReducer, useEffect, useMemo } from 'react';
import { authAPI } from '../services/authAPI';
import * as tokenStorage from '../utils/tokenStorage';
import { extractErrorMessage } from '../services/apiClient';

// ─── State shape ─────────────────────────────────────────────────
const initialState = {
  user: null,
  isLoading: true, // true while restoring session
  isAuthenticated: false,
};

// ─── Action types ────────────────────────────────────────────────
const ACTIONS = {
  RESTORE_SESSION: 'RESTORE_SESSION',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGOUT: 'LOGOUT',
  SET_LOADING: 'SET_LOADING',
  UPDATE_USER: 'UPDATE_USER',
};

// ─── Reducer ─────────────────────────────────────────────────────
const authReducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.RESTORE_SESSION:
      return {
        ...state,
        user: action.payload,
        isAuthenticated: !!action.payload,
        isLoading: false,
      };
    case ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
      };
    case ACTIONS.LOGOUT:
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
      };
    case ACTIONS.SET_LOADING:
      return { ...state, isLoading: action.payload };
    case ACTIONS.UPDATE_USER:
      return { ...state, user: action.payload };
    default:
      return state;
  }
};

// ─── Context ─────────────────────────────────────────────────────
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Restore session on mount
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const userData = await tokenStorage.getUserData();
        const accessToken = await tokenStorage.getAccessToken();
        if (userData && accessToken) {
          dispatch({ type: ACTIONS.RESTORE_SESSION, payload: userData });
        } else {
          dispatch({ type: ACTIONS.RESTORE_SESSION, payload: null });
        }
      } catch {
        dispatch({ type: ACTIONS.RESTORE_SESSION, payload: null });
      }
    };
    restoreSession();
  }, []);

  const actions = useMemo(
    () => ({
      login: async (email, password) => {
        dispatch({ type: ACTIONS.SET_LOADING, payload: true });
        try {
          const { data } = await authAPI.login({ email, password });
          const { user, accessToken, refreshToken } = data.data;
          await tokenStorage.setTokens(accessToken, refreshToken);
          await tokenStorage.setUserData(user);
          dispatch({ type: ACTIONS.LOGIN_SUCCESS, payload: user });
          return { success: true };
        } catch (error) {
          dispatch({ type: ACTIONS.SET_LOADING, payload: false });
          return { success: false, message: extractErrorMessage(error) };
        }
      },

      register: async (name, email, password) => {
        dispatch({ type: ACTIONS.SET_LOADING, payload: true });
        try {
          const { data } = await authAPI.register({ name, email, password });
          const { user, accessToken, refreshToken } = data.data;
          await tokenStorage.setTokens(accessToken, refreshToken);
          await tokenStorage.setUserData(user);
          dispatch({ type: ACTIONS.LOGIN_SUCCESS, payload: user });
          return { success: true };
        } catch (error) {
          dispatch({ type: ACTIONS.SET_LOADING, payload: false });
          return { success: false, message: extractErrorMessage(error) };
        }
      },

      logout: async () => {
        try {
          const refreshToken = await tokenStorage.getRefreshToken();
          if (refreshToken) {
            await authAPI.logout(refreshToken).catch(() => {});
          }
        } finally {
          await tokenStorage.clearAll();
          dispatch({ type: ACTIONS.LOGOUT });
        }
      },

      refreshUser: async () => {
        try {
          const { data } = await authAPI.getMe();
          const user = data.data;
          await tokenStorage.setUserData(user);
          dispatch({ type: ACTIONS.UPDATE_USER, payload: user });
        } catch {
          // Silently fail — if token expired, interceptor handles refresh
        }
      },
    }),
    []
  );

  const contextValue = useMemo(
    () => ({ ...state, ...actions }),
    [state, actions]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
