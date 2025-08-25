# Swapzy - P2P STRK-to-Naira Exchange Platform

A modern peer-to-peer exchange platform for trading STRK tokens with Nigerian Naira, built with Next.js, Node.js, and Starknet.js.

Live website : https://swapzy-ngn.vercel.app/

Pitch slide : https://drive.google.com/file/d/1rHy3QZhr3BOcyAmFboTXetTpbr_GKca-/view?usp=sharing

Demo video : https://drive.google.com/file/d/10uYLIXuW7lcoW65JX8McNpNBO_PlOUFm/view?usp=sharing

## 🚀 Features

- **Secure P2P Trading**: Direct trading between users and verified vendors
- **Real-time Rates**: Live exchange rates with competitive pricing
- **Automated Payments**: Paystack virtual accounts for seamless transactions
- **Blockchain Verification**: Starknet.js integration for STRK token verification
- **Modern UI**: Clean, responsive design with crypto-focused UX
- **Real-time Updates**: Live transaction status and notifications

## 🛠 Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express.js, TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Payment**: Paystack (Virtual Accounts)
- **Blockchain**: Starknet.js for STRK tokens

## 📁 Project Structure

```
swapzy/
├── client/          # Next.js frontend
├── backend/         # Node.js backend
├── database/        # PostgreSQL setup
└── package.json     # Root package.json
```

## 🔧 Setup Instructions

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- Paystack account
- Starknet RPC endpoint

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/swapzy.git
   cd swapzy
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Setup environment variables**
   ```bash
   cp backend/.env.example backend/.env
   # Edit backend/.env with your configuration
   ```

4. **Setup database**
   ```bash
   npm run db:migrate
   npm run db:generate
   ```

5. **Start development servers**
   ```bash
   npm run dev
   ```

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login

### Trading
- `GET /api/vendors` - List all vendors with rates
- `POST /api/trade/sell` - Initiate sell transaction
- `POST /api/trade/buy` - Initiate buy transaction
- `PUT /api/trade/approve/:id` - Vendor approves transaction
- `POST /api/trade/submit-hash` - Submit blockchain hash

### Payments
- `POST /api/payment/webhook` - Paystack webhook handler
- `GET /api/payment/status/:id` - Check payment status

### Blockchain
- `POST /api/blockchain/verify` - Verify STRK transaction

## 📱 User Flows

### Selling STRK
1. Browse vendor listings
2. Select vendor with best rate
3. Enter STRK amount and bank details
4. Vendor approves transaction
5. System generates virtual account
6. Vendor sends NGN to virtual account
7. User sends STRK to vendor's wallet
8. System verifies transaction
9. NGN transferred to user's bank

### Buying STRK
1. Browse vendor listings
2. Select vendor with best rate
3. Enter STRK amount and wallet address
4. Vendor approves transaction
5. System generates virtual account
6. User sends NGN to virtual account
7. Vendor sends STRK to user's wallet
8. System verifies transaction
9. NGN transferred to vendor's bank

## 🔐 Security Features

- JWT authentication
- Input validation
- Rate limiting
- Transaction timeouts
- Secure payment processing
- Blockchain verification

## 🚀 Deployment

### Backend
```bash
cd backend
npm run build
npm start
```

### Frontend
```bash
cd client
npm run build
npm start
```

## 📝 Environment Variables

```env
DATABASE_URL=postgresql://username:password@localhost:5432/swapzy
JWT_SECRET=your-jwt-secret
PAYSTACK_SECRET_KEY=sk_test_your_secret_key
PAYSTACK_PUBLIC_KEY=pk_test_your_public_key
STARKNET_RPC_URL=https://starknet-mainnet.public.blastapi.io
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, email support@swapzy.com or join our Slack channel. 
