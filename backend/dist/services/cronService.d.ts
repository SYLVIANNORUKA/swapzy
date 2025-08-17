export declare class CronService {
    private static isInitialized;
    private static jobs;
    static initialize(): Promise<void>;
    private static startOrderExpirationJob;
    static stopJob(jobName: string): void;
    static stopAll(): void;
    static getStatus(): {
        [key: string]: string;
    };
    static triggerOrderExpirationCheck(): Promise<number>;
}
//# sourceMappingURL=cronService.d.ts.map