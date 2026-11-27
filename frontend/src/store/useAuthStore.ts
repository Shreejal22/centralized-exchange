import { create } from 'zustand';
import { parseJwt } from '@/api/auth';

export interface UserInfo {
  id: number;
  name: string;
  email?: string;
}

interface AuthState {
  isAuthenticated: boolean;
  userId: number | null;
  user: UserInfo | null;
  token: string | null;
  authModalOpen: boolean;
  authModalMode: 'login' | 'register';

  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  login: (token: string, userInfo?: UserInfo) => void;
  loginDemo: (userId: number, name: string) => void;
  switchUser: (userId: number, name: string) => void;
  logout: () => void;
}

const STORAGE_TOKEN_KEY = 'exchange_auth_token';
const STORAGE_USER_KEY = 'exchange_auth_user';

function getInitialState() {
  if (typeof window === 'undefined') {
    return { isAuthenticated: false, userId: null, user: null, token: null };
  }

  try {
    const savedToken = localStorage.getItem(STORAGE_TOKEN_KEY);
    const savedUser = localStorage.getItem(STORAGE_USER_KEY);
    if (savedToken && savedUser) {
      const parsedUser = JSON.parse(savedUser) as UserInfo;
      return {
        isAuthenticated: true,
        userId: parsedUser.id,
        user: parsedUser,
        token: savedToken,
      };
    }
  } catch (e) {
    console.error('Failed to load auth from localStorage', e);
  }

  return {
    isAuthenticated: false,
    userId: null,
    user: null,
    token: null,
  };
}

const initial = getInitialState();

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: initial.isAuthenticated,
  userId: initial.userId,
  user: initial.user,
  token: initial.token,
  authModalOpen: false,
  authModalMode: 'login',

  openAuthModal: (mode = 'login') => set({ authModalOpen: true, authModalMode: mode }),
  closeAuthModal: () => set({ authModalOpen: false }),

  login: (token: string, userInfo?: UserInfo) => {
    let resolvedUser = userInfo;
    if (!resolvedUser) {
      const decoded = parseJwt(token);
      resolvedUser = {
        id: decoded?.uid || 1,
        name: decoded?.sub || 'User',
      };
    }

    try {
      localStorage.setItem(STORAGE_TOKEN_KEY, token);
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(resolvedUser));
    } catch {
      // ignore
    }

    set({
      isAuthenticated: true,
      userId: resolvedUser.id,
      user: resolvedUser,
      token,
      authModalOpen: false,
    });
  },

  loginDemo: (userId: number, name: string) => {
    const email = `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}@obsidian.exchange`;
    const demoUser = { id: userId, name, email };
    const demoToken = `demo-token-${userId}`;
    try {
      localStorage.setItem(STORAGE_TOKEN_KEY, demoToken);
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(demoUser));
    } catch {
      // ignore
    }
    set({
      isAuthenticated: true,
      userId,
      user: demoUser,
      token: demoToken,
      authModalOpen: false,
    });
  },

  switchUser: (userId: number, name: string) => {
    const updatedUser = { id: userId, name };
    try {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(updatedUser));
    } catch {
      // ignore
    }
    set({
      isAuthenticated: true,
      userId,
      user: updatedUser,
    });
  },

  logout: () => {
    try {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
      localStorage.removeItem(STORAGE_USER_KEY);
    } catch {
      // ignore
    }
    set({
      isAuthenticated: false,
      userId: null,
      user: null,
      token: null,
      authModalOpen: false,
    });
  },
}));