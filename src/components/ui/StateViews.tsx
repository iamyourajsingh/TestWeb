import React from 'react';
import { AlertTriangle, Inbox, LucideIcon, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-[#161616] px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E11D2E]/30 bg-[#E11D2E]/10 text-[#E11D2E]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-4 font-display text-sm font-semibold text-white">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-white/60">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(225,29,46,0.35)] transition-all hover:bg-[#B91C1C] whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to load backend data',
  message,
  onRetry,
}) => {
  const { dataMode, setDataMode } = useApp();

  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#E11D2E]/50 bg-[#E11D2E]/10 p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E11D2E]/50 bg-[#E11D2E]/20 text-[#E11D2E]">
            <AlertTriangle className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              {title}
            </h3>
            <p className="mt-1 text-sm text-white/75">{message}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E11D2E]/50 bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E11D2E] hover:bg-[#E11D2E]/15 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          )}
          {dataMode === 'live' && (
            <button
              type="button"
              onClick={() => setDataMode('demo')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E11D2E] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap"
            >
              Switch to Demo Mode
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 5,
  cols = 5,
}) => {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#161616]">
      <div className="divide-y divide-white/10">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="grid grid-cols-2 gap-4 px-5 py-3.5 sm:grid-cols-5">
            {Array.from({ length: cols }).map((__, cIdx) => (
              <div
                key={cIdx}
                className="h-4 animate-pulse rounded bg-white/10"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
