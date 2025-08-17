import { PrismaClient } from '@prisma/client';
import { OrderService } from './orderService';
import { PaystackService } from './paystackService';
import { Provider, num, RpcProvider } from 'starknet';

const prisma = new PrismaClient();

export interface TransactionVerification {
  isValid: boolean;
  transaction?: any;
  error?: string;
  details?: {
    sender: string;
    recipient: string;
    amount: string;
    tokenContract: string;
    status: string;
  };
}

export class StarknetService {
  // USDT contract address on StarkNet (matches the format in starknet.js events)
  private static readonly USDT_CONTRACT = process.env.STARKNET_USDT_CONTRACT_ADDRESS || '0x68f5c6a61780768455de69077e07e89787839bf8166decfbf92b645209c0fb8';
  
  // StarkNet provider
  private static provider = new RpcProvider({
    nodeUrl: process.env.STARKNET_RPC_URL || 'https://starknet-mainnet.public.blastapi.io'
  });

  // Transfer event selector (keccak of "Transfer")
  private static readonly TRANSFER_SELECTOR = '0x99cd8bde557814842a3121e8ddfd433a539b8c9f14bf31ebf108d12e6196e9';

  // Verify USDT transaction using starknet.js
  static async verifyTransaction(
    transactionHash: string,
    expectedSender: string,
    expectedRecipient: string,
    expectedAmount: number
  ): Promise<TransactionVerification> {
    try {
      // Ensure transaction hash has 0x prefix
      const formattedTxHash = transactionHash.startsWith('0x') ? transactionHash : `0x${transactionHash}`;
      
      console.log(`Verifying transaction: ${formattedTxHash}`);
      
      // Get transaction receipt using starknet.js
      const receipt = await this.provider.getTransactionReceipt(formattedTxHash);
      
      if (!receipt) {
        return {
          isValid: false,
          error: 'Transaction not found',
        };
      }

      console.log('Transaction receipt:', receipt);
      
      // Check if transaction was successful
      if ((receipt as any).execution_status !== 'SUCCEEDED') {
        return {
          isValid: false,
          error: `Transaction failed with execution status: ${(receipt as any).execution_status}`,
        };
      }

      // Check finality status
      if ((receipt as any).finality_status !== 'ACCEPTED_ON_L1' && (receipt as any).finality_status !== 'ACCEPTED_ON_L2') {
        return {
          isValid: false,
          error: `Transaction not finalized. Status: ${(receipt as any).finality_status}`,
        };
      }

      // Parse events to find USDT transfer
      const events = (receipt as any).events || [];
      
      if (!events || events.length === 0) {
        return {
          isValid: false,
          error: 'No events found in transaction',
        };
      }

      // Find USDT transfer event that matches our criteria
      const usdtTransfer = this.findMatchingUSDTTransfer(
        events,
        expectedSender,
        expectedRecipient,
        expectedAmount
      );

      if (!usdtTransfer) {
        return {
          isValid: false,
          error: 'No matching USDT transfer found in transaction events',
        };
      }

      return {
        isValid: true,
        transaction: receipt,
        details: {
          sender: usdtTransfer.from,
          recipient: usdtTransfer.to,
          amount: usdtTransfer.amount.toString(),
          tokenContract: usdtTransfer.tokenContract,
          status: (receipt as any).execution_status,
        },
      };
    } catch (error: any) {
      console.error('Error verifying Starknet transaction:', error);
      
      if (error.message?.includes('Transaction not found') || error.message?.includes('TRANSACTION_HASH_NOT_FOUND')) {
        return {
          isValid: false,
          error: 'Transaction not found',
        };
      }
      
      return {
        isValid: false,
        error: `Verification failed: ${error.message}`,
      };
    }
  }

  // Find matching USDT transfer from transaction events
  private static findMatchingUSDTTransfer(
    events: any[],
    expectedSender: string,
    expectedRecipient: string,
    expectedAmount: number
  ): { from: string; to: string; amount: bigint; tokenContract: string } | null {
    
    for (const event of events) {
      // Check if this is a Transfer event from USDT contract
      // Note: starknet.js may strip leading zeros from addresses
      const eventAddress = event.from_address?.toLowerCase();
      const normalizedUSDTContract = this.USDT_CONTRACT.toLowerCase();
      
      // Handle both with and without leading zeros
      const addressMatch = eventAddress === normalizedUSDTContract || 
                          eventAddress === normalizedUSDTContract.replace('0x0', '0x');
      
      if (addressMatch && event.keys?.[0] === this.TRANSFER_SELECTOR) {
        try {
          // Parse Transfer event data
          // StarkNet.js Transfer event structure: Transfer(from, to, value)
          // data: [from, to, amount_low, amount_high]
          
          const data = event.data || [];
          if (data.length < 3) continue; // Need at least from, to, amount
          
          const from = data[0].startsWith('0x') ? data[0] : `0x${data[0]}`;
          const to = data[1].startsWith('0x') ? data[1] : `0x${data[1]}`;
          const amountLow = num.toBigInt(data[2]);
          const amountHigh = data.length > 3 ? num.toBigInt(data[3]) : 0n;
          
          // Combine low and high parts to get full amount
          const value = amountHigh * (2n ** 128n) + amountLow;
          
          // Convert value from wei to decimal (USDT has 6 decimals)
          const amount = Number(value) / 1000000; // 10^6 for USDT decimals
          
          console.log(`Found USDT Transfer: from=${from}, to=${to}, amount=${amount}, expected_amount=${expectedAmount}, difference=${Math.abs(amount - expectedAmount)}`);
          
          // Check if this matches our expected transfer
          if (
            this.normalizeAddress(from) === this.normalizeAddress(expectedSender) &&
            this.normalizeAddress(to) === this.normalizeAddress(expectedRecipient) &&
            Math.abs(amount - expectedAmount) < 0.01 // Allow 1 cent tolerance for rounding and fees
          ) {
            console.log(`✅ Transfer MATCHED: Expected ${expectedAmount} USDT, Received ${amount} USDT (difference: ${Math.abs(amount - expectedAmount).toFixed(6)})`);
            return {
              from,
              to,
              amount: value,
              tokenContract: event.from_address,
            };
          }
        } catch (parseError) {
          console.warn('Error parsing transfer event:', parseError);
          continue;
        }
      }
    }

    return null;
  }

  // Normalize address by removing 0x prefix, removing leading zeros, and converting to lowercase
  private static normalizeAddress(address: string): string {
    return address.toLowerCase()
      .replace('0x', '')
      .replace(/^0+/, ''); // Remove leading zeros
  }

  // Process verified token transfer and complete the order
  static async processVerifiedTransfer(orderId: string, transactionHash: string): Promise<void> {
    try {
      // Get order details
      const order = await OrderService.getOrderById(orderId);
      
      if (order.status !== 'STRK_PENDING') {
        throw new Error('Order is not in the correct state for verification');
      }

      // Update order status to confirmed
      await prisma.transaction.update({
        where: { id: orderId },
        data: {
          status: 'STRK_CONFIRMED',
          strkTransactionHash: transactionHash,
        },
      });

      // Transfer funds from vendor's virtual account to seller's bank account
      await this.processFinalTransfer(order);

    } catch (error) {
      console.error('Error processing verified transfer:', error);
      throw error;
    }
  }

  // Process final transfer from vendor account to seller bank account
  private static async processFinalTransfer(order: any): Promise<void> {
    try {
      // Get seller's bank account details
      const sellerBankAccount = await prisma.userAccount.findFirst({
        where: {
          userId: order.sellerId,
          isActive: true,
        },
        orderBy: {
          isDefault: 'desc',
        },
      });

      if (!sellerBankAccount) {
        throw new Error('Seller bank account not found');
      }

      // Create transfer from vendor's virtual account to seller's bank account
      console.log(`Initiating transfer of ₦${order.amountNgn} to account ${sellerBankAccount.accountNumber} for order ${order.id}`);
      
      // Create transfer recipient for seller's bank account
      const recipientCode = await PaystackService.createTransferRecipient(
        sellerBankAccount.accountNumber,
        sellerBankAccount.bankCode,
        sellerBankAccount.accountName
      );

      // Generate unique transfer reference
      const transferReference = `order_${order.id}_${Date.now()}`;

      // Initiate transfer
      const transferResult = await PaystackService.initiateTransfer(
        recipientCode,
        order.amountNgn,
        transferReference,
        `Payment for completed - Order ${order.id}`
      );

      console.log(`Transfer initiated for order ${order.id}:`, transferResult);

      // Update payment reference
      await prisma.transaction.update({
        where: { id: order.id },
        data: {
          paymentReference: transferReference,
        },
      });

    } catch (error) {
      console.error('Error processing final transfer:', error);
      throw error;
    }
  }

  // Get transaction status using starknet.js
  static async getTransactionStatus(transactionHash: string): Promise<string> {
    try {
      // Ensure transaction hash has 0x prefix
      const formattedTxHash = transactionHash.startsWith('0x') ? transactionHash : `0x${transactionHash}`;
      
      const receipt = await this.provider.getTransactionReceipt(formattedTxHash);
      
      if (!receipt) {
        return 'NOT_FOUND';
      }

      return (receipt as any).execution_status || 'UNKNOWN';
    } catch (error: any) {
      console.error('Error getting transaction status:', error);
      
      if (error.message?.includes('Transaction not found') || error.message?.includes('TRANSACTION_HASH_NOT_FOUND')) {
        return 'NOT_FOUND';
      }
      
      return 'ERROR';
    }
  }

  // Get current block number (useful for checking if transaction is confirmed)
  static async getCurrentBlockNumber(): Promise<number> {
    try {
      const block = await this.provider.getBlock('latest');
      return (block as any).block_number;
    } catch (error) {
      console.error('Error getting current block number:', error);
      return 0;
    }
  }

  // Check if transaction has enough confirmations
  static async hasEnoughConfirmations(transactionHash: string, requiredConfirmations: number = 1): Promise<boolean> {
    try {
      const receipt = await this.provider.getTransactionReceipt(transactionHash);
      if (!receipt || !(receipt as any).block_number) {
        return false;
      }

      const currentBlock = await this.getCurrentBlockNumber();
      const confirmations = currentBlock - (receipt as any).block_number;
      
      return confirmations >= requiredConfirmations;
    } catch (error) {
      console.error('Error checking confirmations:', error);
      return false;
    }
  }
} 