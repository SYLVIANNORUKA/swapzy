'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

const Button = ({ 
  variant = 'primary', 
  size = 'md', 
  children, 
  icon, 
  className = '',
  onClick,
  disabled = false,
  type = 'button'
}: ButtonProps) => {
  const baseClasses = 'font-semibold rounded-full transition-all duration-300 flex items-center justify-center space-x-2 cursor-pointer';
  
  const variants = {
    primary: 'bg-blue-600 text-white',
    secondary: 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-2xl',
    outline: 'border-2 border-white/30 text-white bg-blue-500'
  };

  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg'
  };

  const hoverAnimation = {
    scale: variant === 'outline' ? 1.02 : 1.05
  };

  return (
    <motion.button
      whileHover={hoverAnimation}
      whileTap={{ scale: 0.95 }}
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={onClick}
      disabled={disabled}
      type={type}
    >
      {icon && <span>{icon}</span>}
      <span>{children}</span>
    </motion.button>
  );
};

export default Button; 