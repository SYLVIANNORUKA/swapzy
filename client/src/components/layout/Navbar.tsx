'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import Button from '../ui/Button';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <motion.header 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed top-0 left-0 right-0 z-50 mt-5 px-4"
    >
      <div className="max-w-7xl mx-auto px-6 relative backdrop-blur-xl border border-blue-500/10 rounded-full transition-all duration-300">

        <div className="flex justify-between items-center py-3 relative z-10">
          <motion.div 
            className="flex items-center space-x-3"
            whileHover={{ scale: 1.02 }}
          >
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center transform rotate-45">
              <div className="w-3 h-3 bg-white rounded-sm transform -rotate-45"></div>
            </div>
            <h1 className="font-heading text-2xl font-bold text-white">Swapzy</h1>
          </motion.div>
          
          <nav className="hidden md:flex items-center space-x-8">
            <a href="#features" className="text-gray-300 hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="text-gray-300 hover:text-white transition-colors">How it Works</a>
            <a href="#about" className="text-gray-300 hover:text-white transition-colors">About</a>
            <a href="#contact" className="text-gray-300 hover:text-white transition-colors">Contact</a>
          </nav>
          
          <div className="hidden md:flex items-center space-x-4">
            <Link href="/auth/login" className="text-gray-300 hover:text-white transition-colors font-medium">
              Sign In
            </Link>
            <Link href="/auth/register">
              <Button>Get Started</Button>
            </Link>
          </div>

          <button 
            className="md:hidden p-2"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden backdrop-blur-xl border-t border-white/10"
          >
            <div className="px-3 py-4 space-y-4">
              <a href="#features" className="block text-gray-300 hover:text-white">Features</a>
              <a href="#how-it-works" className="block text-gray-300 hover:text-white">How it Works</a>
              <a href="#about" className="block text-gray-300 hover:text-white">About</a>
              <a href="#contact" className="block text-gray-300 hover:text-white">Contact</a>
              <div className="pt-4 border-t border-white/10 space-y-3">
                <Link href="/auth/login" className="block w-full text-left text-gray-300 hover:text-white">Sign In</Link>
                <Link href="/auth/register">
                  <Button className="w-full">Get Started</Button>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </motion.header>
  );
};

export default Navbar; 