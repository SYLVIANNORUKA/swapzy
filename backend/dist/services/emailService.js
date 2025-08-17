"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const nodemailer_1 = __importDefault(require("nodemailer"));
const crypto_1 = __importDefault(require("crypto"));
class EmailService {
    constructor() {
        this.transporter = nodemailer_1.default.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || '587'),
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
    }
    generateOTP() {
        return crypto_1.default.randomInt(100000, 999999).toString();
    }
    getOTPExpiration() {
        const expirationMinutes = parseInt(process.env.OTP_EXPIRES_IN || '10');
        return new Date(Date.now() + expirationMinutes * 60 * 1000);
    }
    async sendOTPEmail(email, otp, fullName) {
        try {
            const mailOptions = {
                from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
                to: email,
                subject: 'Verify Your Swapzy Account',
                html: this.getOTPEmailTemplate(otp, fullName),
            };
            await this.transporter.sendMail(mailOptions);
            return true;
        }
        catch (error) {
            console.error('Error sending OTP email:', error);
            return false;
        }
    }
    async sendWelcomeEmail(email, fullName) {
        try {
            const mailOptions = {
                from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
                to: email,
                subject: 'Welcome to Swapzy!',
                html: this.getWelcomeEmailTemplate(fullName),
            };
            await this.transporter.sendMail(mailOptions);
            return true;
        }
        catch (error) {
            console.error('Error sending welcome email:', error);
            return false;
        }
    }
    getOTPEmailTemplate(otp, fullName) {
        return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verify Your Swapzy Account</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .otp-box { background: white; border: 2px solid #667eea; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
          .otp-code { font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 5px; margin: 10px 0; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; }
          .button { background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 Verify Your Email</h1>
            <p>Welcome to Swapzy - Your Trusted STRK Exchange</p>
          </div>
          <div class="content">
            <h2>Hello ${fullName}!</h2>
            <p>Thank you for registering with Swapzy. To complete your account setup, please verify your email address using the OTP code below:</p>
            
            <div class="otp-box">
              <p><strong>Your Verification Code:</strong></p>
              <div class="otp-code">${otp}</div>
              <p><small>This code expires in ${process.env.OTP_EXPIRES_IN || 10} minutes</small></p>
            </div>

            <p>Enter this code in the verification page to activate your account and start trading STRK tokens securely.</p>
            
            <p><strong>Security Tips:</strong></p>
            <ul>
              <li>Never share this code with anyone</li>
              <li>Swapzy will never ask for your OTP via phone or email</li>
              <li>If you didn't request this, please ignore this email</li>
            </ul>
          </div>
          <div class="footer">
            <p>© 2024 Swapzy. All rights reserved.</p>
            <p>This is an automated email, please do not reply.</p>
          </div>
        </div>
      </body>
      </html>
    `;
    }
    getWelcomeEmailTemplate(fullName) {
        return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to Swapzy!</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .feature-box { background: white; border-left: 4px solid #667eea; padding: 15px; margin: 15px 0; border-radius: 5px; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; }
          .button { background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Welcome to Swapzy!</h1>
            <p>Your account has been successfully verified</p>
          </div>
          <div class="content">
            <h2>Hello ${fullName}!</h2>
            <p>Congratulations! Your Swapzy account is now active and ready to use. You can now start trading STRK tokens with confidence.</p>
            
            <h3>What you can do now:</h3>
            <div class="feature-box">
              <h4>🔄 Trade STRK Tokens</h4>
              <p>Buy and sell STRK tokens with competitive rates</p>
            </div>
            <div class="feature-box">
              <h4>🏪 Become a Vendor</h4>
              <p>Set your own rates and earn from trading</p>
            </div>
            <div class="feature-box">
              <h4>🔐 Secure Transactions</h4>
              <p>All trades are protected with our secure escrow system</p>
            </div>

            <p style="text-align: center;">
              <a href="#" class="button">Start Trading Now</a>
            </p>

            <p><strong>Need Help?</strong></p>
            <p>If you have any questions or need assistance, our support team is here to help you get started.</p>
          </div>
          <div class="footer">
            <p>© 2024 Swapzy. All rights reserved.</p>
            <p>Happy Trading! 🚀</p>
          </div>
        </div>
      </body>
      </html>
    `;
    }
    async sendEmail(email, subject, text) {
        try {
            const mailOptions = {
                from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
                to: email,
                subject: subject,
                text: text,
            };
            await this.transporter.sendMail(mailOptions);
            return true;
        }
        catch (error) {
            console.error('Error sending email:', error);
            return false;
        }
    }
    async testConnection() {
        try {
            await this.transporter.verify();
            return true;
        }
        catch (error) {
            console.error('Email service connection failed:', error);
            return false;
        }
    }
}
exports.default = new EmailService();
//# sourceMappingURL=emailService.js.map