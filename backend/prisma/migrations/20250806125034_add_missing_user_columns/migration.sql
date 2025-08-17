-- CreateEnum
CREATE TYPE "OrderType" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('PERSONAL', 'BUSINESS');

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "listing_id" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_vendor" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "paystack_customer_code" TEXT,
ADD COLUMN     "paystack_customer_id" INTEGER;

-- AlterTable
ALTER TABLE "vendors" ADD COLUMN     "paystack_account_id" INTEGER,
ADD COLUMN     "paystack_account_name" TEXT,
ADD COLUMN     "paystack_account_number" TEXT,
ADD COLUMN     "paystack_bank_id" INTEGER,
ADD COLUMN     "paystack_bank_name" TEXT,
ALTER COLUMN "business_name" DROP NOT NULL,
ALTER COLUMN "strk_rate_per_naira" DROP NOT NULL,
ALTER COLUMN "min_amount" DROP NOT NULL,
ALTER COLUMN "max_amount" DROP NOT NULL;

-- CreateTable
CREATE TABLE "listings" (
    "id" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "order_type" "OrderType" NOT NULL,
    "rate" DOUBLE PRECISION NOT NULL,
    "min_amount" DOUBLE PRECISION NOT NULL,
    "max_amount" DOUBLE PRECISION NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_accounts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "account_name" TEXT NOT NULL,
    "account_number" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "bank_code" TEXT NOT NULL,
    "account_type" "AccountType" NOT NULL DEFAULT 'PERSONAL',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_accounts_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "listings" ADD CONSTRAINT "listings_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_accounts" ADD CONSTRAINT "user_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
