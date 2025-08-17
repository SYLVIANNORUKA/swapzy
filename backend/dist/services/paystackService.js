"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaystackService = void 0;
const axios_1 = __importDefault(require("axios"));
const client_1 = require("@prisma/client");
const crypto_1 = __importDefault(require("crypto"));
const prisma = new client_1.PrismaClient();
class PaystackService {
    static getHeaders() {
        return {
            'Authorization': `Bearer ${this.secretKey}`,
            'Content-Type': 'application/json',
        };
    }
    static async createCustomer(email, firstName, lastName, phone) {
        try {
            const payload = {
                email,
                first_name: firstName,
                last_name: lastName,
            };
            if (phone) {
                payload.phone = phone;
            }
            const response = await axios_1.default.post(`${this.baseURL}/customer`, payload, { headers: this.getHeaders() });
            if (!response.data.status) {
                throw new Error(response.data.message || 'Failed to create customer');
            }
            return response.data.data;
        }
        catch (error) {
            console.error('Error creating Paystack customer:', error);
            throw new Error(error.response?.data?.message || 'Failed to create customer');
        }
    }
    static async createDedicatedAccount(customerId, preferredBank = 'wema-bank', phone) {
        try {
            const payload = {
                customer: customerId,
                preferred_bank: preferredBank,
                phone: phone,
            };
            const response = await axios_1.default.post(`${this.baseURL}/dedicated_account`, payload, { headers: this.getHeaders() });
            if (!response.data.status) {
                throw new Error(response.data.message || 'Failed to create dedicated account');
            }
            return response.data.data;
        }
        catch (error) {
            console.error('Error creating dedicated account:', error);
            throw new Error(error.response?.data?.message || 'Failed to create dedicated account');
        }
    }
    static async generateVirtualAccount(transactionId, amount, customerEmail, metadata) {
        try {
            const reference = `swapzy_${transactionId}_${Date.now()}`;
            const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
            const payload = {
                email: customerEmail,
                amount: amount * 100,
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
            const response = await axios_1.default.post(`${this.baseURL}/transaction/initialize`, payload, { headers: this.getHeaders() });
            if (!response.data.status) {
                throw new Error(response.data.message || 'Failed to initialize transaction');
            }
            const virtualAccountPayload = {
                customer: customerEmail,
                preferred_bank: 'wema-bank',
                amount: amount * 100,
                currency: 'NGN',
                reference: reference,
                expires_at: expiresAt.toISOString(),
            };
            const virtualAccountResponse = await axios_1.default.post(`${this.baseURL}/dedicated_account`, virtualAccountPayload, { headers: this.getHeaders() });
            let virtualAccount;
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
            }
            else {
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
        }
        catch (error) {
            console.error('Error generating virtual account:', error);
            throw new Error(error.response?.data?.message || 'Failed to generate virtual account');
        }
    }
    static async verifyPayment(reference) {
        try {
            const response = await axios_1.default.get(`${this.baseURL}/transaction/verify/${reference}`, { headers: this.getHeaders() });
            if (!response.data.status) {
                throw new Error(response.data.message || 'Payment verification failed');
            }
            return response.data.data;
        }
        catch (error) {
            console.error('Error verifying payment:', error);
            throw new Error(error.response?.data?.message || 'Payment verification failed');
        }
    }
    static async handleWebhook(payload, signature) {
        try {
            const isValid = this.verifyWebhookSignature(payload, signature);
            if (!isValid) {
                throw new Error('Invalid webhook signature');
            }
            const webhookData = payload;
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
        }
        catch (error) {
            console.error('Error handling webhook:', error);
            throw error;
        }
    }
    static verifyWebhookSignature(payload, signature) {
        const secret = process.env.PAYSTACK_WEBHOOK_SECRET;
        if (!secret) {
            console.error('PAYSTACK_WEBHOOK_SECRET not configured');
            return false;
        }
        const hash = crypto_1.default
            .createHmac('sha512', secret)
            .update(JSON.stringify(payload))
            .digest('hex');
        return hash === signature;
    }
    static async handleSuccessfulPayment(data) {
        try {
            const { reference, amount, paid_at, metadata } = data;
            await prisma.payment.update({
                where: { paystackReference: reference },
                data: {
                    status: 'PAID',
                    paidAt: new Date(paid_at),
                },
            });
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
        }
        catch (error) {
            console.error('Error handling successful payment:', error);
        }
    }
    static async handleFailedPayment(data) {
        try {
            const { reference } = data;
            await prisma.payment.update({
                where: { paystackReference: reference },
                data: {
                    status: 'FAILED',
                },
            });
            console.log('Payment failed:', reference);
        }
        catch (error) {
            console.error('Error handling failed payment:', error);
        }
    }
    static async handleSuccessfulTransfer(data) {
        try {
            const { reference } = data;
            console.log('Transfer successful:', reference);
        }
        catch (error) {
            console.error('Error handling successful transfer:', error);
        }
    }
    static async handleFailedTransfer(data) {
        try {
            const { reference } = data;
            console.log('Transfer failed:', reference);
        }
        catch (error) {
            console.error('Error handling failed transfer:', error);
        }
    }
    static async createTransferRecipient(accountNumber, bankCode, accountName) {
        try {
            const payload = {
                type: 'nuban',
                name: accountName,
                account_number: accountNumber,
                bank_code: bankCode,
                currency: 'NGN',
            };
            const response = await axios_1.default.post(`${this.baseURL}/transferrecipient`, payload, { headers: this.getHeaders() });
            if (!response.data.status) {
                throw new Error(response.data.message || 'Failed to create transfer recipient');
            }
            return response.data.data.recipient_code;
        }
        catch (error) {
            console.error('Error creating transfer recipient:', error);
            throw new Error(error.response?.data?.message || 'Failed to create transfer recipient');
        }
    }
    static async initiateTransfer(recipientCode, amount, reference, reason) {
        try {
            const payload = {
                amount: amount * 100,
                recipient: recipientCode,
                reference: reference,
                reason: reason,
            };
            const response = await axios_1.default.post(`${this.baseURL}/transfer`, payload, { headers: this.getHeaders() });
            if (!response.data.status) {
                throw new Error(response.data.message || 'Failed to initiate transfer');
            }
            return response.data.data;
        }
        catch (error) {
            console.error('Error initiating transfer:', error);
            throw new Error(error.response?.data?.message || 'Failed to initiate transfer');
        }
    }
    static async getTransactionStatus(reference) {
        try {
            const response = await axios_1.default.get(`${this.baseURL}/transaction/verify/${reference}`, { headers: this.getHeaders() });
            return response.data;
        }
        catch (error) {
            console.error('Error getting transaction status:', error);
            throw new Error(error.response?.data?.message || 'Failed to get transaction status');
        }
    }
    static async listBanks() {
        try {
            const response = await axios_1.default.get(`${this.baseURL}/bank`, { headers: this.getHeaders() });
            if (!response.data.status) {
                throw new Error(response.data.message || 'Failed to fetch banks');
            }
            return response.data.data;
        }
        catch (error) {
            console.error('Error listing banks:', error);
            throw new Error(error.response?.data?.message || 'Failed to list banks');
        }
    }
    static async resolveAccountNumber(accountNumber, bankCode) {
        try {
            const response = await axios_1.default.get(`${this.baseURL}/bank/resolve?account_number=${accountNumber}&bank_code=${bankCode}`, { headers: this.getHeaders() });
            if (!response.data.status) {
                throw new Error(response.data.message || 'Failed to resolve account');
            }
            return response.data.data;
        }
        catch (error) {
            console.error('Error resolving account:', error);
            throw new Error(error.response?.data?.message || 'Failed to resolve account number');
        }
    }
}
exports.PaystackService = PaystackService;
PaystackService.baseURL = 'https://api.paystack.co';
PaystackService.secretKey = process.env.PAYSTACK_SECRET_KEY;
PaystackService.publicKey = process.env.PAYSTACK_PUBLIC_KEY;
//# sourceMappingURL=paystackService.js.map