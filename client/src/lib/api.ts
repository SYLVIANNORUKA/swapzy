import { 
  ApiResponse, 
  PaginatedResponse, 
  ApiError,
  AuthResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  VerifyOTPRequest,
  ResendOTPRequest,
  User,
  Listing,
  ListingsQuery,
  Order,
  CreateOrderRequest,
  OrdersQuery,
  Transaction,
  TransactionsQuery,
  VirtualAccount,
  WalletBalance,
  DashboardStats,
  ExchangeRate,
  PaymentMethod,
  Bank,
  UserAccount,
  CreateAccountRequest,
  UpdateAccountRequest,
  ResolveAccountRequest,
  ResolveAccountResponse,
  UpdateProfileRequest,
  Vendor,
  VendorStatusResponse,
  BecomeVendorResponse,
  CreateListingRequest,
  UpdateListingRequest,
  VendorRateLimits,
  CreateOrderResponse
} from '@/types/api';

// API Configuration
const API_BASE_URL = 'https://swapzy.pxxl.click/api';

class ApiClient {
  private baseURL: string;
  private isRefreshing: boolean = false;
  private failedQueue: Array<{
    resolve: (value: any) => void;
    reject: (error: any) => void;
  }> = [];

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  }

  private getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('refreshToken');
  }

  private async refreshAuthToken(): Promise<string | null> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return null;

    try {
      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) return null;

      const data = await response.json();
      if (data.success && data.data.token && data.data.refreshToken) {
        localStorage.setItem('token', data.data.token);
        localStorage.setItem('refreshToken', data.data.refreshToken);
        return data.data.token;
      }

      return null;
    } catch {
      return null;
    }
  }

  private processQueue(error: any, token: string | null = null) {
    this.failedQueue.forEach(({ resolve, reject }) => {
      if (error) {
        reject(error);
      } else {
        resolve(token);
      }
    });
    
    this.failedQueue = [];
  }

  private clearAuthData() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    // If we're currently refreshing, queue this request
    if (this.isRefreshing) {
      return new Promise((resolve, reject) => {
        this.failedQueue.push({ resolve, reject });
      }).then((token) => {
        return this.request<T>(endpoint, {
          ...options,
          headers: {
            ...options.headers,
            Authorization: `Bearer ${token}`,
          },
        });
      });
    }

    const url = `${this.baseURL}${endpoint}`;
    const token = this.getAuthToken();

    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        // Handle 401 errors with automatic token refresh
        if (response.status === 401 && token && !endpoint.includes('/auth/')) {
          try {
            this.isRefreshing = true;
            const newToken = await this.refreshAuthToken();
            
            if (newToken) {
              this.processQueue(null, newToken);
              
              // Retry the original request with new token
              const retryConfig: RequestInit = {
                ...config,
                headers: {
                  ...config.headers,
                  Authorization: `Bearer ${newToken}`,
                },
              };
              
              const retryResponse = await fetch(url, retryConfig);
              const retryData = await retryResponse.json();
              
              if (!retryResponse.ok) {
                throw {
                  success: false,
                  message: retryData.message || 'Request failed',
                  errors: retryData.errors,
                  status: retryResponse.status
                } as ApiError & { status: number };
              }
              
              return retryData;
            } else {
              // Refresh failed, clear auth and logout
              this.processQueue(new Error('Token refresh failed'), null);
              this.clearAuthData();
              if (typeof window !== 'undefined') {
                window.location.href = '/auth/login';
              }
            }
          } catch (refreshError) {
            this.processQueue(refreshError, null);
            this.clearAuthData();
            if (typeof window !== 'undefined') {
              window.location.href = '/auth/login';
            }
          } finally {
            this.isRefreshing = false;
          }
        }

        throw {
          success: false,
          message: data.message || 'Request failed',
          errors: data.errors,
          status: response.status
        } as ApiError & { status: number };
      }

      return data;
    } catch (error) {
      if (error instanceof TypeError) {
        throw {
          success: false,
          message: 'Network error. Please check your connection.',
        } as ApiError;
      }
      throw error;
    }
  }

  // Authentication APIs
  async login(credentials: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    return this.request<ApiResponse<LoginResponse>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async register(userData: RegisterRequest): Promise<ApiResponse<RegisterResponse>> {
    return this.request<ApiResponse<RegisterResponse>>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async verifyOTP(otpData: VerifyOTPRequest): Promise<ApiResponse<AuthResponse>> {
    return this.request<ApiResponse<AuthResponse>>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(otpData),
    });
  }

  async resendOTP(resendData: ResendOTPRequest): Promise<ApiResponse<{ message: string; email: string }>> {
    return this.request<ApiResponse<{ message: string; email: string }>>('/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify(resendData),
    });
  }

  async logout(): Promise<ApiResponse<null>> {
    return this.request<ApiResponse<null>>('/auth/logout', {
      method: 'POST',
    });
  }

  async refreshToken(refreshToken: string): Promise<ApiResponse<AuthResponse>> {
    return this.request<ApiResponse<AuthResponse>>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  }

  // User APIs
  async getCurrentUser(): Promise<ApiResponse<User>> {
    return this.request<ApiResponse<User>>('/auth/profile');
  }

  async updateProfile(userData: UpdateProfileRequest): Promise<ApiResponse<User>> {
    return this.request<ApiResponse<User>>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  async getDashboardStats(): Promise<ApiResponse<DashboardStats>> {
    return this.request<ApiResponse<DashboardStats>>('/user/dashboard');
  }

  // Bank Account APIs
  async getBanks(): Promise<ApiResponse<Bank[]>> {
    return this.request<ApiResponse<Bank[]>>('/accounts/banks');
  }

  async resolveAccount(data: ResolveAccountRequest): Promise<ApiResponse<ResolveAccountResponse>> {
    return this.request<ApiResponse<ResolveAccountResponse>>('/accounts/resolve', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getUserBankAccounts(): Promise<ApiResponse<UserAccount[]>> {
    return this.request<ApiResponse<UserAccount[]>>('/accounts');
  }

  async createBankAccount(accountData: CreateAccountRequest): Promise<ApiResponse<UserAccount>> {
    return this.request<ApiResponse<UserAccount>>('/accounts', {
      method: 'POST',
      body: JSON.stringify(accountData),
    });
  }

  async updateBankAccount(accountId: string, updateData: UpdateAccountRequest): Promise<ApiResponse<UserAccount>> {
    return this.request<ApiResponse<UserAccount>>(`/accounts/${accountId}`, {
      method: 'PUT',
      body: JSON.stringify(updateData),
    });
  }

  async deleteBankAccount(accountId: string): Promise<ApiResponse<{ message: string }>> {
    return this.request<ApiResponse<{ message: string }>>(`/accounts/${accountId}`, {
      method: 'DELETE',
    });
  }

  async setDefaultBankAccount(accountId: string): Promise<ApiResponse<UserAccount>> {
    return this.request<ApiResponse<UserAccount>>(`/accounts/${accountId}/set-default`, {
      method: 'PUT',
    });
  }

  // Listings APIs
  async getListings(query: ListingsQuery = {}): Promise<PaginatedResponse<Listing>> {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined) {
        params.append(key, value.toString());
      }
    });

    return this.request<PaginatedResponse<Listing>>(
      `/listings?${params.toString()}`
    );
  }

  async getListing(id: string): Promise<ApiResponse<Listing>> {
    return this.request<ApiResponse<Listing>>(`/listings/${id}`);
  }

  async createListing(listingData: CreateListingRequest): Promise<ApiResponse<Listing>> {
    return this.request<ApiResponse<Listing>>('/listings', {
      method: 'POST',
      body: JSON.stringify(listingData),
    });
  }

  // Orders APIs
  async getOrders(query: OrdersQuery = {}): Promise<PaginatedResponse<Order>> {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined) {
        params.append(key, value.toString());
      }
    });

    return this.request<PaginatedResponse<Order>>(
      `/orders?${params.toString()}`
    );
  }

  async createOrder(orderData: CreateOrderRequest): Promise<ApiResponse<CreateOrderResponse>> {
    return this.request<ApiResponse<CreateOrderResponse>>('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
  }

  async getOrderStatus(orderId: string): Promise<ApiResponse<{
    orderId: string;
    status: string;
    nextAction: string;
    redirectTo: string;
    vendorWallet?: string;
    amountStrk?: number;
    expiresAt: string;
  }>> {
    return this.request<ApiResponse<{
      orderId: string;
      status: string;
      nextAction: string;
      redirectTo: string;
      vendorWallet?: string;
      amountStrk?: number;
      expiresAt: string;
    }>>(`/orders/${orderId}/status`);
  }

  async submitTransactionHash(orderId: string, transactionHash: string): Promise<ApiResponse<Order>> {
    return this.request<ApiResponse<Order>>(`/orders/${orderId}/submit-hash`, {
      method: 'POST',
      body: JSON.stringify({ transactionHash }),
    });
  }

  async getOrder(id: string): Promise<ApiResponse<Order>> {
    return this.request<ApiResponse<Order>>(`/orders/${id}`);
  }

  async updateOrderStatus(id: string, status: string, data?: any): Promise<ApiResponse<Order>> {
    return this.request<ApiResponse<Order>>(`/orders/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, ...data }),
    });
  }

  // Transactions APIs
  async getTransactions(query: TransactionsQuery = {}): Promise<PaginatedResponse<Transaction>> {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined) {
        params.append(key, value.toString());
      }
    });

    return this.request<PaginatedResponse<Transaction>>(
      `/user/transactions?${params.toString()}`
    );
  }

  async getTransaction(id: string): Promise<ApiResponse<Transaction>> {
    return this.request<ApiResponse<Transaction>>(`/user/transactions/${id}`);
  }

  // Accounts APIs
  async getVirtualAccounts(): Promise<ApiResponse<VirtualAccount[]>> {
    return this.request<ApiResponse<VirtualAccount[]>>('/accounts');
  }

  async createVirtualAccount(bankCode: string): Promise<ApiResponse<VirtualAccount>> {
    return this.request<ApiResponse<VirtualAccount>>('/accounts', {
      method: 'POST',
      body: JSON.stringify({ bankCode }),
    });
  }

  async getWalletBalance(): Promise<ApiResponse<WalletBalance>> {
    return this.request<ApiResponse<WalletBalance>>('/user/wallet/balance');
  }

  // Rates APIs
  async getExchangeRates(): Promise<ApiResponse<ExchangeRate[]>> {
    return this.request<ApiResponse<ExchangeRate[]>>('/rates');
  }

  async getCurrentRate(currency: 'USDT' = 'USDT'): Promise<ApiResponse<ExchangeRate>> {
    return this.request<ApiResponse<ExchangeRate>>('/rates/current');
  }

  async getVendorRateLimits(): Promise<ApiResponse<VendorRateLimits>> {
    return this.request<ApiResponse<VendorRateLimits>>('/rates/vendor-limits');
  }

  // Payment APIs
  async getPaymentMethods(): Promise<ApiResponse<PaymentMethod[]>> {
    return this.request<ApiResponse<PaymentMethod[]>>('/payment/methods');
  }

  async initiateDeposit(amount: number, method: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/payment/deposit', {
      method: 'POST',
      body: JSON.stringify({ amount, method }),
    });
  }

  async initiateWithdrawal(amount: number, currency: string, destination: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/payment/withdraw', {
      method: 'POST',
      body: JSON.stringify({ amount, currency, destination }),
    });
  }

  // Vendor APIs
  async applyAsVendor(applicationData: any): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/vendors/apply', {
      method: 'POST',
      body: JSON.stringify(applicationData),
    });
  }

  // Vendor APIs
  async getVendorStatus(): Promise<ApiResponse<VendorStatusResponse>> {
    return this.request<ApiResponse<VendorStatusResponse>>('/vendors/user/status');
  }

  async becomeVendor(): Promise<ApiResponse<BecomeVendorResponse>> {
    return this.request<ApiResponse<BecomeVendorResponse>>('/vendors/become', {
      method: 'POST',
    });
  }

  async getVendorProfile(): Promise<ApiResponse<Vendor>> {
    return this.request<ApiResponse<Vendor>>('/vendors/user/profile');
  }

  async updateVendorProfile(
    vendorId: string, 
    updateData: Partial<Pick<Vendor, 'businessName' | 'strkRatePerNaira' | 'minAmount' | 'maxAmount'>>
  ): Promise<ApiResponse<Vendor>> {
    return this.request<ApiResponse<Vendor>>(`/vendors/${vendorId}`, {
      method: 'PUT',
      body: JSON.stringify(updateData),
    });
  }

  async getAllVendors(): Promise<ApiResponse<Vendor[]>> {
    return this.request<ApiResponse<Vendor[]>>('/vendors');
  }

  async getVendorById(vendorId: string): Promise<ApiResponse<Vendor>> {
    return this.request<ApiResponse<Vendor>>(`/vendors/${vendorId}`);
  }

  // Vendor Listing Management APIs
  async getMyListings(): Promise<ApiResponse<Listing[]>> {
    return this.request<ApiResponse<Listing[]>>('/listings/my/listings');
  }

  async updateListing(listingId: string, updateData: UpdateListingRequest): Promise<ApiResponse<Listing>> {
    return this.request<ApiResponse<Listing>>(`/listings/${listingId}`, {
      method: 'PUT',
      body: JSON.stringify(updateData),
    });
  }

  async deleteListing(listingId: string): Promise<ApiResponse<{ message: string }>> {
    return this.request<ApiResponse<{ message: string }>>(`/listings/${listingId}`, {
      method: 'DELETE',
    });
  }

  // Blockchain APIs
  async verifyUSDTTransaction(txHash: string, orderId: string): Promise<ApiResponse<any>> {
    return this.request<ApiResponse<any>>('/blockchain/verify-transaction', {
      method: 'POST',
      body: JSON.stringify({ txHash, orderId }),
    });
  }

  async getUSDTAddress(): Promise<ApiResponse<{ address: string }>> {
    return this.request<ApiResponse<{ address: string }>>('/blockchain/usdt-address');
  }
}

// Create singleton instance
export const apiClient = new ApiClient(API_BASE_URL);

// Export individual service functions for easier use
export const authApi = {
  login: (credentials: LoginRequest) => apiClient.login(credentials),
  register: (userData: RegisterRequest) => apiClient.register(userData),
  verifyOTP: (otpData: VerifyOTPRequest) => apiClient.verifyOTP(otpData),
  resendOTP: (resendData: ResendOTPRequest) => apiClient.resendOTP(resendData),
  logout: () => apiClient.logout(),
  refreshToken: (refreshToken: string) => apiClient.refreshToken(refreshToken),
};

export const userApi = {
  getCurrentUser: () => apiClient.getCurrentUser(),
  updateProfile: (userData: UpdateProfileRequest) => apiClient.updateProfile(userData),
  getDashboardStats: () => apiClient.getDashboardStats(),
  getWalletBalance: () => apiClient.getWalletBalance(),
  getTransactions: (query?: TransactionsQuery) => apiClient.getTransactions(query),
};

export const tradingApi = {
  getListings: (query?: ListingsQuery) => apiClient.getListings(query),
  getListing: (id: string) => apiClient.getListing(id),
  createListing: (listingData: CreateListingRequest) => apiClient.createListing(listingData),
  createOrder: (orderData: CreateOrderRequest) => apiClient.createOrder(orderData),
  getOrders: (query?: OrdersQuery) => apiClient.getOrders(query),
  getOrder: (id: string) => apiClient.getOrder(id),
  getOrderStatus: (orderId: string) => apiClient.getOrderStatus(orderId),
  submitTransactionHash: (orderId: string, transactionHash: string) => apiClient.submitTransactionHash(orderId, transactionHash),
  updateOrderStatus: (id: string, status: string, data?: any) => 
    apiClient.updateOrderStatus(id, status, data),
};

export const accountsApi = {
  // Virtual accounts (existing)
  getVirtualAccounts: () => apiClient.getVirtualAccounts(),
  createVirtualAccount: (bankCode: string) => apiClient.createVirtualAccount(bankCode),
  
  // Bank account management
  getBanks: () => apiClient.getBanks(),
  resolveAccount: (data: ResolveAccountRequest) => apiClient.resolveAccount(data),
  getUserBankAccounts: () => apiClient.getUserBankAccounts(),
  createBankAccount: (accountData: CreateAccountRequest) => apiClient.createBankAccount(accountData),
  updateBankAccount: (accountId: string, updateData: UpdateAccountRequest) => 
    apiClient.updateBankAccount(accountId, updateData),
  deleteBankAccount: (accountId: string) => apiClient.deleteBankAccount(accountId),
  setDefaultBankAccount: (accountId: string) => apiClient.setDefaultBankAccount(accountId),
};

export const ratesApi = {
  getExchangeRates: () => apiClient.getExchangeRates(),
  getCurrentRate: (currency?: 'USDT') => apiClient.getCurrentRate(currency),
  getVendorRateLimits: () => apiClient.getVendorRateLimits(),
};

export const paymentApi = {
  getPaymentMethods: () => apiClient.getPaymentMethods(),
  initiateDeposit: (amount: number, method: string) => apiClient.initiateDeposit(amount, method),
  initiateWithdrawal: (amount: number, currency: string, destination: string) => 
    apiClient.initiateWithdrawal(amount, currency, destination),
};

export const blockchainApi = {
  verifyUSDTTransaction: (txHash: string, orderId: string) => 
    apiClient.verifyUSDTTransaction(txHash, orderId),
  getUSDTAddress: () => apiClient.getUSDTAddress(),
};

export const vendorApi = {
  getStatus: () => apiClient.getVendorStatus(),
  becomeVendor: () => apiClient.becomeVendor(),
  getProfile: () => apiClient.getVendorProfile(),
  updateProfile: (vendorId: string, updateData: Partial<Pick<Vendor, 'businessName' | 'strkRatePerNaira' | 'minAmount' | 'maxAmount'>>) => 
    apiClient.updateVendorProfile(vendorId, updateData),
  getAllVendors: () => apiClient.getAllVendors(),
  getVendorById: (vendorId: string) => apiClient.getVendorById(vendorId),
  
  // Listing management
  getMyListings: () => apiClient.getMyListings(),
  createListing: (listingData: CreateListingRequest) => apiClient.createListing(listingData),
  updateListing: (listingId: string, updateData: UpdateListingRequest) => 
    apiClient.updateListing(listingId, updateData),
  deleteListing: (listingId: string) => apiClient.deleteListing(listingId),
};

export default apiClient; 