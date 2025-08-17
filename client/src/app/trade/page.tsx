"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Clock,
  Star,
  Shield,
  ChevronDown,
  Wallet,
  CreditCard,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Filter,
  Search,
  Loader2,
  X,
  SlidersHorizontal,
  SortAsc,
  SortDesc,
} from "lucide-react";
import { Sidebar } from "@/components";
import Button from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useApi, useMutation } from "@/hooks/useApi";
import { tradingApi, ratesApi, accountsApi } from "@/lib/api";
import {
  Listing,
  CreateOrderRequest,
  UserAccount,
  ListingsQuery,
} from "@/types/api";

const TradePage = () => {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { success, error } = useToast();
  const [activeTab, setActiveTab] = useState("sell"); // Default to sell since that's what backend supports
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [strkAmount, setStrkAmount] = useState(""); // Changed from tradeAmount to strkAmount
  const [selectedBankAccount, setSelectedBankAccount] = useState(""); // Changed from paymentMethod
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<ListingsQuery>({
    orderType: "BUY", // Only show vendors who want to BUY STRK USDT
    minRate: undefined,
    maxRate: undefined,
    minAmount: undefined,
    maxAmount: undefined,
    sortBy: "rate",
    sortOrder: "desc",
  });
  const [tempFilters, setTempFilters] = useState<ListingsQuery>({
    orderType: "BUY",
    minRate: undefined,
    maxRate: undefined,
    minAmount: undefined,
    maxAmount: undefined,
    sortBy: "rate",
    sortOrder: "desc",
  });
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch listings with filters
  const {
    data: listingsResponse,
    loading: listingsLoading,
    error: listingsError,
    refetch: refetchListings,
  } = useApi(() => tradingApi.getListings(appliedFilters), [appliedFilters]);

  // Fetch user's bank accounts
  const { data: userBankAccounts, loading: bankAccountsLoading } = useApi(
    () => accountsApi.getUserBankAccounts(),
    []
  );

  // Fetch current exchange rate
  const {
    data: currentRateData,
    loading: rateLoading,
    error: rateError,
  } = useApi(() => ratesApi.getCurrentRate());

  // Create order mutation
  const {
    mutate: createOrder,
    loading: orderLoading,
    error: orderError,
  } = useMutation(tradingApi.createOrder);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/auth/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // Show loading state
  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  // Handle potential API response structure
  const currentRate = currentRateData?.rate || 1558.75;
  const rateChange = 2.5; // Mock data for now since backend doesn't provide 24h change
  const listings = Array.isArray(listingsResponse) ? listingsResponse : [];

  const handleTradeClick = (listing: Listing) => {
    setSelectedListing(listing);
    setShowOrderForm(true);
  };

  const calculateNgnAmount = () => {
    if (!strkAmount || !selectedListing) return 0;
    // Calculate NGN amount user will receive: STRK amount × vendor rate
    return parseFloat(strkAmount) * selectedListing.rate;
  };

  // Filter functions
  const handleTempFilterChange = (key: keyof ListingsQuery, value: any) => {
    setTempFilters((prev) => ({
      ...prev,
      [key]: value === "" ? undefined : value,
    }));
  };

  const applyFilters = () => {
    setAppliedFilters(tempFilters);
  };

  const clearFilters = () => {
    const defaultFilters = {
      orderType: "BUY" as const,
      minRate: undefined,
      maxRate: undefined,
      minAmount: undefined,
      maxAmount: undefined,
      sortBy: "rate" as const,
      sortOrder: "desc" as const,
    };
    setAppliedFilters(defaultFilters);
    setTempFilters(defaultFilters);
    setSearchTerm("");
  };

  const hasActiveFilters = () => {
    return (
      appliedFilters.minRate !== undefined ||
      appliedFilters.maxRate !== undefined ||
      appliedFilters.minAmount !== undefined ||
      appliedFilters.maxAmount !== undefined ||
      searchTerm !== ""
    );
  };

  // Filter listings by search term
  const filteredListings = listings.filter((listing: Listing) => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      listing.vendor?.user?.fullName?.toLowerCase().includes(searchLower) ||
      listing.vendor?.businessName?.toLowerCase().includes(searchLower) ||
      listing.rate.toString().includes(searchTerm)
    );
  });

  const handleCreateOrder = async () => {
    if (!selectedListing || !strkAmount || !selectedBankAccount) {
      error("Missing Information", "Please fill in all required fields");
      return;
    }

    try {
      const orderData: CreateOrderRequest = {
        listingId: selectedListing.id,
        amountStrk: parseFloat(strkAmount),
        userBankAccountId: selectedBankAccount,
      };

      const newOrder = await createOrder(orderData);

      // Reset form and show success
      setSelectedListing(null);
      setShowOrderForm(false);
      setStrkAmount("");
      setSelectedBankAccount("");

      success(
        "Order Created Successfully!",
        `Your order to sell ${strkAmount} STRK USDT has been created.`
      );

      // Redirect to order status page immediately
      router.push(`/orders/${newOrder.transaction.id}`);
    } catch (err: any) {
      error(
        "Order Creation Failed",
        err.message ||
          "There was an error creating your order. Please try again."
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
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
          <div className="px-6 py-[14px]">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Sell STRK USDT
                </h1>
                <p className="text-gray-600">
                  Sell your STRK USDT to verified vendors for NGN
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Trading Panel */}
            <div className="lg:col-span-2">
              {/* Info Banner */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="mb-6"
              >
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <ArrowUpRight className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="font-medium text-blue-900">
                        Sell STRK USDT
                      </h3>
                      <p className="text-sm text-blue-700">
                        Select a vendor below to sell your STRK USDT for
                        Nigerian Naira (NGN)
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>

              <div className="flex items-center space-x-2 mb-5">
                <select
                  value={`${appliedFilters.sortBy}-${appliedFilters.sortOrder}`}
                  onChange={(e) => {
                    const [sortBy, sortOrder] = e.target.value.split("-");
                    handleTempFilterChange("sortBy", sortBy);
                    handleTempFilterChange("sortOrder", sortOrder);
                    // Apply sort immediately
                    setAppliedFilters((prev) => ({
                      ...prev,
                      sortBy: sortBy as any,
                      sortOrder: sortOrder as any,
                    }));
                  }}
                  className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                >
                  <option value="rate-desc">Rate: High to Low</option>
                  <option value="rate-asc">Rate: Low to High</option>
                  <option value="reputation-desc">
                    Reputation: High to Low
                  </option>
                  <option value="reputation-asc">
                    Reputation: Low to High
                  </option>
                  <option value="created-desc">Newest First</option>
                  <option value="created-asc">Oldest First</option>
                </select>
              </div>

              {/* Enhanced Filters */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3 }}
                className="mb-6"
              >
                {/* Search and Filter Controls */}
                <div className="flex items-center space-x-4 mb-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search vendors by name, business, or rate..."
                      className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <Button
                    onClick={() => {
                      if (!showFilters) {
                        // Initialize temp filters with current applied filters when opening
                        setTempFilters(appliedFilters);
                      }
                      setShowFilters(!showFilters);
                    }}
                    size="md"
                    className="flex items-center space-x-2 bg-blue-600 rounded-lg text-white"
                  >
                    <span className="flex items-center gap-1">
                      <SlidersHorizontal className="w-4 h-4" />
                      <span>Filters</span>
                      {hasActiveFilters() && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      )}
                    </span>
                  </Button>
                </div>

                {/* Advanced Filters Panel */}
                {showFilters && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-white border border-gray-200 rounded-xl p-6 mb-4"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-gray-900">
                        Advanced Filters
                      </h3>
                      {hasActiveFilters() && (
                        <Button
                          onClick={clearFilters}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 border-red-200"
                        >
                          <X className="w-4 h-4 mr-1" />
                          Clear All
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* Rate Range */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Rate Range (₦)
                        </label>
                        <div className="space-y-2">
                          <input
                            type="number"
                            placeholder="Min Rate"
                            value={tempFilters.minRate || ""}
                            onChange={(e) =>
                              handleTempFilterChange(
                                "minRate",
                                parseFloat(e.target.value) || undefined
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                          />
                          <input
                            type="number"
                            placeholder="Max Rate"
                            value={tempFilters.maxRate || ""}
                            onChange={(e) =>
                              handleTempFilterChange(
                                "maxRate",
                                parseFloat(e.target.value) || undefined
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      {/* Amount Range */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Amount Range (₦)
                        </label>
                        <div className="space-y-2">
                          <input
                            type="number"
                            placeholder="Min Amount"
                            value={tempFilters.minAmount || ""}
                            onChange={(e) =>
                              handleTempFilterChange(
                                "minAmount",
                                parseFloat(e.target.value) || undefined
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                          />
                          <input
                            type="number"
                            placeholder="Max Amount"
                            value={tempFilters.maxAmount || ""}
                            onChange={(e) =>
                              handleTempFilterChange(
                                "maxAmount",
                                parseFloat(e.target.value) || undefined
                              )
                            }
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      {/* Current Market Rate Info */}
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Current Market Rate
                        </label>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-blue-800">
                              Current Rate: ₦
                              {currentRate?.toLocaleString() || "0"}
                            </span>
                            <span className="text-xs text-blue-600">
                              {rateChange > 0 ? "+" : ""}
                              {rateChange}% (24h)
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Apply Filters Button */}
                    <div className="flex items-center justify-end space-x-3 mt-6 pt-4 border-t border-gray-200">
                      <Button onClick={() => setShowFilters(false)} size="sm">
                        Cancel
                      </Button>
                      <Button
                        onClick={applyFilters}
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Apply Filters
                      </Button>
                    </div>
                  </motion.div>
                )}
              </motion.div>

              {/* Listings */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                className="space-y-4"
              >
                {listingsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                  </div>
                ) : listingsError ? (
                  <div className="text-center py-8">
                    <p className="text-red-500">
                      Error loading listings: {listingsError}
                    </p>
                    <Button onClick={refetchListings} className="mt-4">
                      Try Again
                    </Button>
                  </div>
                ) : filteredListings.length ? (
                  filteredListings.map((listing: any, index: number) => (
                    <motion.div
                      key={listing.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: 0.1 * index }}
                      className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-all duration-300"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                            <span className="font-bold text-white text-lg">
                              {listing?.vendor?.user?.fullName?.charAt(0) ||
                                "V"}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold text-gray-900">
                                {listing?.vendor?.user?.fullName || "Vendor"}
                              </h3>
                              <Shield className="w-4 h-4 text-blue-500" />
                              <div className="w-2 h-2 rounded-full bg-green-500" />
                            </div>
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <div className="flex items-center space-x-1">
                                <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                <span>
                                  {listing?.vendor?.reputationScore || "5.0"}
                                </span>
                              </div>
                              <span>
                                {listing?.vendor?.totalTransactions || "0"}{" "}
                                trades
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-gray-900 mb-1">
                            ₦{listing?.rate?.toLocaleString() || "0"}
                          </div>
                          <div className="text-sm text-gray-500">
                            Available:{" "}
                            {listing?.maxAmount
                              ? `₦${listing.maxAmount.toLocaleString()}`
                              : "N/A"}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                          <span>
                            Limits: ₦
                            {listing?.minAmount?.toLocaleString() || "0"} - ₦
                            {listing?.maxAmount?.toLocaleString() || "0"}
                          </span>
                          <div className="flex items-center space-x-2">
                            <span className="bg-gray-100 px-2 py-1 rounded text-xs">
                              Bank Transfer
                            </span>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleTradeClick(listing)}
                          size="sm"
                          className="bg-blue-600 text-white"
                        >
                          Sell to this vendor
                        </Button>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    {searchTerm ? (
                      <>
                        <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 mb-2">
                          No vendors found matching "{searchTerm}"
                        </p>
                        <Button
                          onClick={clearFilters}
                          className="mt-4"
                          variant="outline"
                        >
                          Clear Filters
                        </Button>
                      </>
                    ) : hasActiveFilters() ? (
                      <>
                        <Filter className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 mb-2">
                          No vendors match your current filters
                        </p>
                        <Button
                          onClick={clearFilters}
                          className="mt-4"
                          variant="outline"
                        >
                          Clear Filters
                        </Button>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">
                          No vendors currently buying STRK USDT
                        </p>
                        <Button onClick={refetchListings} className="mt-4">
                          Refresh
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            </div>

            {/* Order Form Sidebar */}
            <div className="lg:col-span-1">
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.5 }}
                className="bg-white border border-gray-200 rounded-xl p-6 sticky top-8"
              >
                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  Sell STRK USDT
                </h3>

                {!showOrderForm ? (
                  <div className="text-center py-8">
                    <Wallet className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 mb-4">
                      Select a vendor to sell your STRK USDT
                    </p>
                  </div>
                ) : (
                  <form className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        STRK USDT Amount
                      </label>
                      <input
                        type="number"
                        value={strkAmount}
                        onChange={(e) => setStrkAmount(e.target.value)}
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500"
                        placeholder="Enter STRK USDT amount"
                        step="0.01"
                        min="0"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        You will receive (NGN)
                      </label>
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                        <div className="text-2xl font-bold text-gray-900">
                          ₦{calculateNgnAmount().toLocaleString()}
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          Rate: ₦
                          {selectedListing?.rate?.toLocaleString() || "0"} per
                          STRK USDT
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Your Bank Account
                      </label>
                      {bankAccountsLoading ? (
                        <div className="flex items-center justify-center p-4">
                          <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                          <span className="ml-2 text-gray-500">
                            Loading accounts...
                          </span>
                        </div>
                      ) : (
                        <select
                          value={selectedBankAccount}
                          onChange={(e) =>
                            setSelectedBankAccount(e.target.value)
                          }
                          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-blue-500"
                          disabled={
                            !userBankAccounts || userBankAccounts.length === 0
                          }
                        >
                          <option value="">Select your bank account</option>
                          {userBankAccounts &&
                            userBankAccounts.map((account: UserAccount) => (
                              <option key={account.id} value={account.id}>
                                {account.bankName} - *****
                                {account.accountNumber.slice(-4)}
                                {account.isDefault ? " (Default)" : ""}
                              </option>
                            ))}
                        </select>
                      )}
                      {!bankAccountsLoading &&
                        (!userBankAccounts ||
                          userBankAccounts.length === 0) && (
                          <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <p className="text-sm text-yellow-800">
                              You need to add a bank account before creating
                              orders.{" "}
                              <Link
                                href="/profile"
                                className="text-blue-600 hover:text-blue-700 underline"
                              >
                                Add bank account
                              </Link>
                            </p>
                          </div>
                        )}
                      <p className="text-xs text-gray-500 mt-2">
                        You'll receive NGN in the selected account after the
                        transaction is completed.
                      </p>
                    </div>

                    {orderError && (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                        <div className="flex items-center space-x-3">
                          <AlertCircle className="w-5 h-5 text-red-500" />
                          <p className="text-red-700 text-sm">{orderError}</p>
                        </div>
                      </div>
                    )}

                    <Button
                      onClick={handleCreateOrder}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                      size="md"
                      disabled={
                        orderLoading || !strkAmount || !selectedBankAccount
                      }
                    >
                      <span className="flex items-center gap-1">
                        {orderLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          "Sell STRK USDT"
                        )}
                      </span>
                    </Button>

                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                      <div className="flex items-start space-x-3">
                        <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                        <div className="text-sm">
                          <p className="text-yellow-800 font-medium mb-1">
                            Trading Process
                          </p>
                          <p className="text-yellow-700">
                            1. Vendor pays NGN to your bank account
                            <br />
                            2. You send STRK USDT to vendor's wallet
                            <br />
                            3. Transaction completes automatically
                          </p>
                        </div>
                      </div>
                    </div>
                  </form>
                )}
              </motion.div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default TradePage;
