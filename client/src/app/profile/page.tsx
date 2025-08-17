"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  User,
  Edit3,
  Save,
  X,
  Plus,
  Trash2,
  Star,
  CreditCard,
  Building,
  Phone,
  Mail,
  Wallet,
  Shield,
  AlertCircle,
  CheckCircle,
  Loader2,
} from "lucide-react";
import { Sidebar } from "@/components";
import Button from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useApi, useMutation } from "@/hooks/useApi";
import { userApi, accountsApi } from "@/lib/api";
import {
  UserAccount,
  Bank,
  CreateAccountRequest,
  UpdateAccountRequest,
  UpdateProfileRequest,
  ResolveAccountRequest,
} from "@/types/api";

const ProfilePage = () => {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { success, error } = useToast();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Profile editing state - only for wallet address
  const [isEditingWallet, setIsEditingWallet] = useState(false);
  const [walletAddress, setWalletAddress] = useState("");

  // Bank account management state
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [accountForm, setAccountForm] = useState({
    bankCode: "",
    accountNumber: "",
    accountType: "PERSONAL" as "PERSONAL" | "BUSINESS",
  });
  const [resolvedAccountName, setResolvedAccountName] = useState("");
  const [isResolvingAccount, setIsResolvingAccount] = useState(false);
  const resolveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const currentResolveRequestRef = useRef<string>("");

  // Fetch data
  const { data: banks, loading: banksLoading } = useApi(
    () => accountsApi.getBanks(),
    []
  );
  const {
    data: userBankAccounts,
    loading: bankAccountsLoading,
    refetch: refetchBankAccounts,
  } = useApi(() => accountsApi.getUserBankAccounts(), []);

  // Mutations
  const { mutate: updateProfile, loading: updateProfileLoading } = useMutation(
    userApi.updateProfile
  );
  const { mutate: createBankAccount, loading: createAccountLoading } =
    useMutation(accountsApi.createBankAccount);
  const { mutate: deleteBankAccount } = useMutation(
    accountsApi.deleteBankAccount
  );
  const { mutate: setDefaultAccount } = useMutation(
    accountsApi.setDefaultBankAccount
  );
  const { mutate: resolveAccount } = useMutation(accountsApi.resolveAccount);

  // ALL HOOKS MUST BE CALLED BEFORE ANY EARLY RETURNS
  const handleResolveAccount = async () => {
    if (!accountForm.bankCode || !accountForm.accountNumber) return;

    // Prevent resolving if already in progress
    if (isResolvingAccount) return;

    const requestKey = `${accountForm.bankCode}-${accountForm.accountNumber}`;
    
    // Prevent duplicate requests for the same account
    if (currentResolveRequestRef.current === requestKey) return;

    try {
      setIsResolvingAccount(true);
      currentResolveRequestRef.current = requestKey;
      
      const result = await resolveAccount({
        bankCode: accountForm.bankCode,
        accountNumber: accountForm.accountNumber,
      });
      setResolvedAccountName(result.account_name);
    } catch (err: any) {
      error(
        "Account Resolution Failed",
        err.message || "Could not resolve account details."
      );
      setResolvedAccountName("");
    } finally {
      setIsResolvingAccount(false);
      currentResolveRequestRef.current = "";
    }
  };

  // Initialize wallet address when user data loads
  useEffect(() => {
    if (user) {
      setWalletAddress(user.walletAddress || "");
    }
  }, [user]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/auth/login";
    }
  }, [authLoading, isAuthenticated]);

  // Auto-resolve account when both fields are filled (with debouncing)
  useEffect(() => {
    // Clear any existing timeout
    if (resolveTimeoutRef.current) {
      clearTimeout(resolveTimeoutRef.current);
    }

    const timeoutId = setTimeout(() => {
      if (
        accountForm.bankCode &&
        accountForm.accountNumber &&
        accountForm.accountNumber.length >= 10
      ) {
        handleResolveAccount();
      } else {
        setResolvedAccountName("");
      }
    }, 500); // 500ms debounce

    resolveTimeoutRef.current = timeoutId;

    return () => {
      if (resolveTimeoutRef.current) {
        clearTimeout(resolveTimeoutRef.current);
      }
    };
  }, [accountForm.bankCode, accountForm.accountNumber]);

  // Early return AFTER all hooks have been called
  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  const handleWalletSubmit = async () => {
    try {
      if (walletAddress === user.walletAddress) {
        setIsEditingWallet(false);
        return;
      }

      const updateData: UpdateProfileRequest = {
        walletAddress: walletAddress,
      };

      await updateProfile(updateData);
      success(
        "Wallet Updated",
        "Your wallet address has been updated successfully."
      );
      setIsEditingWallet(false);
    } catch (err: any) {
      error("Update Failed", err.message || "Failed to update wallet address.");
    }
  };

  const handleAddBankAccount = async () => {
    if (
      !accountForm.bankCode ||
      !accountForm.accountNumber ||
      !resolvedAccountName
    ) {
      error("Missing Information", "Please resolve account details first.");
      return;
    }

    try {
      const accountData: CreateAccountRequest = {
        bankCode: accountForm.bankCode,
        accountNumber: accountForm.accountNumber,
        accountType: accountForm.accountType,
        isDefault: !userBankAccounts || userBankAccounts.length === 0,
      };

      await createBankAccount(accountData);
      success("Account Added", "Bank account has been added successfully.");

      // Reset form and close modal
      setAccountForm({
        bankCode: "",
        accountNumber: "",
        accountType: "PERSONAL",
      });
      setResolvedAccountName("");
      setShowAddAccount(false);
      refetchBankAccounts();
    } catch (err: any) {
      error(
        "Failed to Add Account",
        err.message || "Could not add bank account."
      );
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    if (!confirm("Are you sure you want to delete this account?")) return;

    try {
      await deleteBankAccount(accountId);
      success("Account Deleted", "Bank account has been deleted successfully.");
      refetchBankAccounts();
    } catch (err: any) {
      error(
        "Failed to Delete",
        err.message || "Could not delete bank account."
      );
    }
  };

  const handleSetDefault = async (accountId: string) => {
    try {
      await setDefaultAccount(accountId);
      success("Default Set", "Default account has been updated.");
      refetchBankAccounts();
    } catch (err: any) {
      error(
        "Failed to Set Default",
        err.message || "Could not set default account."
      );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main Content */}
      <div
        className={`transition-all duration-300 ${
          sidebarCollapsed ? "ml-20" : "ml-[280px]"
        }`}
      >
        {/* Header */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
          <div className="px-6 py-[14px]">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
                <p className="text-gray-600">
                  Manage your account and bank details
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="p-6 max-w-4xl">
          <div className="space-y-8">
            {/* Personal Information */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-white rounded-xl border border-gray-200 p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <User className="w-6 h-6 text-gray-600" />
                  <h2 className="text-xl font-bold text-gray-900">
                    Personal Information
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name
                  </label>
                  <p className="text-gray-900 py-3">{user.fullName}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <div className="flex items-center space-x-2 py-3">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-900">{user.email}</span>
                    {user.emailVerified && (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <div className="flex items-center space-x-2 py-3">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-900">
                      {user.phone || "Not provided"}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Wallet Address
                    </label>
                    <span
                      onClick={() =>
                        isEditingWallet
                          ? setIsEditingWallet(false)
                          : setIsEditingWallet(true)
                      }
                      className="flex items-center space-x-2 bg-blue-600 cursor-pointer px-3 py-1 text-white rounded-md text-xs"
                    >
                      {isEditingWallet ? (
                        <X className="w-3 h-3" />
                      ) : (
                        <Edit3 className="w-3 h-3" />
                      )}
                      <span>{isEditingWallet ? "Cancel" : "Edit"}</span>
                    </span>
                  </div>
                  {isEditingWallet ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={walletAddress}
                        onChange={(e) => setWalletAddress(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                        placeholder="Enter StarkNet wallet address"
                      />
                      <div className="flex justify-end space-x-2">
                        <Button
                          size="sm"
                          onClick={handleWalletSubmit}
                          disabled={updateProfileLoading}
                          className="flex items-center space-x-2 bg-blue-600 cursor-pointer px-3 py-1 text-white rounded-md"
                        >
                          <span className="flex items-center gap-1">
                            {updateProfileLoading ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Save className="w-3 h-3" />
                            )}
                            <span>Save</span>
                          </span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2 py-3">
                      <Wallet className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-900 font-mono text-sm">
                        {user.walletAddress
                          ? `${user.walletAddress.slice(
                              0,
                              10
                            )}...${user.walletAddress.slice(-8)}`
                          : "Not connected"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Bank Accounts */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="bg-white rounded-xl border border-gray-200 p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <CreditCard className="w-6 h-6 text-gray-600" />
                  <h2 className="text-xl font-bold text-gray-900">
                    Bank Accounts
                  </h2>
                </div>
                <Button
                  onClick={() => setShowAddAccount(true)}
                  size="sm"
                  className="flex items-center space-x-2 bg-blue-600 cursor-pointer px-3 py-1 text-white rounded-md"
                >
                  <span className="flex gap-1 items-center">
                    <Plus className="w-4 h-4" />
                    <span>Add Account</span>
                  </span>
                </Button>
              </div>

              {bankAccountsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                  <span className="ml-2 text-gray-500">
                    Loading bank accounts...
                  </span>
                </div>
              ) : userBankAccounts && userBankAccounts.length > 0 ? (
                <div className="space-y-4">
                  {userBankAccounts.map((account: UserAccount) => (
                    <div
                      key={account.id}
                      className="border border-gray-200 rounded-lg p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Building className="w-6 h-6 text-blue-600" />
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold text-gray-900">
                                {account.bankName}
                              </h3>
                              {account.isDefault && (
                                <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                                  <Star className="w-3 h-3 mr-1" />
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="text-gray-600">
                              {account.accountName}
                            </p>
                            <p className="text-sm text-gray-500 font-mono">
                              *****{account.accountNumber.slice(-4)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {!account.isDefault && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleSetDefault(account.id)}
                            >
                              Set Default
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteAccount(account.id)}
                            className="bg-red-600 border-none rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">
                    No bank accounts added yet
                  </p>
                  <p className="text-sm text-gray-400">
                    Add a bank account to receive payments from trades
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        </main>
      </div>

      {/* Add Bank Account Modal */}
      {showAddAccount && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-xl max-w-md w-full p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">
                Add Bank Account
              </h3>
              <button
                onClick={() => setShowAddAccount(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bank
                </label>
                <select
                  value={accountForm.bankCode}
                  onChange={(e) =>
                    setAccountForm((prev) => ({
                      ...prev,
                      bankCode: e.target.value,
                    }))
                  }
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                >
                  <option value="">Select a bank</option>
                  {banks &&
                    banks.map((bank: Bank) => (
                      <option key={bank.code} value={bank.code}>
                        {bank.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Account Number
                </label>
                <input
                  type="text"
                  value={accountForm.accountNumber}
                  onChange={(e) =>
                    setAccountForm((prev) => ({
                      ...prev,
                      accountNumber: e.target.value,
                    }))
                  }
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                  placeholder="Enter 10-digit account number"
                  maxLength={10}
                />
              </div>

              {isResolvingAccount && (
                <div className="flex items-center space-x-2 text-blue-600">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Resolving account...</span>
                </div>
              )}

              {resolvedAccountName && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-800 font-medium">
                      {resolvedAccountName}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Account Type
                </label>
                <select
                  value={accountForm.accountType}
                  onChange={(e) =>
                    setAccountForm((prev) => ({
                      ...prev,
                      accountType: e.target.value as "PERSONAL" | "BUSINESS",
                    }))
                  }
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                >
                  <option value="PERSONAL">Personal</option>
                  <option value="BUSINESS">Business</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <Button
                onClick={handleAddBankAccount}
                disabled={createAccountLoading || !resolvedAccountName}
                size="md"
                className="flex items-center space-x-2 bg-blue-600 cursor-pointer px-3 py-1 text-white rounded-md"
              >
                <span className="flex items-center gap-1">
                  {createAccountLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>Add Account</span>
                </span>
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
