"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Seeding database...');
    const adminPassword = await bcryptjs_1.default.hash('admin123', 10);
    const adminUser = await prisma.user.upsert({
        where: { email: 'admin@swapzy.com' },
        update: {},
        create: {
            email: 'admin@swapzy.com',
            password: adminPassword,
            fullName: 'Admin User',
            phone: '+2348123456789',
            kycStatus: 'APPROVED',
            bankAccountName: 'Admin Bank Account',
            bankAccountNumber: '1234567890',
            bankCode: '011',
            walletAddress: '0x123456789abcdef',
        },
    });
    const vendorPassword = await bcryptjs_1.default.hash('vendor123', 10);
    const vendorUser = await prisma.user.upsert({
        where: { email: 'vendor@swapzy.com' },
        update: {},
        create: {
            email: 'vendor@swapzy.com',
            password: vendorPassword,
            fullName: 'Test Vendor',
            phone: '+2348123456790',
            kycStatus: 'APPROVED',
            bankAccountName: 'Vendor Bank Account',
            bankAccountNumber: '0987654321',
            bankCode: '058',
            walletAddress: '0xabcdef123456789',
        },
    });
    const vendor = await prisma.vendor.upsert({
        where: { userId: vendorUser.id },
        update: {},
        create: {
            userId: vendorUser.id,
            businessName: 'SwapZy Exchange',
            approvalStatus: 'APPROVED',
            strkRatePerNaira: 0.002,
            minAmount: 0.1,
            maxAmount: 1000,
            reputationScore: 4.8,
            totalTransactions: 150,
        },
    });
    const vendor2Password = await bcryptjs_1.default.hash('vendor2123', 10);
    const vendor2User = await prisma.user.upsert({
        where: { email: 'vendor2@swapzy.com' },
        update: {},
        create: {
            email: 'vendor2@swapzy.com',
            password: vendor2Password,
            fullName: 'Premium Vendor',
            phone: '+2348123456791',
            kycStatus: 'APPROVED',
            bankAccountName: 'Premium Bank Account',
            bankAccountNumber: '1122334455',
            bankCode: '070',
            walletAddress: '0xfedcba987654321',
        },
    });
    const vendor2 = await prisma.vendor.upsert({
        where: { userId: vendor2User.id },
        update: {},
        create: {
            userId: vendor2User.id,
            businessName: 'Premium Crypto Exchange',
            approvalStatus: 'APPROVED',
            strkRatePerNaira: 0.0019,
            minAmount: 0.5,
            maxAmount: 5000,
            reputationScore: 4.9,
            totalTransactions: 300,
        },
    });
    const testPassword = await bcryptjs_1.default.hash('test123', 10);
    const testUser = await prisma.user.upsert({
        where: { email: 'test@swapzy.com' },
        update: {},
        create: {
            email: 'test@swapzy.com',
            password: testPassword,
            fullName: 'Test User',
            phone: '+2348123456792',
            kycStatus: 'APPROVED',
            bankAccountName: 'Test User Account',
            bankAccountNumber: '2233445566',
            bankCode: '044',
            walletAddress: '0x987654321fedcba',
        },
    });
    console.log('✅ Database seeded successfully!');
    console.log('👤 Admin user:', adminUser.email);
    console.log('🏪 Vendor 1:', vendorUser.email);
    console.log('🏪 Vendor 2:', vendor2User.email);
    console.log('👤 Test user:', testUser.email);
    console.log('🔑 Default password for all users: [usertype]123');
}
main()
    .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map