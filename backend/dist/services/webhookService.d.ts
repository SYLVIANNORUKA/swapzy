export interface PaystackWebhookEvent {
    event: string;
    data: {
        id: number;
        amount: number;
        currency: string;
        transaction_date: string;
        status: string;
        reference: string;
        domain: string;
        gateway_response: string;
        message: string;
        channel: string;
        ip_address: string;
        log: any;
        fees: number;
        authorization: {
            authorization_code: string;
            bin: string;
            last4: string;
            exp_month: string;
            exp_year: string;
            channel: string;
            card_type: string;
            bank: string;
            country_code: string;
            brand: string;
            reusable: boolean;
            signature: string;
        };
        customer: {
            id: number;
            first_name: string;
            last_name: string;
            email: string;
            customer_code: string;
            phone: string;
            metadata: any;
            risk_action: string;
        };
        metadata: any;
        dedicated_account?: {
            id: number;
            account_name: string;
            account_number: string;
            created_at: string;
            updated_at: string;
            currency: string;
            split_config: any;
            active: boolean;
            assigned: boolean;
            assignment: {
                assignee_id: number;
                assignee_type: string;
                assigned_at: string;
                integration: number;
            };
        };
    };
}
export declare class WebhookService {
    static verifyWebhookSignature(payload: string, signature: string): boolean;
    static processWebhookEvent(event: PaystackWebhookEvent): Promise<void>;
    private static handleChargeSuccess;
    private static handlePaymentMismatch;
    private static handleTransferSuccess;
    private static handleTransferFailed;
    private static handleDedicatedAccountAssignment;
    private static handleDedicatedAccountAssignmentFailed;
    private static notifySellerToSendToken;
    private static notifySellerOrderCancelled;
    static processExpiredOrders(): Promise<void>;
}
//# sourceMappingURL=webhookService.d.ts.map