import Link from 'next/link';

const Footer = () => {
  return (
    <footer className="relative z-10 bg-black/50 backdrop-blur-xl border-t border-white/10 py-16">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          <div className="md:col-span-2">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center transform rotate-45">
                <div className="w-3 h-3 bg-white rounded-sm transform -rotate-45"></div>
              </div>
              <h3 className="font-heading text-2xl font-bold">Swapzy</h3>
            </div>
            <p className="text-gray-400 mb-6 max-w-md">
              Swapzy is a licensed and regulated P2P trading platform. Swapzy offers its products and services in full compliance with Nigerian laws and regulations.
            </p>
          </div>
          
          <div>
            <h4 className="font-heading font-semibold mb-4 text-white">Platform</h4>
            <ul className="space-y-3 text-gray-400">
              <li><Link href="#features" className="hover:text-white transition-colors">Features</Link></li>
              <li><Link href="#security" className="hover:text-white transition-colors">Security</Link></li>
              <li><Link href="#api" className="hover:text-white transition-colors">API</Link></li>
              <li><Link href="#pricing" className="hover:text-white transition-colors">Pricing</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-heading font-semibold mb-4 text-white">Legal</h4>
            <ul className="space-y-3 text-gray-400">
              <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms & Conditions</Link></li>
              <li><Link href="/kyc" className="hover:text-white transition-colors">KYC/AML Policy</Link></li>
              <li><Link href="/support" className="hover:text-white transition-colors">Support</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-white/10 pt-8 text-center text-gray-400">
          <p>&copy; 2025 Swapzy. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer; 