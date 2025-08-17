// User Types
export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  emailVerified: boolean;
  kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  isActive: boolean;
  isVendor: boolean;
  paystackCustomerId?: number;
  paystackCustomerCode?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankCode?: string;
  walletAddress?: string;
  createdAt: string;
  updatedAt: string;
  vendor?: Vendor;
}

// Vendor Status and Become Vendor Types
export interface VendorStatusResponse {
  isVendor: boolean;
  hasPaystackIntegration: boolean;
  hasVendorProfile: boolean;
  user: User;
  vendor: Vendor | null;
}

export interface BecomeVendorResponse {
  user: User;
  vendor: Vendor;
  paystackCustomer: any;
  dedicatedAccount: any;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
}

// Login can return either auth data or redirect info
export interface LoginResponse {
  isRedirect?: boolean;
  message?: string;
  email?: string;
  requiresVerification?: boolean;
  user?: User;
  token?: string;
  refreshToken?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

// Registration response - different from login response
export interface RegisterResponse {
  message: string;
  email: string;
  requiresVerification: boolean;
  isExistingUser: boolean;
}

// OTP verification request
export interface VerifyOTPRequest {
  email: string;
  otp: string;
}

// OTP resend request  
export interface ResendOTPRequest {
  email: string;
}

// Vendor Types
export interface Vendor {
  id: string;
  userId: string;
  businessName: string;
  strkRatePerNaira: number;
  minAmount: number;
  maxAmount: number;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  reputationScore: number;
  totalTransactions: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  user?: User;
}

// Listing Types
export interface Listing {
  id: string;
  vendorId: string;
  vendor: Vendor;
  orderType: 'BUY' | 'SELL';
  rate: number;
  minAmount: number;
  maxAmount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateListingRequest {
  orderType: 'BUY' | 'SELL';
  rate: number;
  minAmount: number;
  maxAmount: number;
}

export interface UpdateListingRequest {
  rate?: number;
  minAmount?: number;
  maxAmount?: number;
  isActive?: boolean;
}

// Order Types
export interface Order {
  id: string;
  userId: string;
  vendorId: string;
  listingId: string;
  orderType: 'BUY' | 'SELL';
  amount: number;
  rate: number;
  total: number;
  status: 'pending' | 'paid' | 'confirmed' | 'completed' | 'cancelled' | 'disputed';
  paymentMethod: string;
  paymentReference?: string;
  createdAt: string;
  updatedAt: string;
  listing: Listing;
  vendor: Vendor;
}

export interface CreateOrderRequest {
  listingId: string;
  amountStrk: number;  // Amount of STRK USDT to sell
  userBankAccountId: string;  // User's bank account ID to receive NGN
}

export interface CreateOrderResponse {
  transaction: {
    id: string;
    type: 'BUY' | 'SELL';
    amountStrk: number;
    amountNgn: number;
    rate: number;
    status: string;
    paymentExpiresAt: string;
    createdAt: string;
  };
  vendorAccount: {
    accountNumber: string;
    accountName: string;
    bankName: string;
  };
  expiryTime: string;
}

// Transaction Types
export interface Transaction {
  id: string;
  userId: string;
  type: 'deposit' | 'withdrawal' | 'trade' | 'transfer';
  amount: number;
  currency: 'NGN' | 'USDT';
  status: 'pending' | 'confirmed' | 'failed' | 'cancelled';
  reference: string;
  description: string;
  orderId?: string;
  usdtTransactionHash?: string;
  createdAt: string;
  updatedAt: string;
}

// Account Types
export interface VirtualAccount {
  id: string;
  userId: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  type: 'virtual_ngn';
  status: 'active' | 'inactive' | 'suspended';
  createdAt: string;
}

// Wallet Types
export interface WalletBalance {
  ngnBalance: number;
  usdtBalance: number;
  totalValue: number;
  currency: 'NGN';
}

// Dashboard Types
export interface DashboardStats {
  totalTrades: number;
  successRate: number;
  totalVolume: number;
  monthlyGrowth: number;
  recentTransactions: Transaction[];
}

// Exchange Rate Types
export interface ExchangeRate {
  rate: number;
  lastUpdated: string;
}

export interface VendorRateLimits {
  currentRate: number;
  minAllowedRate: number;
  maxAllowedRate: number;
  leveragePercentage: number;
  lastUpdated: string;
}

// Payment Types
export interface PaymentMethod {
  id: string;
  name: string;
  type: 'bank_transfer' | 'paystack' | 'mobile_money';
  isActive: boolean;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}

// Query Parameters
export interface ListingsQuery {
  orderType?: 'BUY' | 'SELL';
  minRate?: number;
  maxRate?: number;
  minAmount?: number;
  maxAmount?: number;
  sortBy?: 'rate' | 'created' | 'reputation';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface TransactionsQuery {
  type?: 'deposit' | 'withdrawal' | 'trade' | 'transfer';
  status?: 'pending' | 'confirmed' | 'failed' | 'cancelled';
  currency?: 'NGN' | 'USDT';
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface OrdersQuery {
  status?: 'pending' | 'paid' | 'confirmed' | 'completed' | 'cancelled' | 'disputed';
  orderType?: 'BUY' | 'SELL';
  page?: number;
  limit?: number;
} 

// Bank Account Types
export interface Bank {
  code: string;
  name: string;
  slug: string;
}

export interface UserAccount {
  id: string;
  userId: string;
  accountName: string;
  accountNumber: string;
  bankName: string;
  bankCode: string;
  accountType: 'PERSONAL' | 'BUSINESS';
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAccountRequest {
  accountNumber: string;
  bankCode: string;
  accountType: 'PERSONAL' | 'BUSINESS';
  isDefault?: boolean;
}

export interface UpdateAccountRequest {
  accountNumber?: string;
  bankCode?: string;
  accountType?: 'PERSONAL' | 'BUSINESS';
  isDefault?: boolean;
  isActive?: boolean;
}

export interface ResolveAccountRequest {
  accountNumber: string;
  bankCode: string;
}

export interface ResolveAccountResponse {
  account_number: string;
  account_name: string;
  bank_id: number;
}

export interface UpdateProfileRequest {
  fullName?: string;
  phone?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankCode?: string;
  walletAddress?: string;
} 