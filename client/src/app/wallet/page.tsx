'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Wallet, CreditCard, ArrowUpRight, ArrowDownLeft, Copy, 
  Eye, EyeOff, Plus, RefreshCw, Download, Filter, Search,
  CheckCircle, Clock, AlertCircle, Building2, QrCode, Send, Loader2
} from 'lucide-react';
import { BackgroundWithNoise } from '@/components';
import Button from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useApi, useMutation } from '@/hooks/useApi';
import { userApi, accountsApi } from '@/lib/api';
import { Transaction, VirtualAccount, TransactionsQuery } from '@/types/api';

const WalletPage = () => {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [showBalance, setShowBalance] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [transactionFilters, setTransactionFilters] = useState<TransactionsQuery>({});

  // Fetch wallet balance
  const { 
    data: walletBalance, 
    loading: balanceLoading, 
    error: balanceError,
    refetch: refetchBalance 
  } = useApi(() => userApi.getWalletBalance());

  // Fetch virtual accounts
  const { 
    data: virtualAccounts, 
    loading: accountsLoading, 
    error: accountsError,
    refetch: refetchAccounts 
  } = useApi(() => accountsApi.getVirtualAccounts());

  // Fetch transactions
  const { 
    data: transactionsResponse, 
    loading: transactionsLoading, 
    error: transactionsError,
    refetch: refetchTransactions 
  } = useApi(() => userApi.getTransactions(transactionFilters), [transactionFilters]);

  // Create virtual account mutation
  const { 
    mutate: createVirtualAccount, 
    loading: createAccountLoading, 
    error: createAccountError 
  } = useMutation(accountsApi.createVirtualAccount);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login');
    }
  }, [authLoading, isAuthenticated, router]);

  // Show loading state
  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      </div>
    );
  }

  const transactions = transactionsResponse || [];

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'deposit':
        return <ArrowDownLeft className="w-5 h-5 text-green-400" />;
      case 'withdrawal':
        return <ArrowUpRight className="w-5 h-5 text-red-400" />;
      case 'trade':
        return <RefreshCw className="w-5 h-5 text-blue-400" />;
      default:
        return <RefreshCw className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-400" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // TODO: Show toast notification
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white relative overflow-hidden">
      
      {/* Background with noise */}
      <BackgroundWithNoise />
      
      {/* Header */}
      <header className="relative z-50 bg-black/40 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-8">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center transform rotate-45">
                  <div className="w-3 h-3 bg-white rounded-sm transform -rotate-45"></div>
                </div>
                <h1 className="font-heading text-2xl font-bold text-white">Swapzy</h1>
              </div>
              <nav className="hidden md:flex items-center space-x-6">
                <Link href="/dashboard" className="text-gray-400 hover:text-white transition-colors">Dashboard</Link>
                <Link href="/trade" className="text-gray-400 hover:text-white transition-colors">Trade</Link>
                <Link href="/orders" className="text-gray-400 hover:text-white transition-colors">Orders</Link>
                <Link href="/wallet" className="text-white font-medium">Wallet</Link>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" disabled={balanceLoading}>
                {balanceLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 mr-2" />
                )}
                {balanceLoading ? 'Loading...' : 'Export'}
              </Button>
              <Link href="/trade">
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Deposit
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        
        {/* Wallet Overview */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-heading text-3xl font-bold mb-2">My Wallet</h2>
              <p className="text-gray-400">Manage your funds and virtual accounts</p>
            </div>
            <button 
              onClick={() => setShowBalance(!showBalance)}
              className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors"
            >
              {showBalance ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              <span>{showBalance ? 'Hide' : 'Show'} Balance</span>
            </button>
          </div>
        </motion.div>

        {/* Balance Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
        >
          {/* Total Portfolio Value */}
          <div className="bg-gradient-to-br from-blue-500/20 to-purple-500/20 backdrop-blur-sm border border-blue-500/20 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <Wallet className="w-8 h-8 text-blue-400" />
              <span className="text-green-400 text-sm font-medium">+12.5%</span>
            </div>
            <h3 className="text-lg text-gray-300 mb-2">Total Portfolio Value</h3>
            <div className="text-3xl font-bold text-white">
              {balanceLoading ? (
                <Loader2 className="w-8 h-8 animate-spin" />
              ) : showBalance ? (
                `₦${walletBalance?.totalValue?.toLocaleString() || '0'}`
              ) : (
                '₦••••••••'
              )}
            </div>
          </div>

          {/* NGN Balance */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">₦</span>
              </div>
              <span className="text-green-400 text-sm font-medium">+8.2%</span>
            </div>
            <h3 className="text-lg text-gray-300 mb-2">NGN Balance</h3>
            <div className="text-2xl font-bold text-white">
              {balanceLoading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : showBalance ? (
                `₦${walletBalance?.ngnBalance?.toLocaleString() || '0'}`
              ) : (
                '₦••••••••'
              )}
            </div>
          </div>

          {/* USDT Balance */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xs">USDT</span>
              </div>
              <span className="text-blue-400 text-sm font-medium">+3.1%</span>
            </div>
            <h3 className="text-lg text-gray-300 mb-2">USDT Balance</h3>
            <div className="text-2xl font-bold text-white">
              {balanceLoading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : showBalance ? (
                `${walletBalance?.usdtBalance || '0'} USDT`
              ) : (
                '••••••• USDT'
              )}
            </div>
          </div>
        </motion.div>

        {/* Tab Navigation */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mb-8"
        >
          <div className="flex bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-2">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex-1 py-3 px-6 rounded-xl font-medium transition-all duration-300 ${
                activeTab === 'overview' 
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('accounts')}
              className={`flex-1 py-3 px-6 rounded-xl font-medium transition-all duration-300 ${
                activeTab === 'accounts' 
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Virtual Accounts
            </button>
            <button
              onClick={() => setActiveTab('transactions')}
              className={`flex-1 py-3 px-6 rounded-xl font-medium transition-all duration-300 ${
                activeTab === 'transactions' 
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Transactions
            </button>
          </div>
        </motion.div>

        {/* Tab Content */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        >
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Quick Actions */}
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                <h3 className="font-heading text-xl font-bold mb-6">Quick Actions</h3>
                <div className="grid grid-cols-2 gap-4">
                  <Link href="/trade">
                    <Button className="h-20 flex-col space-y-2 w-full" disabled={balanceLoading}>
                      {balanceLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <ArrowDownLeft className="w-6 h-6" />
                      )}
                      <span>{balanceLoading ? 'Loading...' : 'Deposit'}</span>
                    </Button>
                  </Link>
                  <Link href="/trade">
                    <Button variant="outline" className="h-20 flex-col space-y-2 w-full" disabled={balanceLoading}>
                      {balanceLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        <ArrowUpRight className="w-6 h-6" />
                      )}
                      <span>{balanceLoading ? 'Loading...' : 'Withdraw'}</span>
                    </Button>
                  </Link>
                  <Button variant="outline" className="h-20 flex-col space-y-2" disabled={balanceLoading}>
                    {balanceLoading ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <Send className="w-6 h-6" />
                    )}
                    <span>{balanceLoading ? 'Loading...' : 'Send'}</span>
                  </Button>
                  <Button variant="outline" className="h-20 flex-col space-y-2" disabled={balanceLoading}>
                    {balanceLoading ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <QrCode className="w-6 h-6" />
                    )}
                    <span>{balanceLoading ? 'Loading...' : 'Receive'}</span>
                  </Button>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                <h3 className="font-heading text-xl font-bold mb-6">Recent Activity</h3>
                <div className="space-y-4">
                  {transactionsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                    </div>
                  ) : transactions.length ? (
                    transactions.slice(0, 4).map((transaction: Transaction, index: number) => (
                    <div key={transaction.id} className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center">
                        {getTransactionIcon(transaction.type)}
                      </div>
                                              <div className="flex-1">
                          <p className="font-medium text-white">{transaction.description}</p>
                          <p className="text-sm text-gray-400">
                            {new Date(transaction.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-white">
                            {transaction.currency === 'NGN' ? '₦' : ''}{transaction.amount.toLocaleString()}
                            {transaction.currency === 'USDT' ? ' USDT' : ''}
                          </p>
                          {getStatusIcon(transaction.status)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-gray-400">No recent transactions</p>
                    </div>
                  )}
                  </div>
              </div>
            </div>
          )}

          {activeTab === 'accounts' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-xl font-bold">Virtual NGN Accounts</h3>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Account
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {accountsLoading ? (
                  <div className="flex items-center justify-center py-8 col-span-2">
                    <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                  </div>
                ) : virtualAccounts?.length ? (
                  virtualAccounts.map((account: VirtualAccount) => (
                  <div key={account.id} className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <Building2 className="w-8 h-8 text-blue-400" />
                        <div>
                          <h4 className="font-semibold text-white">{account.bankName}</h4>
                          <p className="text-sm text-gray-400">{account.type}</p>
                        </div>
                      </div>
                      <span className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-sm">
                        {account.status}
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Account Number</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-white">{account.accountNumber}</span>
                          <button 
                            onClick={() => copyToClipboard(account.accountNumber)}
                            className="p-1 text-gray-400 hover:text-white transition-colors"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Account Name</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-white">{account.accountName}</span>
                          <button 
                            onClick={() => copyToClipboard(account.accountName)}
                            className="p-1 text-gray-400 hover:text-white transition-colors"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  ))
                ) : (
                  <div className="text-center py-8 col-span-2">
                    <p className="text-gray-400">No virtual accounts found</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-xl font-bold">Transaction History</h3>
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Search transactions..."
                      className="pl-12 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-400/50"
                    />
                  </div>
                  <Button variant="outline" size="sm">
                    <Filter className="w-4 h-4 mr-2" />
                    Filter
                  </Button>
                </div>
              </div>

              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-white/5 border-b border-white/10">
                      <tr>
                        <th className="text-left py-4 px-6 font-medium text-gray-300">Type</th>
                        <th className="text-left py-4 px-6 font-medium text-gray-300">Description</th>
                        <th className="text-left py-4 px-6 font-medium text-gray-300">Amount</th>
                        <th className="text-left py-4 px-6 font-medium text-gray-300">Status</th>
                        <th className="text-left py-4 px-6 font-medium text-gray-300">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((transaction: Transaction) => (
                        <tr key={transaction.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="py-4 px-6">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-white/5 rounded-lg flex items-center justify-center">
                                {getTransactionIcon(transaction.type)}
                              </div>
                              <span className="capitalize text-white">{transaction.type}</span>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div>
                              <p className="text-white">{transaction.description}</p>
                              <p className="text-sm text-gray-400 font-mono">{transaction.reference}</p>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <span className="font-medium text-white">
                              {transaction.currency === 'NGN' ? '₦' : ''}{transaction.amount.toLocaleString()}
                              {transaction.currency === 'USDT' ? ' USDT' : ''}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center space-x-2">
                              {getStatusIcon(transaction.status)}
                              <span className="capitalize text-white">{transaction.status}</span>
                            </div>
                          </td>
                                                      <td className="py-4 px-6 text-gray-400">
                              {new Date(transaction.createdAt).toLocaleDateString()}
                            </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
};

export default WalletPage; 