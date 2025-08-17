'use client';

import { motion } from 'framer-motion';
import FeatureCard from '../ui/FeatureCard';

const Features = () => {
  return (
    <section id="features" className="py-24 px-6 bg-black/20 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto">
        
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-20"
        >
          <h2 className="font-heading text-4xl md:text-6xl font-bold mb-6">
            Swapzy <span className="text-blue-400 italic">Features</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          <FeatureCard 
            title="Specialising in High Volume Transactions"
            description="Handle large-scale USDT trades with institutional-grade infrastructure designed for maximum efficiency and security."
            iconSrc="/img/briefcase.webp"
          />
          
          <FeatureCard 
            title="Cross-Border Settlements in Seconds"
            description="Execute USDT-NGN exchanges instantly with our advanced blockchain infrastructure, eliminating traditional banking delays."
            iconSrc="/img/chat.webp"
          />
          
          <FeatureCard 
            title="Fast-Track Compliance & KYC"
            description="Onboard in hours, not days. Our streamlined verification engine keeps you compliant without slowing you down."
            iconSrc="/img/file-select.webp"
          />
          
          <FeatureCard 
            title="Instant Virtual Accounts in NGN"
            description="Spin up fully-functional local Nigerian accounts in under a minute. Hold, receive and send funds like a local. No branch visits required."
            iconSrc="/img/cart.webp"
          />
        </div>
      </div>
    </section>
  );
};

export default Features; 