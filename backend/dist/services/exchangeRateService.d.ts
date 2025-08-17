interface RateCalculation {
    currentRate: number;
    minAllowedRate: number;
    maxAllowedRate: number;
    leveragePercentage: number;
}
export declare class ExchangeRateService {
    private static readonly MAX_LEVERAGE_PERCENTAGE;
    private static readonly DEFAULT_FALLBACK_RATE;
    private static getApiUrl;
    static getCurrentUSDToNGNRate(): Promise<number>;
    static getVendorRateRange(): Promise<RateCalculation>;
    static validateVendorRate(proposedRate: number): Promise<{
        isValid: boolean;
        message?: string;
        rateInfo?: RateCalculation;
    }>;
    static getRateInfo(): Promise<RateCalculation & {
        lastUpdated: string;
    }>;
}
export {};
//# sourceMappingURL=exchangeRateService.d.ts.map