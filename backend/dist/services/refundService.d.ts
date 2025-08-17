export interface RefundData {
    transactionId: string;
    reason: 'PAYMENT_MISMATCH' | 'ORDER_EXPIRED' | 'MANUAL_CANCELLATION';
    amountToRefund: number;
    userBankAccountId: string;
}
export declare class RefundService {
    static processRefund(refundData: RefundData): Promise<any>;
    static refundPaymentMismatch(transactionId: string, paidAmount: number, userBankAccountId: string): Promise<any>;
    static refundExpiredOrder(transactionId: string, userBankAccountId: string): Promise<any>;
    static getUserBankAccountForRefund(userId: string): Promise<string | null>;
    private static notifyUserOfRefund;
    static handleRefundWebhook(webhookData: any): Promise<void>;
}
//# sourceMappingURL=refundService.d.ts.map