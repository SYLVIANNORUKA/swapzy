import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

export interface PaystackVirtualAccount {
  account_number: string;
  account_name: string;
  bank_name: string;
  bank_code: string;
  reference: string;
  currency: string;
  expires_at: string;
}

interface PaystackWebhookData {
  event: string;
  data: {
    reference: string;
    amount: number;
    currency: string;
    status: string;
    paid_at: string;
    customer: {
      email: string;
    };
    metadata: {
      transaction_id: string;
      user_id: string;
    };
  };
}

interface PaystackTransferData {
  amount: number;
  recipient: string;
  reference: string;
  reason: string;
}

export class PaystackService {
  private static baseURL = 'https://api.paystack.co';
  private static secretKey = process.env.PAYSTACK_SECRET_KEY;
  private static publicKey = process.env.PAYSTACK_PUBLIC_KEY;

  private static getHeaders() {
    return {
      'Authorization': `Bearer ${this.secretKey}`,
      'Content-Type': 'application/json',
    };
  }

  // Create Paystack customer for vendor
  static async createCustomer(email: string, firstName: string, lastName: string, phone?: string): Promise<any> {
    try {
      const payload: any = {
        email,
        first_name: firstName,
        last_name: lastName,
      };

      if (phone) {
        payload.phone = phone;
      }
      const response = await axios.post(
        `${this.baseURL}/customer`,
        payload,
        { headers: this.getHeaders() }
      );

      if (!response.data.status) {
        throw new Error(response.data.message || 'Failed to create customer');
      }

      return response.data.data;
    } catch (error: any) {
      console.error('Error creating Paystack customer:', error);
      throw new Error(error.response?.data?.message || 'Failed to create customer');
    }
  }

  // Create dedicated account for customer
  static async createDedicatedAccount(customerId: number, preferredBank: string = 'wema-bank', phone: string): Promise<any> {
    try {
      const payload = {
        customer: customerId,
        preferred_bank: preferredBank,
        phone: phone,
      };

      const response = await axios.post(
        `${this.baseURL}/dedicated_account`,
        payload,
        { headers: this.getHeaders() }
      );

      if (!response.data.status) {
        throw new Error(response.data.message || 'Failed to create dedicated account');
      }

      return response.data.data;
    } catch (error: any) {
      console.error('Error creating dedicated account:', error);
      throw new Error(error.response?.data?.message || 'Failed to create dedicated account');
    }
  }

  // Generate virtual account for transaction
  static async generateVirtualAccount(
    transactionId: string,
    amount: number,
    customerEmail: string,
    metadata?: any
  ): Promise<PaystackVirtualAccount> {
    try {
      const reference = `swapzy_${transactionId}_${Date.now()}`;
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes from now

      const payload = {
        email: customerEmail,
        amount: amount * 100, // Convert to kobo
        currency: 'NGN',
        reference: reference,
        callback_url: `${process.env.FRONTEND_URL}/payment/callback`,
        metadata: {
          transaction_id: transactionId,
          ...metadata,
        },
        channels: ['bank_transfer'],
        expires_at: expiresAt.toISOString(),
      };

      const response = await axios.post(
        `${this.baseURL}/transaction/initialize`,
        payload,
        { headers: this.getHeaders() }
      );

      if (!response.data.status) {
        throw new Error(response.data.message || 'Failed to initialize transaction');
      }

      // Create virtual account for bank transfer
      const virtualAccountPayload = {
        customer: customerEmail,
        preferred_bank: 'wema-bank', // Default bank for virtual accounts
        amount: amount * 100,
        currency: 'NGN',
        reference: reference,
        expires_at: expiresAt.toISOString(),
      };

      const virtualAccountResponse = await axios.post(
        `${this.baseURL}/dedicated_account`,
        virtualAccountPayload,
        { headers: this.getHeaders() }
      );

      let virtualAccount: PaystackVirtualAccount;

      if (virtualAccountResponse.data.status) {
        const accountData = virtualAccountResponse.data.data;
        virtualAccount = {
          account_number: accountData.account_number,
          account_name: accountData.account_name,
          bank_name: accountData.bank.name,
          bank_code: accountData.bank.code,
          reference: reference,
          currency: 'NGN',
          expires_at: expiresAt.toISOString(),
        };
      } else {
        // Fallback to regular transaction if virtual account creation fails
        const transactionData = response.data.data;
        virtualAccount = {
          account_number: transactionData.reference,
          account_name: 'Swapzy Payment',
          bank_name: 'Paystack',
          bank_code: '000',
          reference: reference,
          currency: 'NGN',
          expires_at: expiresAt.toISOString(),
        };
      }

      // Store payment record in database
      await prisma.payment.create({
        data: {
          transactionId: transactionId,
          paystackReference: reference,
          amount: amount,
          currency: 'NGN',
          status: 'PENDING',
        },
      });

      return virtualAccount;
    } catch (error: any) {
      console.error('Error generating virtual account:', error);
      throw new Error(error.response?.data?.message || 'Failed to generate virtual account');
    }
  }

  // Verify payment transaction
  static async verifyPayment(reference: string): Promise<any> {
    try {
      const response = await axios.get(
        `${this.baseURL}/transaction/verify/${reference}`,
        { headers: this.getHeaders() }
      );

      if (!response.data.status) {
        throw new Error(response.data.message || 'Payment verification failed');
      }

      return response.data.data;
    } catch (error: any) {
      console.error('Error verifying payment:', error);
      throw new Error(error.response?.data?.message || 'Payment verification failed');
    }
  }

  // Handle Paystack webhook
  static async handleWebhook(payload: any, signature: string): Promise<void> {
    try {
      // Verify webhook signature
      const isValid = this.verifyWebhookSignature(payload, signature);
      if (!isValid) {
        throw new Error('Invalid webhook signature');
      }

      const webhookData: PaystackWebhookData = payload;

      switch (webhookData.event) {
        case 'charge.success':
          await this.handleSuccessfulPayment(webhookData.data);
          break;
        case 'charge.failed':
          await this.handleFailedPayment(webhookData.data);
          break;
        case 'transfer.success':
          await this.handleSuccessfulTransfer(webhookData.data);
          break;
        case 'transfer.failed':
          await this.handleFailedTransfer(webhookData.data);
          break;
        default:
          console.log('Unhandled webhook event:', webhookData.event);
      }
    } catch (error) {
      console.error('Error handling webhook:', error);
      throw error;
    }
  }

  // Verify webhook signature
  private static verifyWebhookSignature(payload: any, signature: string): boolean {
    const secret = process.env.PAYSTACK_WEBHOOK_SECRET;
    if (!secret) {
      console.error('PAYSTACK_WEBHOOK_SECRET not configured');
      return false;
    }

    const hash = crypto
      .createHmac('sha512', secret)
      .update(JSON.stringify(payload))
      .digest('hex');

    return hash === signature;
  }

  // Handle successful payment
  private static async handleSuccessfulPayment(data: any): Promise<void> {
    try {
      const { reference, amount, paid_at, metadata } = data;
      
      // Update payment status
      await prisma.payment.update({
        where: { paystackReference: reference },
        data: {
          status: 'PAID',
          paidAt: new Date(paid_at),
        },
      });

      // Update transaction status
      if (metadata?.transaction_id) {
        await prisma.transaction.update({
          where: { id: metadata.transaction_id },
          data: {
            status: 'PAYMENT_CONFIRMED',
            paymentReference: reference,
          },
        });
      }

      console.log('Payment confirmed:', reference);
    } catch (error) {
      console.error('Error handling successful payment:', error);
    }
  }

  // Handle failed payment
  private static async handleFailedPayment(data: any): Promise<void> {
    try {
      const { reference } = data;
      
      // Update payment status
      await prisma.payment.update({
        where: { paystackReference: reference },
        data: {
          status: 'FAILED',
        },
      });

      console.log('Payment failed:', reference);
    } catch (error) {
      console.error('Error handling failed payment:', error);
    }
  }

  // Handle successful transfer
  private static async handleSuccessfulTransfer(data: any): Promise<void> {
    try {
      const { reference } = data;
      console.log('Transfer successful:', reference);
    } catch (error) {
      console.error('Error handling successful transfer:', error);
    }
  }

  // Handle failed transfer
  private static async handleFailedTransfer(data: any): Promise<void> {
    try {
      const { reference } = data;
      console.log('Transfer failed:', reference);
    } catch (error) {
      console.error('Error handling failed transfer:', error);
    }
  }

  // Create transfer recipient
  static async createTransferRecipient(
    accountNumber: string,
    bankCode: string,
    accountName: string
  ): Promise<string> {
    try {
      const payload = {
        type: 'nuban',
        name: accountName,
        account_number: accountNumber,
        bank_code: bankCode,
        currency: 'NGN',
      };

      const response = await axios.post(
        `${this.baseURL}/transferrecipient`,
        payload,
        { headers: this.getHeaders() }
      );

      if (!response.data.status) {
        throw new Error(response.data.message || 'Failed to create transfer recipient');
      }

      return response.data.data.recipient_code;
    } catch (error: any) {
      console.error('Error creating transfer recipient:', error);
      throw new Error(error.response?.data?.message || 'Failed to create transfer recipient');
    }
  }

  // Initiate transfer
  static async initiateTransfer(
    recipientCode: string,
    amount: number,
    reference: string,
    reason: string
  ): Promise<any> {
    try {
      const payload: PaystackTransferData = {
        amount: amount * 100, // Convert to kobo
        recipient: recipientCode,
        reference: reference,
        reason: reason,
      };

      const response = await axios.post(
        `${this.baseURL}/transfer`,
        payload,
        { headers: this.getHeaders() }
      );

      if (!response.data.status) {
        throw new Error(response.data.message || 'Failed to initiate transfer');
      }

      return response.data.data;
    } catch (error: any) {
      console.error('Error initiating transfer:', error);
      throw new Error(error.response?.data?.message || 'Failed to initiate transfer');
    }
  }

  // Get transaction status
  static async getTransactionStatus(reference: string): Promise<any> {
    try {
      const response = await axios.get(
        `${this.baseURL}/transaction/verify/${reference}`,
        { headers: this.getHeaders() }
      );

      return response.data;
    } catch (error: any) {
      console.error('Error getting transaction status:', error);
      throw new Error(error.response?.data?.message || 'Failed to get transaction status');
    }
  }

  // List banks
  static async listBanks(): Promise<any[]> {
    try {
      const response = await axios.get(
        `${this.baseURL}/bank`,
        { headers: this.getHeaders() }
      );

      if (!response.data.status) {
        throw new Error(response.data.message || 'Failed to fetch banks');
      }

      return response.data.data;
    } catch (error: any) {
      console.error('Error listing banks:', error);
      throw new Error(error.response?.data?.message || 'Failed to list banks');
    }
  }

  // Resolve account number
  static async resolveAccountNumber(
    accountNumber: string,
    bankCode: string
  ): Promise<any> {
    try {
      const response = await axios.get(
        `${this.baseURL}/bank/resolve?account_number=${accountNumber}&bank_code=${bankCode}`,
        { headers: this.getHeaders() }
      );

      if (!response.data.status) {
        throw new Error(response.data.message || 'Failed to resolve account');
      }

      return response.data.data;
    } catch (error: any) {
      console.error('Error resolving account:', error);
      throw new Error(error.response?.data?.message || 'Failed to resolve account number');
    }
  }
} 