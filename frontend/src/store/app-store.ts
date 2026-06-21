import { create } from 'zustand';

export type PageView = 'dashboard' | 'analytics' | 'products' | 'customers' | 'orders' | 'settings';

interface AppState {
  sidebarCollapsed: boolean;
  currentPage: PageView;
  toggleSidebar: () => void;
  setCurrentPage: (page: PageView) => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  currentPage: 'dashboard',

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setCurrentPage: (page) => set({ currentPage: page }),
}));
