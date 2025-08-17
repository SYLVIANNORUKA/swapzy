'use client';

import { motion } from 'framer-motion';

const HowItWorks = () => {
  const features = [
    {
      title: "Frictionless NGN–USDT Corridor",
      description: "Bridge markets with direct stablecoin rails tailored to Nigeria-Global flows.",
      icon: "🌍"
    },
    {
      title: "Fully Licensed Operations",
      description: "Operate under robust Nigerian and global regulations for maximum trust.",
      icon: "🏛️"
    },
    {
      title: "On- and Off-Ramp Anywhere, Anytime",
      description: "Convert fiat to crypto on StarkNet, Ethereum, and more.",
      icon: "🔄"
    },
    {
      title: "Multi-Chain Ready",
      description: "Plug in once, access multiple blockchains without extra hurdles or steps.",
      icon: "⛓️"
    }
  ];

  return (
    <section id="how-it-works" className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-20"
        >
          <h2 className="font-heading text-4xl md:text-6xl font-bold mb-16">
            How Swapzy <span className="text-blue-400 italic">Works</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16">
          {features.map((item, index) => (
            <motion.div 
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 hover:bg-white/10 transition-all duration-300"
            >
              <div className="text-4xl mb-4">{item.icon}</div>
              <h3 className="font-heading text-xl font-bold text-white mb-4">{item.title}</h3>
              <p className="text-gray-300 leading-relaxed">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks; 