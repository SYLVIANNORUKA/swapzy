'use client';

import { motion } from 'framer-motion';
import Button from '../ui/Button';

const CTA = () => {
  return (
    <section className="py-24 px-6 bg-black/30 backdrop-blur-sm">
      <div className="max-w-4xl mx-auto text-center">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="font-heading text-4xl md:text-6xl font-bold mb-8">
            Make Your <span className="text-blue-400 italic">Money</span>{' '}
            <span className="text-blue-400 italic">Flow</span> with Swapzy
          </h2>
          <p className="text-xl text-gray-300 mb-12 max-w-3xl mx-auto">
            Handle large-scale USDT trades with institutional-grade infrastructure designed for maximum efficiency and security.
          </p>
          <div className="flex flex-col sm:flex-row gap-6 justify-center">
            <Button>For Companies</Button>
            <Button variant="secondary">For Individuals</Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CTA; 