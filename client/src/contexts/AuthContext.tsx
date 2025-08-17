'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, LoginRequest, LoginResponse, RegisterRequest, RegisterResponse, VerifyOTPRequest, ResendOTPRequest, AuthResponse } from '@/types/api';
import { authApi, userApi } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginRequest) => Promise<LoginResponse>;
  register: (userData: RegisterRequest) => Promise<RegisterResponse>;
  verifyOTP: (otpData: VerifyOTPRequest) => Promise<void>;
  resendOTP: (resendData: ResendOTPRequest) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = !!user && !!token;

  // Initialize auth state from localStorage
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedToken = localStorage.getItem('token');
        const storedRefreshToken = localStorage.getItem('refreshToken');

        if (process.env.NODE_ENV === 'development') {
          console.log('Auth initialization:', { hasToken: !!storedToken, hasRefreshToken: !!storedRefreshToken });
        }

        if (storedToken) {
          setToken(storedToken);
          // Try to get current user
          try {
            const response = await userApi.getCurrentUser();
            setUser(response.data);
          } catch (error: any) {
            // Token might be expired, try to refresh
            if (storedRefreshToken && error.status === 401) {
              try {
                const refreshResponse = await authApi.refreshToken(storedRefreshToken);
                const { token: newToken, refreshToken: newRefreshToken, user: userData } = refreshResponse.data;
                
                localStorage.setItem('token', newToken);
                localStorage.setItem('refreshToken', newRefreshToken);
                setToken(newToken);
                setUser(userData);
              } catch (refreshError) {
                // Refresh failed, clear auth
                clearAuthData();
              }
            } else {
              clearAuthData();
            }
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        clearAuthData();
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Automatic token refresh every 6 days (before 7-day expiry)
  useEffect(() => {
    if (!isAuthenticated) return;

    const refreshInterval = setInterval(async () => {
      const storedRefreshToken = localStorage.getItem('refreshToken');
      if (storedRefreshToken) {
        try {
          const refreshResponse = await authApi.refreshToken(storedRefreshToken);
          const { token: newToken, refreshToken: newRefreshToken, user: userData } = refreshResponse.data;
          
          localStorage.setItem('token', newToken);
          localStorage.setItem('refreshToken', newRefreshToken);
          setToken(newToken);
          setUser(userData);
          
          if (process.env.NODE_ENV === 'development') {
            console.log('Token automatically refreshed');
          }
        } catch (error) {
          console.error('Automatic token refresh failed:', error);
          // Don't logout on auto-refresh failure - let the API client handle it
        }
      }
    }, 6 * 24 * 60 * 60 * 1000); // 6 days in milliseconds

    return () => clearInterval(refreshInterval);
  }, [isAuthenticated]);

  const clearAuthData = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
  };

  const setAuthData = (authResponse: AuthResponse) => {
    const { token, refreshToken, user } = authResponse;
    
    setUser(user);
    setToken(token);
    localStorage.setItem('token', token);
    localStorage.setItem('refreshToken', refreshToken);
  };

  const login = async (credentials: LoginRequest): Promise<LoginResponse> => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await authApi.login(credentials);
      const loginData = response.data;
      
      // Check if this is a redirect response (unverified email)
      if (loginData.isRedirect) {
        // Don't authenticate user, just return the redirect info
        return loginData;
      }
      
      // Normal login - authenticate the user
      if (loginData.user && loginData.token && loginData.refreshToken) {
        setAuthData({
          user: loginData.user,
          token: loginData.token,
          refreshToken: loginData.refreshToken
        });
      }
      
      return loginData;
    } catch (error: any) {
      setError(error.message || 'Login failed');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterRequest): Promise<RegisterResponse> => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await authApi.register(userData);
      // Don't try to setAuthData here - user isn't authenticated yet!
      return response.data;
    } catch (error: any) {
      setError(error.message || 'Registration failed');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOTP = async (otpData: VerifyOTPRequest) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await authApi.verifyOTP(otpData);
      setAuthData(response.data); // Now we can authenticate the user
    } catch (error: any) {
      setError(error.message || 'OTP verification failed');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const resendOTP = async (resendData: ResendOTPRequest) => {
    try {
      setIsLoading(true);
      setError(null);
      
      await authApi.resendOTP(resendData);
    } catch (error: any) {
      setError(error.message || 'Failed to resend OTP');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      // Even if logout fails on server, clear local data
      console.error('Logout error:', error);
    } finally {
      clearAuthData();
    }
  };

  const refreshUser = async () => {
    try {
      const response = await userApi.getCurrentUser();
      setUser(response.data);
    } catch (error: any) {
      if (error.status === 401) {
        // Token expired, user needs to login again
        clearAuthData();
      }
      throw error;
    }
  };

  const clearError = () => {
    setError(null);
  };

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    verifyOTP,
    resendOTP,
    logout,
    refreshUser,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext; 