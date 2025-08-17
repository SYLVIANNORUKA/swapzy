'use client';

import { useState, useEffect, Suspense } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Mail, AlertCircle, Loader2, RotateCcw } from 'lucide-react';
import { BackgroundWithNoise } from '@/components';
import Button from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

const VerifyOTPContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { verifyOTP, resendOTP, isLoading, error, clearError, isAuthenticated, isLoading: authLoading } = useAuth();
  const { error: showErrorToast, success: showSuccessToast } = useToast();
  
  const [email, setEmail] = useState('');
  const [otp, setOTP] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [resendCooldown, setResendCooldown] = useState(0);

  // Redirect to dashboard if already authenticated
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [authLoading, isAuthenticated, router]);

  // Get email from URL params or localStorage
  useEffect(() => {
    const emailParam = searchParams.get('email');
    const storedEmail = localStorage.getItem('pendingVerificationEmail');
    
    if (emailParam) {
      setEmail(emailParam);
      localStorage.setItem('pendingVerificationEmail', emailParam);
    } else if (storedEmail) {
      setEmail(storedEmail);
    } else {
      // No email found, redirect to register
      router.push('/auth/register');
    }
  }, [searchParams, router]);

  // Show loading state while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      </div>
    );
  }

  // Show loading state while redirecting authenticated user
  if (isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      </div>
    );
  }

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown(resendCooldown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const validateForm = () => {
    const errors: Record<string, string> = {};
    
    if (!email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }
    
    if (!otp.trim()) {
      errors.otp = 'OTP code is required';
    } else if (!/^\d{6}$/.test(otp)) {
      errors.otp = 'OTP must be 6 digits';
    }
    
    setValidationErrors(errors);
    return { errors, isValid: Object.keys(errors).length === 0 };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setValidationErrors({});
    
    const { errors, isValid } = validateForm();
    
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      showErrorToast('Validation Error', firstError);
      return;
    }

    try {
      await verifyOTP({ email, otp });
      showSuccessToast('Email Verified!', 'Your account has been successfully verified');
      localStorage.removeItem('pendingVerificationEmail');
      router.push('/dashboard');
    } catch (error: any) {
      showErrorToast('Verification Failed', error.message || 'Invalid or expired OTP code');
    }
  };

  const handleResendOTP = async () => {
    if (resendCooldown > 0) return;

    try {
      await resendOTP({ email });
      showSuccessToast('OTP Sent', 'A new verification code has been sent to your email');
      setResendCooldown(60); // 60 second cooldown
      setOTP(''); // Clear current OTP
    } catch (error: any) {
      showErrorToast('Resend Failed', error.message || 'Failed to resend OTP');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (error) clearError();
    
    const { name, value } = e.target;
    
    // Clear validation error for this field
    if (validationErrors[name]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
    
    if (name === 'email') {
      setEmail(value);
    } else if (name === 'otp') {
      // Only allow digits and limit to 6 characters
      const otpValue = value.replace(/\D/g, '').slice(0, 6);
      setOTP(otpValue);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white relative overflow-hidden">
      
      {/* Background with noise */}
      <BackgroundWithNoise />
      
      <div className="relative z-10 min-h-screen flex items-center justify-center px-6 py-20">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="w-full max-w-md"
        >
          {/* Logo and Header */}
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center transform rotate-45">
                <div className="w-4 h-4 bg-white rounded-sm transform -rotate-45"></div>
              </div>
              <h1 className="font-heading text-3xl font-bold text-white">Swapzy</h1>
            </Link>
            <h2 className="font-heading text-2xl font-bold mb-2">Verify Your Email</h2>
            <p className="text-gray-400">
              We've sent a 6-digit code to{' '}
              <span className="text-blue-400 font-medium">{email}</span>
            </p>
          </div>

          {/* OTP Form */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8"
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Error Message */}
              {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <AlertCircle className="w-5 h-5 text-red-400" />
                    <p className="text-red-400 text-sm">{error}</p>
                  </div>
                </div>
              )}

              {/* Email Field */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    name="email"
                    value={email}
                    onChange={handleChange}
                    className={`w-full pl-12 pr-4 py-3 bg-white/5 border rounded-xl text-white placeholder-gray-400 focus:outline-none focus:bg-white/10 transition-all duration-300 ${
                      validationErrors.email 
                        ? 'border-red-400/50 focus:border-red-400' 
                        : 'border-white/10 focus:border-blue-400/50'
                    }`}
                    placeholder="Enter your email"
                    required
                  />
                </div>
                {validationErrors.email && (
                  <p className="text-red-400 text-xs mt-1">{validationErrors.email}</p>
                )}
              </div>

              {/* OTP Field */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Verification Code
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="otp"
                    value={otp}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 bg-white/5 border rounded-xl text-white text-center text-xl tracking-widest placeholder-gray-400 focus:outline-none focus:bg-white/10 transition-all duration-300 ${
                      validationErrors.otp 
                        ? 'border-red-400/50 focus:border-red-400' 
                        : 'border-white/10 focus:border-blue-400/50'
                    }`}
                    placeholder="000000"
                    maxLength={6}
                    required
                  />
                </div>
                {validationErrors.otp && (
                  <p className="text-red-400 text-xs mt-1">{validationErrors.otp}</p>
                )}
              </div>

              {/* Submit Button */}
              <Button type="submit" className="w-full" size="md" disabled={isLoading}>
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Verifying...
                  </span>
                ) : (
                  'Verify Email'
                )}
              </Button>

              {/* Resend OTP */}
              <div className="text-center">
                <p className="text-gray-400 text-sm mb-3">
                  Didn't receive the code?
                </p>
                <button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={resendCooldown > 0 || isLoading}
                  className="inline-flex items-center text-blue-400 hover:text-blue-300 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                </button>
              </div>
            </form>

            {/* Back to Register Link */}
            <div className="mt-6 text-center">
              <p className="text-gray-400">
                Wrong email?{' '}
                <Link href="/auth/register" className="text-blue-400 hover:text-blue-300 transition-colors font-medium">
                  Register again
                </Link>
              </p>
            </div>
          </motion.div>

          {/* Security Notice */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-6 text-center"
          >
            <p className="text-xs text-gray-500">
              The verification code expires in 10 minutes
            </p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

const VerifyOTPPage = () => {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      </div>
    }>
      <VerifyOTPContent />
    </Suspense>
  );
};

export default VerifyOTPPage; 