import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

export const AnimatedCounter: React.FC<{
  value: number;
  decimals?: number;
  suffix?: string;
  durationMs?: number;
}> = ({ value, decimals = 0, suffix = '', durationMs = 750 }) => {
  const [display, setDisplay] = useState<number>(value);
  const prevRef = useRef<number>(0);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = Number.isFinite(value) ? value : 0;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (endVal - startVal) * eased;
      setDisplay(current);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        prevRef.current = endVal;
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [value, durationMs]);

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();

  return (
    <span className="tabular-nums">
      {formatted}
      {suffix}
    </span>
  );
};

export const FuturisticBackdrop: React.FC<{ subtle?: boolean }> = ({ subtle = false }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Subtle geometric dark grid */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Animated Red Radial Glows */}
      <motion.div
        animate={{
          scale: [1, 1.08, 1],
          opacity: subtle ? [0.16, 0.24, 0.16] : [0.24, 0.38, 0.24],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-36 -left-24 h-[460px] w-[460px] rounded-full blur-[130px]"
        style={{ background: 'radial-gradient(circle, rgba(225,29,46,0.55) 0%, rgba(17,17,17,0) 70%)' }}
      />

      <motion.div
        animate={{
          scale: [1, 1.12, 1],
          opacity: subtle ? [0.12, 0.2, 0.12] : [0.2, 0.34, 0.2],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
        className="absolute top-1/3 -right-28 h-[420px] w-[420px] rounded-full blur-[140px]"
        style={{ background: 'radial-gradient(circle, rgba(225,29,46,0.45) 0%, rgba(17,17,17,0) 70%)' }}
      />

      {/* Floating geometric shapes */}
      {!subtle && (
        <>
          <div className="animate-float-slow absolute top-24 left-[12%] h-3 w-3 rotate-45 border border-[#E11D2E]/60 bg-[#E11D2E]/20" />
          <div
            className="animate-float-slow absolute top-48 right-[16%] h-4 w-4 rounded-full border border-[#E11D2E]/50 bg-[#E11D2E]/15"
            style={{ animationDelay: '1.8s' }}
          />
          <div
            className="animate-float-slow absolute bottom-32 left-[22%] h-2.5 w-2.5 rotate-12 bg-[#E11D2E]/45"
            style={{ animationDelay: '3.1s' }}
          />
          <div
            className="animate-float-slow absolute top-[62%] right-[10%] h-5 w-5 rotate-45 border border-white/20"
            style={{ animationDelay: '2.4s' }}
          />
        </>
      )}
    </div>
  );
};
