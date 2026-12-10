import { create } from 'zustand';
import i18n from '../i18n';
import type { AuthUser, Role } from '../types';
import { authApi, setAccessToken, setAuthFailureHandler } from '../services/apiClient';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: {
    email: string;
    password: string;
    fullName: string;
    role: 'STUDENT' | 'TEACHER';
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
  clear: () => void;
}

function applyUserLocale(user: AuthUser | null) {
  if (!user?.preferredLocale) return;
  if (user.preferredLocale !== i18n.language) {
    void i18n.changeLanguage(user.preferredLocale);
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isHydrating: true,

  async login(email, password) {
    const { user } = await authApi.login({ email, password });
    set({ user, isAuthenticated: true });
    applyUserLocale(user);
    return user;
  },

  async register(input) {
    const { user } = await authApi.register(input);
    set({ user, isAuthenticated: true });
    applyUserLocale(user);
    return user;
  },

  async logout() {
    try {
      await authApi.logout();
    } finally {
      set({ user: null, isAuthenticated: false });
    }
  },

  async hydrate() {
    // Try to restore the session from the HttpOnly refresh cookie.
    // The backend returns 200 with authenticated: false when there is no
    // valid session — this is normal, not an error. No console noise.
    try {
      const result = await authApi.refresh();
      if (result) {
        set({ user: result.user, isAuthenticated: true, isHydrating: false });
        applyUserLocale(result.user);
      } else {
        setAccessToken(null);
        set({ user: null, isAuthenticated: false, isHydrating: false });
      }
    } catch {
      // Defensive: unexpected error (network down, etc.)
      setAccessToken(null);
      set({ user: null, isAuthenticated: false, isHydrating: false });
    }
  },

  hasRole(...roles) {
    const user = get().user;
    return user !== null && roles.includes(user.role);
  },

  clear() {
    setAccessToken(null);
    set({ user: null, isAuthenticated: false });
  },
}));

setAuthFailureHandler(() => {
  useAuthStore.getState().clear();
});