"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.specs = exports.swaggerUi = void 0;
const swagger_jsdoc_1 = __importDefault(require("swagger-jsdoc"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
exports.swaggerUi = swagger_ui_express_1.default;
const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Swapzy API',
            version: '1.0.0',
            description: 'P2P STRK Token Exchange Platform API Documentation',
            contact: {
                name: 'Swapzy Team',
                email: 'support@swapzy.com',
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT',
            },
        },
        servers: [
            {
                url: 'http://localhost:3030',
                description: 'Development server',
            },
            {
                url: 'https://api.swapzy.com',
                description: 'Production server',
            },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                },
            },
            schemas: {
                User: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            description: 'Unique user identifier',
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            description: 'User email address',
                        },
                        fullName: {
                            type: 'string',
                            description: 'User full name',
                        },
                        phone: {
                            type: 'string',
                            description: 'User phone number',
                        },
                        bankAccountName: {
                            type: 'string',
                            description: 'Bank account holder name',
                        },
                        bankAccountNumber: {
                            type: 'string',
                            description: 'Bank account number',
                        },
                        bankCode: {
                            type: 'string',
                            description: 'Bank code',
                        },
                        walletAddress: {
                            type: 'string',
                            description: 'Starknet wallet address',
                        },
                        emailVerified: {
                            type: 'boolean',
                            description: 'Email verification status',
                        },
                        isVendor: {
                            type: 'boolean',
                            description: 'Whether user is a vendor',
                        },
                        paystackCustomerId: {
                            type: 'integer',
                            description: 'Paystack customer ID',
                        },
                        paystackCustomerCode: {
                            type: 'string',
                            description: 'Paystack customer code',
                        },
                        kycStatus: {
                            type: 'string',
                            enum: ['PENDING', 'APPROVED', 'REJECTED'],
                            description: 'KYC verification status',
                        },
                        isActive: {
                            type: 'boolean',
                            description: 'User account status',
                        },
                        vendor: {
                            allOf: [
                                { $ref: '#/components/schemas/Vendor' },
                                { nullable: true },
                            ],
                            description: 'Vendor profile if user is a vendor',
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Account creation timestamp',
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Account last update timestamp',
                        },
                    },
                },
                Vendor: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            description: 'Unique vendor identifier',
                        },
                        reputationScore: {
                            type: 'number',
                            description: 'Vendor reputation score (0-5)',
                        },
                        totalTransactions: {
                            type: 'integer',
                            description: 'Total completed transactions',
                        },
                        approvalStatus: {
                            type: 'string',
                            enum: ['PENDING', 'APPROVED', 'REJECTED'],
                            description: 'Vendor approval status',
                        },
                        isActive: {
                            type: 'boolean',
                            description: 'Vendor active status',
                        },
                        paystackAccountNumber: {
                            type: 'string',
                            description: 'Paystack dedicated account number',
                        },
                        paystackAccountName: {
                            type: 'string',
                            description: 'Paystack account name',
                        },
                        paystackBankName: {
                            type: 'string',
                            description: 'Paystack bank name',
                        },
                        paystackBankId: {
                            type: 'integer',
                            description: 'Paystack bank ID',
                        },
                        paystackAccountId: {
                            type: 'integer',
                            description: 'Paystack account ID',
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Vendor creation timestamp',
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Vendor last update timestamp',
                        },
                    },
                },
                Transaction: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            description: 'Unique transaction identifier',
                        },
                        type: {
                            type: 'string',
                            enum: ['BUY', 'SELL'],
                            description: 'Transaction type',
                        },
                        amountStrk: {
                            type: 'number',
                            description: 'Amount in STRK tokens',
                        },
                        amountNgn: {
                            type: 'number',
                            description: 'Amount in Nigerian Naira',
                        },
                        rate: {
                            type: 'number',
                            description: 'Exchange rate used for the transaction',
                        },
                        status: {
                            type: 'string',
                            enum: ['PENDING', 'APPROVED', 'PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'COMPLETED', 'CANCELLED', 'REJECTED'],
                            description: 'Transaction status',
                        },
                        paymentExpiresAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Payment expiration timestamp',
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Transaction creation timestamp',
                        },
                    },
                },
                VirtualAccount: {
                    type: 'object',
                    properties: {
                        account_number: {
                            type: 'string',
                            description: 'Virtual account number',
                        },
                        account_name: {
                            type: 'string',
                            description: 'Account name',
                        },
                        bank_name: {
                            type: 'string',
                            description: 'Bank name',
                        },
                        bank_code: {
                            type: 'string',
                            description: 'Bank code',
                        },
                        reference: {
                            type: 'string',
                            description: 'Payment reference',
                        },
                        currency: {
                            type: 'string',
                            description: 'Currency (NGN)',
                        },
                        expires_at: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Account expiration time',
                        },
                    },
                },
                PaystackCustomer: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'integer',
                            description: 'Paystack customer ID',
                        },
                        email: {
                            type: 'string',
                            description: 'Customer email',
                        },
                        customer_code: {
                            type: 'string',
                            description: 'Paystack customer code',
                        },
                        first_name: {
                            type: 'string',
                            description: 'Customer first name',
                        },
                        last_name: {
                            type: 'string',
                            description: 'Customer last name',
                        },
                        phone: {
                            type: 'string',
                            description: 'Customer phone number',
                        },
                        integration: {
                            type: 'integer',
                            description: 'Paystack integration ID',
                        },
                        domain: {
                            type: 'string',
                            description: 'Domain (test/live)',
                        },
                        identified: {
                            type: 'boolean',
                            description: 'Customer identification status',
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Customer creation timestamp',
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Customer update timestamp',
                        },
                    },
                },
                DedicatedAccount: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'integer',
                            description: 'Dedicated account ID',
                        },
                        account_number: {
                            type: 'string',
                            description: 'Account number',
                        },
                        account_name: {
                            type: 'string',
                            description: 'Account name',
                        },
                        bank: {
                            type: 'object',
                            properties: {
                                id: {
                                    type: 'integer',
                                    description: 'Bank ID',
                                },
                                name: {
                                    type: 'string',
                                    description: 'Bank name',
                                },
                                slug: {
                                    type: 'string',
                                    description: 'Bank slug',
                                },
                            },
                        },
                        assigned: {
                            type: 'boolean',
                            description: 'Account assignment status',
                        },
                        currency: {
                            type: 'string',
                            description: 'Account currency',
                        },
                        active: {
                            type: 'boolean',
                            description: 'Account active status',
                        },
                        customer: {
                            $ref: '#/components/schemas/PaystackCustomer',
                        },
                    },
                },
                VendorStatusResponse: {
                    type: 'object',
                    properties: {
                        isVendor: {
                            type: 'boolean',
                            description: 'Whether user is marked as vendor',
                        },
                        hasPaystackIntegration: {
                            type: 'boolean',
                            description: 'Whether user has Paystack customer setup',
                        },
                        hasVendorProfile: {
                            type: 'boolean',
                            description: 'Whether user has completed vendor profile',
                        },
                        user: {
                            $ref: '#/components/schemas/User',
                        },
                        vendor: {
                            allOf: [
                                { $ref: '#/components/schemas/Vendor' },
                                { nullable: true },
                            ],
                            description: 'Vendor profile if exists',
                        },
                    },
                },
                BecomeVendorResponse: {
                    type: 'object',
                    properties: {
                        user: {
                            $ref: '#/components/schemas/User',
                        },
                        paystackCustomer: {
                            $ref: '#/components/schemas/PaystackCustomer',
                        },
                        dedicatedAccount: {
                            $ref: '#/components/schemas/DedicatedAccount',
                        },
                    },
                },
                Listing: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            description: 'Unique listing identifier',
                        },
                        vendorId: {
                            type: 'string',
                            description: 'Vendor ID who created the listing',
                        },
                        orderType: {
                            type: 'string',
                            enum: ['BUY', 'SELL'],
                            description: 'Type of order (BUY or SELL)',
                        },
                        rate: {
                            type: 'number',
                            description: 'Exchange rate (USD to NGN)',
                        },
                        minAmount: {
                            type: 'number',
                            description: 'Minimum transaction amount (NGN)',
                        },
                        maxAmount: {
                            type: 'number',
                            description: 'Maximum transaction amount (NGN)',
                        },
                        isActive: {
                            type: 'boolean',
                            description: 'Whether the listing is active',
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Listing creation timestamp',
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Listing last update timestamp',
                        },
                        vendor: {
                            $ref: '#/components/schemas/Vendor',
                        },
                    },
                },
                UserAccount: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            description: 'Unique account identifier',
                        },
                        userId: {
                            type: 'string',
                            description: 'User ID who owns the account',
                        },
                        accountName: {
                            type: 'string',
                            description: 'Account holder name (from bank)',
                        },
                        accountNumber: {
                            type: 'string',
                            description: 'Bank account number',
                        },
                        bankName: {
                            type: 'string',
                            description: 'Bank name',
                        },
                        bankCode: {
                            type: 'string',
                            description: 'Bank code',
                        },
                        accountType: {
                            type: 'string',
                            enum: ['PERSONAL', 'BUSINESS'],
                            description: 'Account type',
                        },
                        isDefault: {
                            type: 'boolean',
                            description: 'Whether this is the default account',
                        },
                        isActive: {
                            type: 'boolean',
                            description: 'Whether the account is active',
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Account creation timestamp',
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Account last update timestamp',
                        },
                    },
                },
                ApiResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            description: 'Response status',
                        },
                        message: {
                            type: 'string',
                            description: 'Response message',
                        },
                        data: {
                            type: 'object',
                            description: 'Response data',
                        },
                    },
                },
                Error: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false,
                        },
                        message: {
                            type: 'string',
                            description: 'Error message',
                        },
                        statusCode: {
                            type: 'integer',
                            description: 'HTTP status code',
                        },
                    },
                },
            },
        },
        tags: [
            {
                name: 'Authentication',
                description: 'User authentication and account management',
            },
            {
                name: 'Vendors',
                description: 'Vendor management and listings',
            },
            {
                name: 'Listings',
                description: 'Buy/Sell listing management',
            },
            {
                name: 'Accounts',
                description: 'User bank account management',
            },
            {
                name: 'Exchange Rates',
                description: 'Currency exchange rate information',
            },
        ],
    },
    apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};
const specs = (0, swagger_jsdoc_1.default)(options);
exports.specs = specs;
//# sourceMappingURL=swagger.js.map