"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExchangeRateService = void 0;
const axios_1 = __importDefault(require("axios"));
class ExchangeRateService {
    static getApiUrl() {
        const apiKey = process.env.EXCHANGE_RATE_API;
        if (!apiKey) {
            throw new Error('EXCHANGE_RATE_API environment variable is not set');
        }
        return `https://v6.exchangerate-api.com/v6/${apiKey}/pair/USD/NGN`;
    }
    static async getCurrentUSDToNGNRate() {
        try {
            const apiUrl = this.getApiUrl();
            const response = await axios_1.default.get(apiUrl, {
                timeout: 10000,
            });
            if (response.data && response.data.result === 'success' && response.data.conversion_rate) {
                console.log(`Exchange rate fetched successfully: 1 USD = ₦${response.data.conversion_rate}`);
                return response.data.conversion_rate;
            }
            throw new Error(`API returned unsuccessful result: ${response.data?.result || 'unknown'}`);
        }
        catch (error) {
            console.error('Error fetching exchange rate from API:', error.message);
            if (error.message.includes('EXCHANGE_RATE_API environment variable')) {
                throw error;
            }
            console.warn(`Using fallback exchange rate (₦${this.DEFAULT_FALLBACK_RATE}). Please check API connectivity and ensure EXCHANGE_RATE_API environment variable is set correctly.`);
            return this.DEFAULT_FALLBACK_RATE;
        }
    }
    static async getVendorRateRange() {
        try {
            const currentRate = await this.getCurrentUSDToNGNRate();
            const leverageAmount = (currentRate * this.MAX_LEVERAGE_PERCENTAGE) / 100;
            return {
                currentRate,
                minAllowedRate: Math.round((currentRate - leverageAmount) * 100) / 100,
                maxAllowedRate: Math.round((currentRate + leverageAmount) * 100) / 100,
                leveragePercentage: this.MAX_LEVERAGE_PERCENTAGE,
            };
        }
        catch (error) {
            console.error('Error calculating vendor rate range:', error);
            throw new Error('Failed to calculate rate range');
        }
    }
    static async validateVendorRate(proposedRate) {
        try {
            const rateInfo = await this.getVendorRateRange();
            if (proposedRate < rateInfo.minAllowedRate) {
                return {
                    isValid: false,
                    message: `Rate too low. Minimum allowed rate is ₦${rateInfo.minAllowedRate.toLocaleString()} per USD`,
                    rateInfo,
                };
            }
            if (proposedRate > rateInfo.maxAllowedRate) {
                return {
                    isValid: false,
                    message: `Rate too high. Maximum allowed rate is ₦${rateInfo.maxAllowedRate.toLocaleString()} per USD`,
                    rateInfo,
                };
            }
            return {
                isValid: true,
                rateInfo,
            };
        }
        catch (error) {
            console.error('Error validating vendor rate:', error);
            throw new Error('Failed to validate rate');
        }
    }
    static async getRateInfo() {
        try {
            const rateInfo = await this.getVendorRateRange();
            return {
                ...rateInfo,
                lastUpdated: new Date().toISOString(),
            };
        }
        catch (error) {
            console.error('Error getting rate info:', error);
            throw new Error('Failed to get rate information');
        }
    }
}
exports.ExchangeRateService = ExchangeRateService;
ExchangeRateService.MAX_LEVERAGE_PERCENTAGE = 5;
ExchangeRateService.DEFAULT_FALLBACK_RATE = 1500;
//# sourceMappingURL=exchangeRateService.js.map