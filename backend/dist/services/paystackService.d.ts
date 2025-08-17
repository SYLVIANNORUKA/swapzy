export interface PaystackVirtualAccount {
    account_number: string;
    account_name: string;
    bank_name: string;
    bank_code: string;
    reference: string;
    currency: string;
    expires_at: string;
}
export declare class PaystackService {
    private static baseURL;
    private static secretKey;
    private static publicKey;
    private static getHeaders;
    static createCustomer(email: string, firstName: string, lastName: string, phone?: string): Promise<any>;
    static createDedicatedAccount(customerId: number, preferredBank: string | undefined, phone: string): Promise<any>;
    static generateVirtualAccount(transactionId: string, amount: number, customerEmail: string, metadata?: any): Promise<PaystackVirtualAccount>;
    static verifyPayment(reference: string): Promise<any>;
    static handleWebhook(payload: any, signature: string): Promise<void>;
    private static verifyWebhookSignature;
    private static handleSuccessfulPayment;
    private static handleFailedPayment;
    private static handleSuccessfulTransfer;
    private static handleFailedTransfer;
    static createTransferRecipient(accountNumber: string, bankCode: string, accountName: string): Promise<string>;
    static initiateTransfer(recipientCode: string, amount: number, reference: string, reason: string): Promise<any>;
    static getTransactionStatus(reference: string): Promise<any>;
    static listBanks(): Promise<any[]>;
    static resolveAccountNumber(accountNumber: string, bankCode: string): Promise<any>;
}
//# sourceMappingURL=paystackService.d.ts.map