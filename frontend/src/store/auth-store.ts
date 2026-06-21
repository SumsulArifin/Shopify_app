import { create } from 'zustand';

interface AuthState {
  isAuthenticated: boolean;
  shop: string | null;
  user: { id: string; email: string; name: string } | null;
  setAuth: (data: { shop: string; user: { id: string; email: string; name: string } }) => void;
  logout: () => void;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: !!localStorage.getItem('access_token'),
  shop: new URLSearchParams(window.location.search).get('shop'),
  user: null,

  setAuth: (data) => {
    set({ isAuthenticated: true, shop: data.shop, user: data.user });
  },

  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    set({ isAuthenticated: false, user: null });
    const shop = new URLSearchParams(window.location.search).get('shop');
    window.location.href = `/auth/install${shop ? `?shop=${shop}` : ''}`;
  },

  initialize: () => {
    const shop = new URLSearchParams(window.location.search).get('shop');
    set({ shop });
  },
}));
