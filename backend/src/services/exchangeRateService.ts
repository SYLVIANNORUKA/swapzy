import axios from 'axios';

interface ExchangeRateResponse {
  result: string;
  conversion_rate: number;
  base_code: string;
  target_code: string;
  time_last_update_unix: number;
  time_last_update_utc: string;
}

interface RateCalculation {
  currentRate: number;
  minAllowedRate: number;
  maxAllowedRate: number;
  leveragePercentage: number;
}

export class ExchangeRateService {
  private static readonly MAX_LEVERAGE_PERCENTAGE = 5; // 5% max leverage
  private static readonly DEFAULT_FALLBACK_RATE = 1500; // Current approximate rate as of 2024

  // Get API URL with environment variable
  private static getApiUrl(): string {
    const apiKey = process.env.EXCHANGE_RATE_API;
    if (!apiKey) {
      throw new Error('EXCHANGE_RATE_API environment variable is not set');
    }
    return `https://v6.exchangerate-api.com/v6/${apiKey}/pair/USD/NGN`;
  }

  // Fetch current USD to NGN exchange rate
  static async getCurrentUSDToNGNRate(): Promise<number> {
    try {
      const apiUrl = this.getApiUrl();
      
      const response = await axios.get<ExchangeRateResponse>(apiUrl, {
        timeout: 10000,
      });

      if (response.data && response.data.result === 'success' && response.data.conversion_rate) {
        console.log(`Exchange rate fetched successfully: 1 USD = ₦${response.data.conversion_rate}`);
        return response.data.conversion_rate;
      }

      throw new Error(`API returned unsuccessful result: ${response.data?.result || 'unknown'}`);
    } catch (error: any) {
      console.error('Error fetching exchange rate from API:', error.message);
      
      // If API key is missing, throw specific error
      if (error.message.includes('EXCHANGE_RATE_API environment variable')) {
        throw error;
      }
      
      // For other errors, use fallback rate with warning
      console.warn(`Using fallback exchange rate (₦${this.DEFAULT_FALLBACK_RATE}). Please check API connectivity and ensure EXCHANGE_RATE_API environment variable is set correctly.`);
      return this.DEFAULT_FALLBACK_RATE;
    }
  }

  // Calculate allowed rate range for vendors
  static async getVendorRateRange(): Promise<RateCalculation> {
    try {
      const currentRate = await this.getCurrentUSDToNGNRate();
      const leverageAmount = (currentRate * this.MAX_LEVERAGE_PERCENTAGE) / 100;

      return {
        currentRate,
        minAllowedRate: Math.round((currentRate - leverageAmount) * 100) / 100,
        maxAllowedRate: Math.round((currentRate + leverageAmount) * 100) / 100,
        leveragePercentage: this.MAX_LEVERAGE_PERCENTAGE,
      };
    } catch (error) {
      console.error('Error calculating vendor rate range:', error);
      throw new Error('Failed to calculate rate range');
    }
  }

  // Validate if a vendor's proposed rate is within allowed limits
  static async validateVendorRate(proposedRate: number): Promise<{ isValid: boolean; message?: string; rateInfo?: RateCalculation }> {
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
    } catch (error) {
      console.error('Error validating vendor rate:', error);
      throw new Error('Failed to validate rate');
    }
  }

  // Get rate information for display purposes
  static async getRateInfo(): Promise<RateCalculation & { lastUpdated: string }> {
    try {
      const rateInfo = await this.getVendorRateRange();
      
      return {
        ...rateInfo,
        lastUpdated: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error getting rate info:', error);
      throw new Error('Failed to get rate information');
    }
  }
} 