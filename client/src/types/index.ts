export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankCode?: string;
  walletAddress?: string;
  kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Vendor {
  id: string;
  userId: string;
  businessName: string;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  strkRatePerNaira: number;
  minAmount: number;
  maxAmount: number;
  reputationScore: number;
  totalTransactions: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  user: User;
}

export interface Transaction {
  id: string;
  type: 'BUY' | 'SELL';
  amountStrk: number;
  amountNgn: number;
  rate: number;
  buyerId?: string;
  sellerId?: string;
  vendorId: string;
  status: TransactionStatus;
  virtualAccountNumber?: string;
  paymentReference?: string;
  strkTransactionHash?: string;
  paymentExpiresAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  buyer?: User;
  seller?: User;
  vendor: Vendor;
}

export type TransactionStatus = 
  | 'PENDING'
  | 'APPROVED'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_CONFIRMED'
  | 'STRK_PENDING'
  | 'STRK_CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED';

export interface Payment {
  id: string;
  transactionId: string;
  paystackReference: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TradeFormData {
  vendorId: string;
  amountStrk: number;
  walletAddress?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankCode?: string;
}

export interface AuthFormData {
  email: string;
  password: string;
  fullName?: string;
  phone?: string;
}

export interface VirtualAccount {
  accountNumber: string;
  accountName: string;
  bankName: string;
  bankCode: string;
  reference: string;
  expiresAt: string;
}

export interface NotificationData {
  id: string;
  type: 'TRANSACTION_CREATED' | 'TRANSACTION_APPROVED' | 'PAYMENT_RECEIVED' | 'PAYMENT_CONFIRMED' | 'STRK_RECEIVED' | 'STRK_CONFIRMED' | 'TRANSACTION_COMPLETED' | 'TRANSACTION_CANCELLED' | 'SYSTEM_NOTIFICATION';
  title: string;
  message: string;
  isRead: boolean;
  data?: any;
  createdAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface FilterOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: TransactionStatus;
  type?: 'BUY' | 'SELL';
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface StarknetConnectionState {
  isConnected: boolean;
  account?: string;
  chainId?: string;
  error?: string;
}

export interface TradingPair {
  base: string;
  quote: string;
  rate: number;
  minAmount: number;
  maxAmount: number;
}

export interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
  lastUpdated: string;
}

export interface TransactionTimer {
  transactionId: string;
  expiresAt: string;
  remainingTime: number;
  isExpired: boolean;
} 