'use client';

import { motion } from 'framer-motion';
import Button from '../ui/Button';
import StatCard from '../ui/StatCard';

const Hero = () => {
  // Partner logos
  const partners = [
    'FirstBank', 'GTBank', 'Zenith', 'UBA', 'Access', 'Fidelity'
  ];

  return (
    <section className="min-h-screen flex items-center justify-center px-6 py-20 relative">
      {/* Animated Hero Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Floating orbs */}
        <motion.div 
          className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl"
          animate={{ 
            x: [0, 50, 0],
            y: [0, -30, 0],
            scale: [1, 1.1, 1]
          }}
          transition={{ 
            duration: 8, 
            repeat: Infinity, 
            ease: "easeInOut" 
          }}
        />
        <motion.div 
          className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl"
          animate={{ 
            x: [0, -40, 0],
            y: [0, 20, 0],
            scale: [1, 1.2, 1]
          }}
          transition={{ 
            duration: 10, 
            repeat: Infinity, 
            ease: "easeInOut",
            delay: 2
          }}
        />
      </div>

      {/* Animated Grid Lines */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Bottom horizontal line */}
        <motion.div 
          className="absolute bottom-10 left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-blue-400/40 to-transparent"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 2, delay: 1.5, ease: "easeOut" }}
        >
          <motion.div 
            className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-300/60 to-transparent"
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
        
        {/* Left vertical line */}
        <motion.div 
          className="absolute left-[12rem] top-20 bottom-20 w-px bg-gradient-to-b from-transparent via-blue-400/40 to-transparent"
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{ duration: 2, delay: 1, ease: "easeOut" }}
        >
          <motion.div 
            className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-300/60 to-transparent"
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          />
        </motion.div>
        
        {/* Right vertical line */}
        <motion.div 
          className="absolute right-[12rem] top-20 bottom-20 w-px bg-gradient-to-b from-transparent via-blue-400/40 to-transparent"
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{ duration: 2, delay: 1.2, ease: "easeOut" }}
        >
          <motion.div 
            className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-300/60 to-transparent"
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          />
        </motion.div>
      </div>

      <div className="max-w-6xl mx-auto text-center relative z-10">
        
        {/* Volume Badge */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-6 py-3 mb-8"
        >
          <span className="text-sm text-gray-300">Facilitating </span>
          <span className="text-sm font-bold text-white mx-1">₦15B+ Worth</span>
          <span className="text-sm text-gray-300"> of Transactions and Counting</span>
        </motion.div>
        
        <motion.h1 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="font-heading text-5xl md:text-7xl lg:text-8xl font-bold mb-8 leading-tight"
        >
          Built for the Flow of{' '}
          <span className="bg-gradient-to-r from-blue-400 to-blue-300 bg-clip-text text-transparent italic">
            Global Trade
          </span>
        </motion.h1>
        
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="text-xl md:text-2xl text-gray-300 mb-12 max-w-4xl mx-auto"
        >
          Seamlessly exchange USDT for Nigerian Naira through our secure P2P platform with verified vendors and instant settlements.
        </motion.p>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-col sm:flex-row gap-6 justify-center mb-20"
        >
          <Button>For Companies</Button>
          <Button variant="outline">For Individuals</Button>
        </motion.div>

        {/* Trust Badge */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="mb-12"
        >
          <p className="text-gray-400 text-sm mb-6">Trusted by leading fintechs, digital-asset platforms and financial institutions in Nigeria.</p>
          <div className="flex flex-wrap justify-center items-center gap-8 opacity-60">
            {partners.map((partner, index) => (
              <motion.div 
                key={partner}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1 + index * 0.1 }}
                className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg px-4 py-2"
              >
                <span className="text-gray-400 text-sm font-medium">{partner}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Stats Section */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.2 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12"
        >
          <div className="relative">
            <StatCard value="₦15B+" label="Processed over ₦15 billion in trades, and growing" delay={0.1} />
            <div className="hidden md:block absolute right-0 top-1/2 transform -translate-y-1/2 w-px h-16 bg-white/20"></div>
          </div>
          
          <div className="relative">
            <StatCard value="24/7" label="Instant Transfers" delay={0.2} />
            <div className="hidden md:block absolute right-0 top-1/2 transform -translate-y-1/2 w-px h-16 bg-white/20"></div>
          </div>
          
          <div className="relative">
            <StatCard value="0.5%" label="Transfer Fees" delay={0.3} />
            <div className="hidden md:block absolute right-0 top-1/2 transform -translate-y-1/2 w-px h-16 bg-white/20"></div>
          </div>
          
          <div>
            <StatCard value="99.9%" label="Uptime" delay={0.4} />
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;