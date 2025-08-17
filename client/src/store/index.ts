import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, Vendor, Transaction, NotificationData, StarknetConnectionState } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

interface VendorState {
  vendors: Vendor[];
  selectedVendor: Vendor | null;
  isLoading: boolean;
  setVendors: (vendors: Vendor[]) => void;
  setSelectedVendor: (vendor: Vendor | null) => void;
  setLoading: (loading: boolean) => void;
  addVendor: (vendor: Vendor) => void;
  updateVendor: (id: string, updates: Partial<Vendor>) => void;
}

interface TransactionState {
  transactions: Transaction[];
  activeTransaction: Transaction | null;
  isLoading: boolean;
  setTransactions: (transactions: Transaction[]) => void;
  setActiveTransaction: (transaction: Transaction | null) => void;
  setLoading: (loading: boolean) => void;
  addTransaction: (transaction: Transaction) => void;
  updateTransaction: (id: string, updates: Partial<Transaction>) => void;
  removeTransaction: (id: string) => void;
}

interface NotificationState {
  notifications: NotificationData[];
  unreadCount: number;
  setNotifications: (notifications: NotificationData[]) => void;
  addNotification: (notification: NotificationData) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
}

interface WalletState {
  starknet: StarknetConnectionState;
  isConnecting: boolean;
  setStarknetConnection: (state: StarknetConnectionState) => void;
  setConnecting: (connecting: boolean) => void;
  disconnect: () => void;
}

interface UIState {
  theme: 'light' | 'dark';
  sidebarOpen: boolean;
  modalOpen: boolean;
  currentModal: string | null;
  setTheme: (theme: 'light' | 'dark') => void;
  setSidebarOpen: (open: boolean) => void;
  setModalOpen: (open: boolean, modal?: string | null) => void;
}

// Auth Store
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setToken: (token) => set({ token, isAuthenticated: !!token }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
      setLoading: (isLoading) => set({ isLoading }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Vendor Store
export const useVendorStore = create<VendorState>((set) => ({
  vendors: [],
  selectedVendor: null,
  isLoading: false,
  setVendors: (vendors) => set({ vendors }),
  setSelectedVendor: (selectedVendor) => set({ selectedVendor }),
  setLoading: (isLoading) => set({ isLoading }),
  addVendor: (vendor) => set((state) => ({ vendors: [...state.vendors, vendor] })),
  updateVendor: (id, updates) => set((state) => ({
    vendors: state.vendors.map((vendor) =>
      vendor.id === id ? { ...vendor, ...updates } : vendor
    ),
    selectedVendor: state.selectedVendor?.id === id 
      ? { ...state.selectedVendor, ...updates } 
      : state.selectedVendor
  })),
}));

// Transaction Store
export const useTransactionStore = create<TransactionState>((set) => ({
  transactions: [],
  activeTransaction: null,
  isLoading: false,
  setTransactions: (transactions) => set({ transactions }),
  setActiveTransaction: (activeTransaction) => set({ activeTransaction }),
  setLoading: (isLoading) => set({ isLoading }),
  addTransaction: (transaction) => set((state) => ({ 
    transactions: [transaction, ...state.transactions] 
  })),
  updateTransaction: (id, updates) => set((state) => ({
    transactions: state.transactions.map((transaction) =>
      transaction.id === id ? { ...transaction, ...updates } : transaction
    ),
    activeTransaction: state.activeTransaction?.id === id 
      ? { ...state.activeTransaction, ...updates } 
      : state.activeTransaction
  })),
  removeTransaction: (id) => set((state) => ({
    transactions: state.transactions.filter((transaction) => transaction.id !== id),
    activeTransaction: state.activeTransaction?.id === id ? null : state.activeTransaction
  })),
}));

// Notification Store
export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  unreadCount: 0,
  setNotifications: (notifications) => set({ 
    notifications,
    unreadCount: notifications.filter(n => !n.isRead).length
  }),
  addNotification: (notification) => set((state) => ({
    notifications: [notification, ...state.notifications],
    unreadCount: notification.isRead ? state.unreadCount : state.unreadCount + 1
  })),
  markAsRead: (id) => set((state) => ({
    notifications: state.notifications.map((notification) =>
      notification.id === id ? { ...notification, isRead: true } : notification
    ),
    unreadCount: state.unreadCount - 1 < 0 ? 0 : state.unreadCount - 1
  })),
  markAllAsRead: () => set((state) => ({
    notifications: state.notifications.map((notification) => ({
      ...notification,
      isRead: true
    })),
    unreadCount: 0
  })),
  removeNotification: (id) => set((state) => {
    const notification = state.notifications.find(n => n.id === id);
    return {
      notifications: state.notifications.filter((n) => n.id !== id),
      unreadCount: notification && !notification.isRead ? state.unreadCount - 1 : state.unreadCount
    };
  }),
}));

// Wallet Store
export const useWalletStore = create<WalletState>((set) => ({
  starknet: {
    isConnected: false,
    account: undefined,
    chainId: undefined,
    error: undefined,
  },
  isConnecting: false,
  setStarknetConnection: (starknet) => set({ starknet }),
  setConnecting: (isConnecting) => set({ isConnecting }),
  disconnect: () => set({
    starknet: {
      isConnected: false,
      account: undefined,
      chainId: undefined,
      error: undefined,
    },
    isConnecting: false,
  }),
}));

// UI Store
export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarOpen: false,
      modalOpen: false,
      currentModal: null,
      setTheme: (theme) => set({ theme }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setModalOpen: (modalOpen, currentModal = null) => set({ modalOpen, currentModal: currentModal || null }),
    }),
    {
      name: 'ui-storage',
      partialize: (state) => ({
        theme: state.theme,
      }),
    }
  )
); 