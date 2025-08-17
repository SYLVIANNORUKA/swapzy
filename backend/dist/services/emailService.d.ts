declare class EmailService {
    private transporter;
    constructor();
    generateOTP(): string;
    getOTPExpiration(): Date;
    sendOTPEmail(email: string, otp: string, fullName: string): Promise<boolean>;
    sendWelcomeEmail(email: string, fullName: string): Promise<boolean>;
    private getOTPEmailTemplate;
    private getWelcomeEmailTemplate;
    sendEmail(email: string, subject: string, text: string): Promise<boolean>;
    testConnection(): Promise<boolean>;
}
declare const _default: EmailService;
export default _default;
//# sourceMappingURL=emailService.d.ts.map