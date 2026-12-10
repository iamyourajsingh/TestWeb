import React from 'react';
import { motion } from 'motion/react';

interface BrandLogoProps {
  darkText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
}) => {
  const boxSize =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span
        className={`relative flex ${boxSize} items-center justify-center rounded-xl border border-[#E11D2E]/60 bg-[#111111] shadow-[0_0_18px_rgba(225,29,46,0.35)]`}
      >
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [0.35, 0.85, 0.35], scale: [0.96, 1.06, 0.96] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-xl border border-[#E11D2E]"
        />
        <svg
          viewBox="0 0 28 28"
          className="relative h-5 w-5"
          fill="none"
          aria-hidden="true"
        >
          <polygon
            points="14,2 25,8.5 25,19.5 14,26 3,19.5 3,8.5"
            stroke="#E11D2E"
            strokeWidth="2"
            fill="rgba(225,29,46,0.14)"
          />
          <path
            d="M9.5 14.5L12.7 17.7L18.8 10.8"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className={`font-display ${textSize} font-bold tracking-tight text-white`}>
        Test<span className="text-[#E11D2E]">Web</span>
      </span>
    </span>
  );
};
