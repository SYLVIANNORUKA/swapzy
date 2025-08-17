"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.CronService = void 0;
const cron = __importStar(require("node-cron"));
const orderService_1 = require("./orderService");
class CronService {
    static async initialize() {
        if (this.isInitialized) {
            console.log('Cron service already initialized');
            return;
        }
        try {
            this.startOrderExpirationJob();
            this.isInitialized = true;
            console.log('✅ Cron service initialized successfully');
        }
        catch (error) {
            console.error('❌ Failed to initialize cron service:', error);
            throw error;
        }
    }
    static startOrderExpirationJob() {
        const jobName = 'order-expiration';
        const task = cron.schedule('* * * * *', async () => {
            try {
                console.log('🔍 Checking for expired orders...');
                const cancelledCount = await orderService_1.OrderService.cancelExpiredOrders();
                if (cancelledCount > 0) {
                    console.log(`✅ Cancelled ${cancelledCount} expired orders`);
                }
                else {
                    console.log('ℹ️  No expired orders found');
                }
            }
            catch (error) {
                console.error('❌ Error in order expiration job:', error);
            }
        });
        this.jobs.set(jobName, task);
        task.start();
        console.log(`✅ Started ${jobName} cron job (runs every minute)`);
    }
    static stopJob(jobName) {
        const job = this.jobs.get(jobName);
        if (job) {
            job.stop();
            console.log(`🛑 Stopped cron job: ${jobName}`);
        }
        else {
            console.log(`⚠️  Cron job not found: ${jobName}`);
        }
    }
    static stopAll() {
        console.log('🛑 Stopping all cron jobs...');
        this.jobs.forEach((job, name) => {
            job.stop();
            console.log(`🛑 Stopped: ${name}`);
        });
        this.jobs.clear();
        this.isInitialized = false;
        console.log('✅ All cron jobs stopped');
    }
    static getStatus() {
        const status = {};
        this.jobs.forEach((job, name) => {
            status[name] = 'scheduled';
        });
        return status;
    }
    static async triggerOrderExpirationCheck() {
        try {
            console.log('🔍 Manually triggering order expiration check...');
            const cancelledCount = await orderService_1.OrderService.cancelExpiredOrders();
            console.log(`✅ Manual check completed: ${cancelledCount} orders processed`);
            return cancelledCount;
        }
        catch (error) {
            console.error('❌ Error in manual order expiration check:', error);
            throw error;
        }
    }
}
exports.CronService = CronService;
CronService.isInitialized = false;
CronService.jobs = new Map();
//# sourceMappingURL=cronService.js.map