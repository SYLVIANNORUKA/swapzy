"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StarknetService = void 0;
const client_1 = require("@prisma/client");
const orderService_1 = require("./orderService");
const paystackService_1 = require("./paystackService");
const starknet_1 = require("starknet");
const prisma = new client_1.PrismaClient();
class StarknetService {
    static async verifyTransaction(transactionHash, expectedSender, expectedRecipient, expectedAmount) {
        try {
            const formattedTxHash = transactionHash.startsWith('0x') ? transactionHash : `0x${transactionHash}`;
            console.log(`Verifying transaction: ${formattedTxHash}`);
            const receipt = await this.provider.getTransactionReceipt(formattedTxHash);
            if (!receipt) {
                return {
                    isValid: false,
                    error: 'Transaction not found',
                };
            }
            console.log('Transaction receipt:', receipt);
            if (receipt.execution_status !== 'SUCCEEDED') {
                return {
                    isValid: false,
                    error: `Transaction failed with execution status: ${receipt.execution_status}`,
                };
            }
            if (receipt.finality_status !== 'ACCEPTED_ON_L1' && receipt.finality_status !== 'ACCEPTED_ON_L2') {
                return {
                    isValid: false,
                    error: `Transaction not finalized. Status: ${receipt.finality_status}`,
                };
            }
            const events = receipt.events || [];
            if (!events || events.length === 0) {
                return {
                    isValid: false,
                    error: 'No events found in transaction',
                };
            }
            const usdtTransfer = this.findMatchingUSDTTransfer(events, expectedSender, expectedRecipient, expectedAmount);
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
                    status: receipt.execution_status,
                },
            };
        }
        catch (error) {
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
    static findMatchingUSDTTransfer(events, expectedSender, expectedRecipient, expectedAmount) {
        for (const event of events) {
            const eventAddress = event.from_address?.toLowerCase();
            const normalizedUSDTContract = this.USDT_CONTRACT.toLowerCase();
            const addressMatch = eventAddress === normalizedUSDTContract ||
                eventAddress === normalizedUSDTContract.replace('0x0', '0x');
            if (addressMatch && event.keys?.[0] === this.TRANSFER_SELECTOR) {
                try {
                    const data = event.data || [];
                    if (data.length < 3)
                        continue;
                    const from = data[0].startsWith('0x') ? data[0] : `0x${data[0]}`;
                    const to = data[1].startsWith('0x') ? data[1] : `0x${data[1]}`;
                    const amountLow = starknet_1.num.toBigInt(data[2]);
                    const amountHigh = data.length > 3 ? starknet_1.num.toBigInt(data[3]) : 0n;
                    const value = amountHigh * (2n ** 128n) + amountLow;
                    const amount = Number(value) / 1000000;
                    console.log(`Found USDT Transfer: from=${from}, to=${to}, amount=${amount}, expected_amount=${expectedAmount}, difference=${Math.abs(amount - expectedAmount)}`);
                    if (this.normalizeAddress(from) === this.normalizeAddress(expectedSender) &&
                        this.normalizeAddress(to) === this.normalizeAddress(expectedRecipient) &&
                        Math.abs(amount - expectedAmount) < 0.01) {
                        console.log(`✅ Transfer MATCHED: Expected ${expectedAmount} USDT, Received ${amount} USDT (difference: ${Math.abs(amount - expectedAmount).toFixed(6)})`);
                        return {
                            from,
                            to,
                            amount: value,
                            tokenContract: event.from_address,
                        };
                    }
                }
                catch (parseError) {
                    console.warn('Error parsing transfer event:', parseError);
                    continue;
                }
            }
        }
        return null;
    }
    static normalizeAddress(address) {
        return address.toLowerCase()
            .replace('0x', '')
            .replace(/^0+/, '');
    }
    static async processVerifiedTransfer(orderId, transactionHash) {
        try {
            const order = await orderService_1.OrderService.getOrderById(orderId);
            if (order.status !== 'STRK_PENDING') {
                throw new Error('Order is not in the correct state for verification');
            }
            await prisma.transaction.update({
                where: { id: orderId },
                data: {
                    status: 'STRK_CONFIRMED',
                    strkTransactionHash: transactionHash,
                },
            });
            await this.processFinalTransfer(order);
        }
        catch (error) {
            console.error('Error processing verified transfer:', error);
            throw error;
        }
    }
    static async processFinalTransfer(order) {
        try {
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
            console.log(`Initiating transfer of ₦${order.amountNgn} to account ${sellerBankAccount.accountNumber} for order ${order.id}`);
            const recipientCode = await paystackService_1.PaystackService.createTransferRecipient(sellerBankAccount.accountNumber, sellerBankAccount.bankCode, sellerBankAccount.accountName);
            const transferReference = `order_${order.id}_${Date.now()}`;
            const transferResult = await paystackService_1.PaystackService.initiateTransfer(recipientCode, order.amountNgn, transferReference, `Payment for completed - Order ${order.id}`);
            console.log(`Transfer initiated for order ${order.id}:`, transferResult);
            await prisma.transaction.update({
                where: { id: order.id },
                data: {
                    paymentReference: transferReference,
                },
            });
        }
        catch (error) {
            console.error('Error processing final transfer:', error);
            throw error;
        }
    }
    static async getTransactionStatus(transactionHash) {
        try {
            const formattedTxHash = transactionHash.startsWith('0x') ? transactionHash : `0x${transactionHash}`;
            const receipt = await this.provider.getTransactionReceipt(formattedTxHash);
            if (!receipt) {
                return 'NOT_FOUND';
            }
            return receipt.execution_status || 'UNKNOWN';
        }
        catch (error) {
            console.error('Error getting transaction status:', error);
            if (error.message?.includes('Transaction not found') || error.message?.includes('TRANSACTION_HASH_NOT_FOUND')) {
                return 'NOT_FOUND';
            }
            return 'ERROR';
        }
    }
    static async getCurrentBlockNumber() {
        try {
            const block = await this.provider.getBlock('latest');
            return block.block_number;
        }
        catch (error) {
            console.error('Error getting current block number:', error);
            return 0;
        }
    }
    static async hasEnoughConfirmations(transactionHash, requiredConfirmations = 1) {
        try {
            const receipt = await this.provider.getTransactionReceipt(transactionHash);
            if (!receipt || !receipt.block_number) {
                return false;
            }
            const currentBlock = await this.getCurrentBlockNumber();
            const confirmations = currentBlock - receipt.block_number;
            return confirmations >= requiredConfirmations;
        }
        catch (error) {
            console.error('Error checking confirmations:', error);
            return false;
        }
    }
}
exports.StarknetService = StarknetService;
StarknetService.USDT_CONTRACT = process.env.STARKNET_USDT_CONTRACT_ADDRESS || '0x68f5c6a61780768455de69077e07e89787839bf8166decfbf92b645209c0fb8';
StarknetService.provider = new starknet_1.RpcProvider({
    nodeUrl: process.env.STARKNET_RPC_URL || 'https://starknet-mainnet.public.blastapi.io'
});
StarknetService.TRANSFER_SELECTOR = '0x99cd8bde557814842a3121e8ddfd433a539b8c9f14bf31ebf108d12e6196e9';
//# sourceMappingURL=starknetService.js.map