import * as cron from 'node-cron';
import { OrderService } from './orderService';
import { WebhookService } from './webhookService';

export class CronService {
  private static isInitialized = false;
  private static jobs: Map<string, cron.ScheduledTask> = new Map();

  /**
   * Initialize all cron jobs
   */
  static async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('Cron service already initialized');
      return;
    }

    try {
      // Start order expiration job - runs every minute
      this.startOrderExpirationJob();

      // Add more cron jobs here as needed
      // this.startOtherJob();

      this.isInitialized = true;
      console.log('✅ Cron service initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize cron service:', error);
      throw error;
    }
  }

  /**
   * Order expiration job - runs every minute to check for expired orders
   */
  private static startOrderExpirationJob(): void {
    const jobName = 'order-expiration';
    
    // Run every minute to check for expired orders
    const task = cron.schedule('* * * * *', async () => {
      try {
        console.log('🔍 Checking for expired orders...');
        const cancelledCount = await OrderService.cancelExpiredOrders();
        
        if (cancelledCount > 0) {
          console.log(`✅ Cancelled ${cancelledCount} expired orders`);
        } else {
          console.log('ℹ️  No expired orders found');
        }
      } catch (error) {
        console.error('❌ Error in order expiration job:', error);
        // Don't throw - we want the cron job to continue running
      }
    });

    this.jobs.set(jobName, task);
    task.start();
    
    console.log(`✅ Started ${jobName} cron job (runs every minute)`);
  }

  /**
   * Example: Clean up old data job (runs daily at midnight)
   * Uncomment and customize as needed
   */
  /*
  private static startCleanupJob(): void {
    const jobName = 'data-cleanup';
    
    // Run daily at midnight
    const task = cron.schedule('0 0 * * *', async () => {
      try {
        console.log('🧹 Running daily cleanup...');
        // Add cleanup logic here
        console.log('✅ Daily cleanup completed');
      } catch (error) {
        console.error('❌ Error in cleanup job:', error);
      }
    }, {
      scheduled: false,
    });

    this.jobs.set(jobName, task);
    task.start();
    
    console.log(`✅ Started ${jobName} cron job (runs daily at midnight)`);
  }
  */

  /**
   * Stop a specific cron job
   */
  static stopJob(jobName: string): void {
    const job = this.jobs.get(jobName);
    if (job) {
      job.stop();
      console.log(`🛑 Stopped cron job: ${jobName}`);
    } else {
      console.log(`⚠️  Cron job not found: ${jobName}`);
    }
  }

  /**
   * Stop all cron jobs
   */
  static stopAll(): void {
    console.log('🛑 Stopping all cron jobs...');
    
    this.jobs.forEach((job, name) => {
      job.stop();
      console.log(`🛑 Stopped: ${name}`);
    });
    
    this.jobs.clear();
    this.isInitialized = false;
    console.log('✅ All cron jobs stopped');
  }

  /**
   * Get status of all cron jobs
   */
  static getStatus(): { [key: string]: string } {
    const status: { [key: string]: string } = {};
    
    this.jobs.forEach((job, name) => {
      // Note: node-cron doesn't expose running status directly
      // We'll just indicate that the job exists and is scheduled
      status[name] = 'scheduled';
    });
    
    return status;
  }

  /**
   * Manually trigger order expiration check (useful for testing)
   */
  static async triggerOrderExpirationCheck(): Promise<number> {
    try {
      console.log('🔍 Manually triggering order expiration check...');
      const cancelledCount = await OrderService.cancelExpiredOrders();
      console.log(`✅ Manual check completed: ${cancelledCount} orders processed`);
      return cancelledCount;
    } catch (error) {
      console.error('❌ Error in manual order expiration check:', error);
      throw error;
    }
  }
} 