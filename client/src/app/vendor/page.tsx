"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Store,
  CheckCircle,
  AlertCircle,
  Loader2,
  DollarSign,
  Users,
  Star,
  Edit3,
  X,
  Building,
  TrendingUp,
  Plus,
  List,
  Trash2,
  Eye,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { Sidebar } from "@/components";
import Button from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useApi, useMutation } from "@/hooks/useApi";
import { vendorApi, ratesApi } from "@/lib/api";
import {
  VendorStatusResponse,
  Vendor,
  Listing,
  CreateListingRequest,
  UpdateListingRequest,
  VendorRateLimits,
} from "@/types/api";

const VendorPage = () => {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { success, error } = useToast();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Listing management state
  const [showCreateListing, setShowCreateListing] = useState(false);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [listingForm, setListingForm] = useState({
    orderType: "BUY" as "BUY" | "SELL",
    rate: "",
    minAmount: "",
    maxAmount: "",
  });
  const [rateLimits, setRateLimits] = useState<VendorRateLimits | null>(null);
  const [loadingRateLimits, setLoadingRateLimits] = useState(false);

  // Fetch vendor status
  const {
    data: vendorStatus,
    loading: statusLoading,
    refetch: refetchStatus,
  } = useApi(() => vendorApi.getStatus(), []);

  // Fetch vendor listings
  const {
    data: listings,
    loading: listingsLoading,
    refetch: refetchListings,
  } = useApi(() => {
    if (vendorStatus?.hasVendorProfile) {
      return vendorApi.getMyListings();
    }
    return Promise.resolve({ data: [] });
  }, [vendorStatus?.hasVendorProfile]);

  // Mutations
  const { mutate: becomeVendor, loading: becomingVendor } = useMutation(
    vendorApi.becomeVendor
  );

  const { mutate: createListing, loading: creatingListing } = useMutation(
    vendorApi.createListing
  );
  const { mutate: updateListing, loading: updatingListing } = useMutation(
    (data: any) => vendorApi.updateListing(data.listingId, data.updateData)
  );
  const { mutate: deleteListing, loading: deletingListing } = useMutation(
    vendorApi.deleteListing
  );

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/auth/login";
    }
  }, [authLoading, isAuthenticated]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  const handleBecomeVendor = async () => {
    try {
      await becomeVendor({});
      success(
        "Vendor Application Successful!",
        "You have successfully become a vendor with Paystack integration."
      );
      refetchStatus();
    } catch (err: any) {
      error(
        "Vendor Application Failed",
        err.message || "Failed to process vendor application."
      );
    }
  };

  // Fetch rate limits for listing creation
  const fetchRateLimits = async () => {
    try {
      setLoadingRateLimits(true);
      const response = await ratesApi.getVendorRateLimits();
      setRateLimits(response.data);
    } catch (err: any) {
      error(
        "Failed to Load Rate Limits",
        err.message || "Could not fetch current rate limits."
      );
    } finally {
      setLoadingRateLimits(false);
    }
  };

  // Handle opening create listing modal
  const handleOpenCreateListing = () => {
    setShowCreateListing(true);
    fetchRateLimits();
  };

  // Listing management handlers
  const handleCreateListing = async () => {
    try {
      const listingData: CreateListingRequest = {
        orderType: listingForm.orderType,
        rate: parseFloat(listingForm.rate),
        minAmount: parseFloat(listingForm.minAmount),
        maxAmount: parseFloat(listingForm.maxAmount),
      };

      // Validate amounts
      if (listingData.minAmount >= listingData.maxAmount) {
        error(
          "Validation Error",
          "Minimum amount must be less than maximum amount."
        );
        return;
      }

      if (
        listingData.rate <= 0 ||
        listingData.minAmount <= 0 ||
        listingData.maxAmount <= 0
      ) {
        error("Validation Error", "All amounts must be greater than zero.");
        return;
      }

      // Validate rate is within allowed bounds
      if (rateLimits) {
        if (
          listingData.rate < rateLimits.minAllowedRate ||
          listingData.rate > rateLimits.maxAllowedRate
        ) {
          error(
            "Invalid Rate",
            `Rate must be between ₦${rateLimits.minAllowedRate} and ₦${rateLimits.maxAllowedRate}`
          );
          return;
        }
      }

      await createListing(listingData);
      success("Listing Created", "Your listing has been created successfully.");
      setShowCreateListing(false);
      setListingForm({
        orderType: "BUY",
        rate: "",
        minAmount: "",
        maxAmount: "",
      });
      setRateLimits(null);
      refetchListings();
    } catch (err: any) {
      error("Creation Failed", err.message || "Failed to create listing.");
    }
  };

  const handleEditListing = (listing: Listing) => {
    setEditingListing(listing);
    setListingForm({
      orderType: listing.orderType,
      rate: listing.rate.toString(),
      minAmount: listing.minAmount.toString(),
      maxAmount: listing.maxAmount.toString(),
    });
    // Fetch rate limits for editing as well
    fetchRateLimits();
  };

  const handleUpdateListing = async () => {
    if (!editingListing) return;

    try {
      const updateData: UpdateListingRequest = {};

      if (listingForm.rate) updateData.rate = parseFloat(listingForm.rate);
      if (listingForm.minAmount)
        updateData.minAmount = parseFloat(listingForm.minAmount);
      if (listingForm.maxAmount)
        updateData.maxAmount = parseFloat(listingForm.maxAmount);

      // Validate amounts
      if (
        updateData.minAmount &&
        updateData.maxAmount &&
        updateData.minAmount >= updateData.maxAmount
      ) {
        error(
          "Validation Error",
          "Minimum amount must be less than maximum amount."
        );
        return;
      }

      await updateListing({
        listingId: editingListing.id,
        updateData,
      });

      success("Listing Updated", "Your listing has been updated successfully.");
      setEditingListing(null);
      setListingForm({
        orderType: "BUY",
        rate: "",
        minAmount: "",
        maxAmount: "",
      });
      setRateLimits(null);
      refetchListings();
    } catch (err: any) {
      error("Update Failed", err.message || "Failed to update listing.");
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    if (!confirm("Are you sure you want to delete this listing?")) return;

    try {
      await deleteListing(listingId);
      success("Listing Deleted", "Your listing has been deleted successfully.");
      refetchListings();
    } catch (err: any) {
      error("Deletion Failed", err.message || "Failed to delete listing.");
    }
  };

  const handleToggleListingStatus = async (listing: Listing) => {
    try {
      await updateListing({
        listingId: listing.id,
        updateData: { isActive: !listing.isActive },
      });

      success(
        listing.isActive ? "Listing Deactivated" : "Listing Activated",
        `Your listing has been ${
          listing.isActive ? "deactivated" : "activated"
        } successfully.`
      );
      refetchListings();
    } catch (err: any) {
      error("Update Failed", err.message || "Failed to update listing status.");
    }
  };

  const canBecomeVendor = vendorStatus && !vendorStatus.isVendor && user?.phone;
  const isVendor = vendorStatus?.isVendor;
  const hasVendorProfile = vendorStatus?.hasVendorProfile;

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
                <h1 className="text-2xl font-bold text-gray-900">
                  Vendor Portal
                </h1>
                <p className="text-gray-600">
                  Manage your vendor status and trading profile
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="p-6 max-w-4xl">
          {statusLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          ) : (
            <div className="space-y-8">
              {/* Vendor Status Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="bg-white rounded-xl border border-gray-200 p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <Store className="w-6 h-6 text-gray-600" />
                    <h2 className="text-xl font-bold text-gray-900">
                      Vendor Status
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      {isVendor ? (
                        <CheckCircle className="w-8 h-8 text-green-500" />
                      ) : (
                        <AlertCircle className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <h3 className="font-semibold text-gray-900">
                      Vendor Status
                    </h3>
                    <p className="text-sm text-gray-600">
                      {isVendor ? "Active Vendor" : "Not a Vendor"}
                    </p>
                  </div>

                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      {vendorStatus?.hasPaystackIntegration ? (
                        <CheckCircle className="w-8 h-8 text-green-500" />
                      ) : (
                        <AlertCircle className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <h3 className="font-semibold text-gray-900">
                      Payment Integration
                    </h3>
                    <p className="text-sm text-gray-600">
                      {vendorStatus?.hasPaystackIntegration
                        ? "Paystack Connected"
                        : "Not Connected"}
                    </p>
                  </div>

                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-center mb-2">
                      {hasVendorProfile ? (
                        <CheckCircle className="w-8 h-8 text-green-500" />
                      ) : (
                        <AlertCircle className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <h3 className="font-semibold text-gray-900">
                      Profile Setup
                    </h3>
                    <p className="text-sm text-gray-600">
                      {hasVendorProfile
                        ? "Profile Complete"
                        : "Profile Incomplete"}
                    </p>
                  </div>
                </div>

                {/* Become Vendor Section */}
                {!isVendor && (
                  <div className="mt-6 p-6 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-start space-x-4">
                      <Building className="w-6 h-6 text-blue-600 mt-1" />
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          Become a Vendor
                        </h3>
                        <p className="text-gray-600 mb-4">
                          Join our vendor program to start trading STRK USDT
                          with customers. You'll get Paystack integration for
                          seamless payments and access to our trading platform.
                        </p>

                        {!user?.phone ? (
                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                            <div className="flex items-center space-x-2">
                              <AlertCircle className="w-5 h-5 text-yellow-600" />
                              <p className="text-yellow-800 text-sm">
                                Please add a phone number to your profile before
                                becoming a vendor.
                              </p>
                            </div>
                          </div>
                        ) : (
                          <Button
                            onClick={handleBecomeVendor}
                            disabled={becomingVendor || !canBecomeVendor}
                            size="md"
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            <span className="flex items-center gap-1">
                              {becomingVendor ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                  Processing...
                                </>
                              ) : (
                                "Become a Vendor"
                              )}
                              ß
                            </span>
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>

              {/* Vendor Profile Management */}
              {hasVendorProfile && vendorStatus?.vendor && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="bg-white rounded-xl border border-gray-200 p-6"
                >
                  <div className="flex items-center space-x-3 mb-6">
                    <TrendingUp className="w-6 h-6 text-gray-600" />
                    <h2 className="text-xl font-bold text-gray-900">
                      Vendor Profile
                    </h2>
                  </div>

                  {/* Vendor Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <Star className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <h3 className="font-semibold text-gray-900">
                        Reputation
                      </h3>
                      <p className="text-2xl font-bold text-green-600">
                        {vendorStatus.vendor.reputationScore || 0}/5
                      </p>
                    </div>

                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <Users className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <h3 className="font-semibold text-gray-900">
                        Total Trades
                      </h3>
                      <p className="text-2xl font-bold text-blue-600">
                        {vendorStatus.vendor.totalTransactions || 0}
                      </p>
                    </div>

                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <DollarSign className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                      <h3 className="font-semibold text-gray-900">Status</h3>
                      <p
                        className={`text-sm font-semibold ${
                          vendorStatus.vendor.approvalStatus === "APPROVED"
                            ? "text-green-600"
                            : vendorStatus.vendor.approvalStatus === "PENDING"
                            ? "text-yellow-600"
                            : "text-red-600"
                        }`}
                      >
                        {vendorStatus.vendor.approvalStatus}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Listing Management */}
              {hasVendorProfile && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.4 }}
                  className="bg-white rounded-xl border border-gray-200 p-6"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3">
                      <List className="w-6 h-6 text-gray-600" />
                      <h2 className="text-xl font-bold text-gray-900">
                        Manage Listings
                      </h2>
                    </div>
                    <Button
                      onClick={handleOpenCreateListing}
                      size="sm"
                      className="flex items-center space-x-2 bg-blue-600 text-white"
                    >
                      <span className="flex items-center gap-1">
                        <Plus className="w-4 h-4" />
                        <span>Create Listing</span>
                      </span>
                    </Button>
                  </div>

                  {/* Create Listing Modal/Form */}
                  {(showCreateListing || editingListing) && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                      <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-bold text-gray-900">
                            {editingListing
                              ? "Edit Listing"
                              : "Create New Listing"}
                          </h3>
                          <button
                            onClick={() => {
                              setShowCreateListing(false);
                              setEditingListing(null);
                              setListingForm({
                                orderType: "BUY",
                                rate: "",
                                minAmount: "",
                                maxAmount: "",
                              });
                              setRateLimits(null);
                            }}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>

                        <div className="space-y-4">
                          {!editingListing && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Order Type
                              </label>
                              <select
                                value={listingForm.orderType}
                                onChange={(e) =>
                                  setListingForm((prev) => ({
                                    ...prev,
                                    orderType: e.target.value as "BUY" | "SELL",
                                  }))
                                }
                                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                              >
                                <option value="BUY">
                                  Buy STRK USDT (from users)
                                </option>
                                <option value="SELL">
                                  Sell STRK USDT (to users)
                                </option>
                              </select>
                            </div>
                          )}

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Exchange Rate (USD to NGN)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={listingForm.rate}
                              onChange={(e) =>
                                setListingForm((prev) => ({
                                  ...prev,
                                  rate: e.target.value,
                                }))
                              }
                              min={rateLimits?.minAllowedRate}
                              max={rateLimits?.maxAllowedRate}
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                              placeholder="Enter exchange rate"
                            />
                            {loadingRateLimits ? (
                              <div className="flex items-center mt-2 text-sm text-gray-600">
                                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                Loading rate limits...
                              </div>
                            ) : rateLimits ? (
                              <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                <div className="text-sm text-blue-800">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-medium">
                                      Rate Guidelines:
                                    </span>
                                    <span className="text-xs text-blue-600">
                                      ±{rateLimits.leveragePercentage}% leverage
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-2 text-xs">
                                    <div>
                                      <span className="text-blue-600">
                                        Min:
                                      </span>{" "}
                                      ₦{rateLimits.minAllowedRate}
                                    </div>
                                    <div>
                                      <span className="text-blue-600">
                                        Current:
                                      </span>{" "}
                                      ₦{rateLimits.currentRate}
                                    </div>
                                    <div>
                                      <span className="text-blue-600">
                                        Max:
                                      </span>{" "}
                                      ₦{rateLimits.maxAllowedRate}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ) : null}
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Minimum Amount (NGN)
                            </label>
                            <input
                              type="number"
                              value={listingForm.minAmount}
                              onChange={(e) =>
                                setListingForm((prev) => ({
                                  ...prev,
                                  minAmount: e.target.value,
                                }))
                              }
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                              placeholder="Enter minimum amount"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Maximum Amount (NGN)
                            </label>
                            <input
                              type="number"
                              value={listingForm.maxAmount}
                              onChange={(e) =>
                                setListingForm((prev) => ({
                                  ...prev,
                                  maxAmount: e.target.value,
                                }))
                              }
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                              placeholder="Enter maximum amount"
                            />
                          </div>
                        </div>

                        <div className="flex space-x-3 mt-6">
                          <Button
                            onClick={() => {
                              setShowCreateListing(false);
                              setEditingListing(null);
                              setListingForm({
                                orderType: "BUY",
                                rate: "",
                                minAmount: "",
                                maxAmount: "",
                              });
                              setRateLimits(null);
                            }}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={
                              editingListing
                                ? handleUpdateListing
                                : handleCreateListing
                            }
                            disabled={
                              editingListing
                                ? updatingListing
                                : creatingListing ||
                                  !listingForm.rate ||
                                  !listingForm.minAmount ||
                                  !listingForm.maxAmount
                            }
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            <span className="flex items-center gap-1">
                              {(
                                editingListing
                                  ? updatingListing
                                  : creatingListing
                              ) ? (
                                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                              ) : null}
                              {editingListing ? "Update" : "Create"} Listing
                            </span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Listings List */}
                  <div className="space-y-4">
                    {listingsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                      </div>
                    ) : listings && listings.length > 0 ? (
                      listings.map((listing) => (
                        <div
                          key={listing.id}
                          className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-2">
                                <span
                                  className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                    listing.orderType === "BUY"
                                      ? "bg-green-100 text-green-800"
                                      : "bg-blue-100 text-blue-800"
                                  }`}
                                >
                                  {listing.orderType === "BUY"
                                    ? "Buying"
                                    : "Selling"}{" "}
                                  STRK USDT
                                </span>
                                <span
                                  className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                    listing.isActive
                                      ? "bg-green-100 text-green-800"
                                      : "bg-gray-100 text-gray-800"
                                  }`}
                                >
                                  {listing.isActive ? "Active" : "Inactive"}
                                </span>
                              </div>
                              <div className="grid grid-cols-3 gap-4 text-sm">
                                <div>
                                  <span className="text-gray-500">Rate:</span>
                                  <p className="font-semibold">
                                    ₦{listing.rate}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-gray-500">
                                    Min Amount:
                                  </span>
                                  <p className="font-semibold">
                                    ₦{listing.minAmount.toLocaleString()}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-gray-500">
                                    Max Amount:
                                  </span>
                                  <p className="font-semibold">
                                    ₦{listing.maxAmount.toLocaleString()}
                                  </p>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2 ml-4">
                              <button
                                onClick={() =>
                                  handleToggleListingStatus(listing)
                                }
                                className="text-gray-400 hover:text-gray-600"
                                title={
                                  listing.isActive ? "Deactivate" : "Activate"
                                }
                              >
                                {listing.isActive ? (
                                  <ToggleRight className="w-5 h-5 text-green-600" />
                                ) : (
                                  <ToggleLeft className="w-5 h-5 text-gray-400" />
                                )}
                              </button>
                              <button
                                onClick={() => handleEditListing(listing)}
                                className="text-gray-400 hover:text-blue-600"
                                title="Edit listing"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteListing(listing.id)}
                                className="text-gray-400 hover:text-red-600"
                                title="Delete listing"
                                disabled={deletingListing}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <List className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <p>
                          No listings yet. Create your first listing to start
                          trading!
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default VendorPage;
