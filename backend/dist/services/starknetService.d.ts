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
export declare class StarknetService {
    private static readonly USDT_CONTRACT;
    private static provider;
    private static readonly TRANSFER_SELECTOR;
    static verifyTransaction(transactionHash: string, expectedSender: string, expectedRecipient: string, expectedAmount: number): Promise<TransactionVerification>;
    private static findMatchingUSDTTransfer;
    private static normalizeAddress;
    static processVerifiedTransfer(orderId: string, transactionHash: string): Promise<void>;
    private static processFinalTransfer;
    static getTransactionStatus(transactionHash: string): Promise<string>;
    static getCurrentBlockNumber(): Promise<number>;
    static hasEnoughConfirmations(transactionHash: string, requiredConfirmations?: number): Promise<boolean>;
}
//# sourceMappingURL=starknetService.d.ts.map