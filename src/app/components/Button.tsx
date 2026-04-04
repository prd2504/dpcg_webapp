import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export function Button({ 
  variant = 'primary', 
  size = 'md', 
  children, 
  className = '',
  ...props 
}: ButtonProps) {
  const baseStyles = 'inline-flex items-center justify-center rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 active:scale-95 shadow-sm hover:shadow-lg';
  
  // Check if custom text color is provided in className
  const hasCustomTextColor = className.includes('text-') || className.includes('!text-');
  
  const variants = {
    primary: `bg-[var(--color-primary)] ${hasCustomTextColor ? '' : 'text-white'} hover:bg-[var(--color-primary-dark)]`,
    secondary: `bg-[var(--color-secondary)] ${hasCustomTextColor ? '' : 'text-[var(--color-text-primary)]'} hover:bg-gray-200`,
    outline: 'border-2 border-[var(--color-primary)] !text-[#1e3a8a] hover:bg-[var(--color-primary)] hover:!text-white',
    ghost: '!text-[#1e3a8a] hover:bg-[var(--color-secondary)]',
  };
  
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
  };
  
  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}