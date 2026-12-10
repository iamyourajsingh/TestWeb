import React from 'react';
import { LucideIcon } from 'lucide-react';
import { AnimatedCounter } from './AnimatedEffects';

interface StatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon: LucideIcon;
  tone?: 'red' | 'white' | 'blue' | 'violet' | 'emerald' | 'rose' | 'slate';
  suffix?: string;
  decimals?: number;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'red',
  suffix = '',
  decimals = 0,
}) => {
  const isRedAccent = tone === 'red' || tone === 'rose' || tone === 'violet';

  return (
    <div
      className={`group rounded-2xl border bg-[#161616] p-5 transition-all duration-300 hover:-translate-y-0.5 ${
        isRedAccent
          ? 'border-[#E11D2E]/35 shadow-[0_0_24px_rgba(225,29,46,0.08)] hover:border-[#E11D2E]/70 hover:shadow-[0_0_28px_rgba(225,29,46,0.2)]'
          : 'border-white/10 hover:border-[#E11D2E]/50 hover:shadow-[0_0_24px_rgba(225,29,46,0.14)]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-white/55 truncate">
            {label}
          </p>
          <p
            className={`mt-2 font-display text-2xl font-bold tracking-tight tabular-nums ${
              isRedAccent ? 'text-[#E11D2E]' : 'text-white'
            }`}
          >
            {typeof value === 'number' ? (
              <AnimatedCounter value={value} decimals={decimals} suffix={suffix} />
            ) : (
              value
            )}
          </p>
          {detail && (
            <p className="mt-1.5 text-xs text-white/60 truncate">{detail}</p>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
            isRedAccent
              ? 'border-[#E11D2E]/40 bg-[#E11D2E]/15 text-[#E11D2E] group-hover:bg-[#E11D2E] group-hover:text-white'
              : 'border-white/15 bg-white/5 text-white group-hover:border-[#E11D2E]/50 group-hover:text-[#E11D2E]'
          }`}
        >
          <Icon className="h-4.5 w-4.5" />
        </div>
      </div>
    </div>
  );
};
