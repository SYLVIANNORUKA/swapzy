'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';

interface FeatureCardProps {
  title: string;
  description: string;
  iconSrc: string;
}

const FeatureCard = ({ title, description, iconSrc }: FeatureCardProps) => (
  <motion.div 
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    whileHover={{ y: -5 }}
    className="bg-transparent  border border-blue-500/10 rounded-2xl p-8 backdrop-blur-sm transition-all duration-300"
  >
    <div className="mb-4">
      <Image 
        src={iconSrc} 
        alt={title}
        width={100}
        height={100}
        className="object-contain"
      />
    </div>
    <h3 className="font-heading text-xl font-bold text-white mb-4">
      {title}
    </h3>
    <p className="text-gray-300 leading-relaxed">{description}</p>
  </motion.div>
);

export default FeatureCard; 