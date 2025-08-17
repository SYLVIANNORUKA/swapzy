"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  Wallet,
  Copy,
  ExternalLink,
  ArrowLeft,
  Shield,
  Timer,
  XCircle,
} from "lucide-react";
import { Sidebar } from "@/components";
import Button from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useApi, useMutation } from "@/hooks/useApi";
import { tradingApi } from "@/lib/api";
import { Order } from "@/types/api";

interface OrderStatus {
  orderId: string;
  status:
    | "PENDING"
    | "PAYMENT_CONFIRMED"
    | "STRK_PENDING"
    | "STRK_CONFIRMED"
    | "COMPLETED"
    | "CANCELLED"
    | "EXPIRED";
  nextAction: string;
  redirectTo: string;
  vendorWallet?: string;
  amountStrk?: number;
  expiresAt: string;
}

const OrderStatusPage = () => {
  const router = useRouter();
  const params = useParams();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { success, error } = useToast();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const orderId = params.id as string;
  const [orderStatus, setOrderStatus] = useState<OrderStatus | null>(null);
  const [transactionHash, setTransactionHash] = useState("");
  const [isSubmittingHash, setIsSubmittingHash] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);

  // Poll order status every 5 seconds
  const { data: statusData, refetch: refetchStatus } = useApi(
    () => tradingApi.getOrderStatus(orderId),
    [orderId]
  );

  // Set up polling interval
  useEffect(() => {
    if (!orderId || !isAuthenticated) return;

    const interval = setInterval(() => {
      refetchStatus();
    }, 5000);

    return () => clearInterval(interval);
  }, [orderId, isAuthenticated, refetchStatus]);

  // Submit transaction hash mutation
  const { mutate: submitTransactionHash, loading: submittingHash } =
    useMutation((hash: string) =>
      tradingApi.submitTransactionHash(orderId, hash)
    );

  // Update order status when data changes
  useEffect(() => {
    if (statusData) {
      setOrderStatus(statusData as OrderStatus);
    }
  }, [statusData]);

  // Calculate time remaining
  useEffect(() => {
    if (orderStatus?.expiresAt) {
      const interval = setInterval(() => {
        const now = new Date().getTime();
        const expiresAt = new Date(orderStatus.expiresAt).getTime();
        const remaining = Math.max(0, Math.floor((expiresAt - now) / 1000));
        setTimeRemaining(remaining);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [orderStatus?.expiresAt]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/auth/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // Handle transaction hash submission
  const handleSubmitTransactionHash = async () => {
    if (!transactionHash.trim()) {
      error("Transaction Hash Required", "Please enter the transaction hash");
      return;
    }

    try {
      setIsSubmittingHash(true);
      await submitTransactionHash(transactionHash);
      success(
        "Transaction Submitted",
        "Your transaction hash has been submitted successfully"
      );
      setTransactionHash("");
      refetchStatus();
    } catch (err: any) {
      error(
        "Submission Failed",
        err.message || "Failed to submit transaction hash"
      );
    } finally {
      setIsSubmittingHash(false);
    }
  };

  // Copy vendor wallet address
  const copyWalletAddress = () => {
    if (orderStatus?.vendorWallet) {
      navigator.clipboard.writeText(orderStatus.vendorWallet);
      success("Copied", "Vendor wallet address copied to clipboard");
    }
  };

  // Format time remaining
  const formatTimeRemaining = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  // Show loading state
  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  // Show loading while fetching order status
  if (!orderStatus) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Sidebar
          isCollapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        <div
          className={`transition-all duration-300 ${
            sidebarCollapsed ? "ml-20" : "ml-[280px]"
          }`}
        >
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
              <p className="text-gray-600">Loading order status...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const renderStatusContent = () => {
    switch (orderStatus.status) {
      case "PENDING":
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Waiting for Vendor Payment
            </h2>
            <p className="text-gray-600 mb-6">
              The vendor is transferring NGN to our secure account
            </p>

            {timeRemaining > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-center space-x-2 mb-2">
                  <Timer className="w-5 h-5 text-yellow-600" />
                  <span className="text-yellow-800 font-medium">
                    Time Remaining
                  </span>
                </div>
                <div className="text-2xl font-bold text-yellow-800">
                  {formatTimeRemaining(timeRemaining)}
                </div>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
              <h3 className="font-semibold text-blue-900 mb-4">
                What's Happening Now
              </h3>
              <div className="space-y-3 text-left">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">
                    1
                  </div>
                  <div>
                    <p className="text-blue-800 font-medium">
                      Vendor received your order
                    </p>
                    <p className="text-blue-600 text-sm">
                      The vendor has been notified with your bank account
                      details
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">
                    2
                  </div>
                  <div>
                    <p className="text-blue-800 font-medium">
                      Vendor is transferring NGN
                    </p>
                    <p className="text-blue-600 text-sm">
                      The vendor is sending NGN to our secure account
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mt-0.5">
                    3
                  </div>
                  <div>
                    <p className="text-blue-800 font-medium">
                      You'll send STRK USDT
                    </p>
                    <p className="text-blue-600 text-sm">
                      Once payment is confirmed, you'll send STRK to the vendor
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center space-x-4">
              <Button
                onClick={() => refetchStatus()}
                size="sm"
                className="flex items-center space-x-2 bg-blue-600 text-white"
              >
                <span className="flex items-center gap-1">
                  <RefreshCw className="w-4 h-4" />
                  <span>Refresh Status</span>
                </span>
              </Button>
            </div>
          </motion.div>
        );

      case "PAYMENT_CONFIRMED":
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Payment Received!
            </h2>
            <p className="text-gray-600 mb-6">
              The vendor has transferred NGN to our secure account. Now send
              STRK USDT to complete the order.
            </p>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
              <h3 className="font-semibold text-blue-900 mb-4">
                Send STRK USDT
              </h3>

              <div className="space-y-4">
                {orderStatus.amountStrk && (
                  <div>
                    <label className="block text-sm font-medium text-blue-800 mb-2">
                      Amount to Send
                    </label>
                    <div className="bg-white border border-blue-200 rounded-lg p-4">
                      <div className="text-2xl font-bold text-blue-900">
                        {orderStatus.amountStrk} STRK USDT
                      </div>
                      <div className="text-sm text-blue-600 mt-1">
                        Send exactly this amount to complete the order
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-blue-800 mb-2">
                    Vendor Wallet Address
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={orderStatus.vendorWallet || ""}
                      readOnly
                      className="flex-1 px-4 py-3 bg-white border border-blue-200 rounded-lg text-blue-900 focus:outline-none"
                    />
                    <Button
                      onClick={copyWalletAddress}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-blue-800 mb-2">
                    Transaction Hash
                  </label>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={transactionHash}
                      onChange={(e) => setTransactionHash(e.target.value)}
                      placeholder="Enter your STRK transaction hash"
                      className="w-full px-4 py-3 bg-white border border-blue-200 rounded-lg text-blue-900 focus:outline-none focus:border-blue-500"
                    />
                    <Button
                      onClick={handleSubmitTransactionHash}
                      disabled={submittingHash || !transactionHash.trim()}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    >
<div className="flex items-center justify-center gap-2">
{submittingHash ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Verifying Transaction...
                        </>
                      ) : (
                        "Submit Transaction Hash"
                      )}
</div>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-start space-x-3">
                <Shield className="w-5 h-5 text-blue-600 mt-0.5" />
                <div className="text-left">
                  <p className="text-blue-800 font-medium mb-1">Next Steps</p>
                  <ul className="text-blue-700 text-sm space-y-1">
                    <li>
                      • Send STRK USDT to the vendor's wallet address above
                    </li>
                    <li>• Copy the transaction hash from your wallet</li>
                    <li>• Paste and submit the transaction hash</li>
                    <li>
                      • The system will verify your transaction automatically
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        );

      case "STRK_PENDING":
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Transaction Verified!
            </h2>
            <p className="text-gray-600 mb-6">{orderStatus.nextAction}</p>

            <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-center space-x-2 mb-4">
                <CheckCircle className="w-6 h-6 text-green-600" />
                <span className="text-green-800 font-medium">
                  STRK Transaction Confirmed
                </span>
              </div>
              <p className="text-green-700 text-sm">
                Your STRK transaction has been verified successfully. The system is now processing the NGN transfer to your bank account. This usually takes a few minutes.
              </p>
            </div>
          </motion.div>
        );

      case "STRK_CONFIRMED":
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Processing Transaction
            </h2>
            <p className="text-gray-600 mb-6">{orderStatus.nextAction}</p>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-center space-x-2 mb-4">
                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                <span className="text-blue-800 font-medium">
                  Processing your order...
                </span>
              </div>
              <p className="text-blue-700 text-sm">
                Your STRK transaction has been confirmed. The system is now
                processing the final transfer. This usually takes a few minutes.
              </p>
            </div>
          </motion.div>
        );

      case "COMPLETED":
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Order Completed!
            </h2>
            <p className="text-gray-600 mb-6">{orderStatus.nextAction}</p>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-center space-x-2 mb-4">
                <CheckCircle className="w-6 h-6 text-blue-600" />
                <span className="text-blue-800 font-medium">
                  Transaction Successful
                </span>
              </div>
              <p className="text-blue-700">
                Your order has been completed successfully. The NGN payment will
                be transferred to your bank account shortly.
              </p>
            </div>

            <div className="flex items-center justify-center space-x-4">
              <Link href="/orders">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  View All Orders
                </Button>
              </Link>
              <Link href="/trade">
                <Button variant="outline">Create New Order</Button>
              </Link>
            </div>
          </motion.div>
        );

      case "CANCELLED":
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Order Cancelled
            </h2>
            <p className="text-gray-600 mb-6">{orderStatus.nextAction}</p>

            <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-center space-x-2 mb-4">
                <AlertCircle className="w-6 h-6 text-red-600" />
                <span className="text-red-800 font-medium">
                  Order Cancelled
                </span>
              </div>
              <p className="text-red-700">
                This order has been cancelled. This may be due to payment
                mismatch or other issues.
              </p>
            </div>

            <div className="flex items-center justify-center space-x-4">
              <Link href="/trade">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  Create New Order
                </Button>
              </Link>
              <Link href="/orders">
                <Button variant="outline">View All Orders</Button>
              </Link>
            </div>
          </motion.div>
        );

      case "EXPIRED":
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Timer className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Order Expired
            </h2>
            <p className="text-gray-600 mb-6">{orderStatus.nextAction}</p>

            <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-center space-x-2 mb-4">
                <Timer className="w-6 h-6 text-red-600" />
                <span className="text-red-800 font-medium">Time Expired</span>
              </div>
              <p className="text-red-700">
                This order has expired. The 15-minute time limit has passed
                without completion.
              </p>
            </div>

            <div className="flex items-center justify-center space-x-4">
              <Link href="/trade">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  Create New Order
                </Button>
              </Link>
            </div>
          </motion.div>
        );

      default:
        return (
          <div className="text-center">
            <p className="text-gray-600">Unknown order status</p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <div
        className={`transition-all duration-300 ${
          sidebarCollapsed ? "ml-20" : "ml-[280px]"
        }`}
      >
        {/* Header */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div>
                  <h1 className="text-xl font-bold text-gray-900">
                    Order Status
                  </h1>
                  <p className="text-sm text-gray-600">Order ID: {orderId}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="p-6">
          <div className="max-w-2xl mx-auto">{renderStatusContent()}</div>
        </main>
      </div>
    </div>
  );
};

export default OrderStatusPage;
