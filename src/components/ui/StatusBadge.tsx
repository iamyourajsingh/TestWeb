import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MinusCircle,
  PauseCircle,
  XCircle,
} from 'lucide-react';

type StatusValue =
  | 'Passed'
  | 'Failed'
  | 'Pending'
  | 'Skipped'
  | 'Running'
  | 'Completed'
  | 'Scanning'
  | 'Active'
  | 'Paused'
  | 'Draft'
  | 'Mismatch'
  | 'Approved'
  | 'Within Threshold'
  | 'Available'
  | 'Busy'
  | 'Offline';

export const StatusBadge: React.FC<{ status: StatusValue }> = ({ status }) => {
  const config: Record<
    StatusValue,
    { icon: React.ReactNode; badgeClass: string }
  > = {
    Passed: {
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white" />,
      badgeClass: 'border-white/25 bg-white/10 text-white',
    },
    Completed: {
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white" />,
      badgeClass: 'border-white/25 bg-white/10 text-white',
    },
    Active: {
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white" />,
      badgeClass: 'border-white/25 bg-white/10 text-white',
    },
    Approved: {
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white" />,
      badgeClass: 'border-white/25 bg-white/10 text-white',
    },
    'Within Threshold': {
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white" />,
      badgeClass: 'border-white/25 bg-white/10 text-white',
    },
    Available: {
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white" />,
      badgeClass: 'border-white/25 bg-white/10 text-white',
    },
    Failed: {
      icon: <XCircle className="h-3.5 w-3.5 shrink-0 text-[#E11D2E]" />,
      badgeClass: 'border-[#E11D2E]/50 bg-[#E11D2E]/15 text-[#E11D2E]',
    },
    Mismatch: {
      icon: <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#E11D2E]" />,
      badgeClass: 'border-[#E11D2E]/50 bg-[#E11D2E]/15 text-[#E11D2E]',
    },
    Offline: {
      icon: <XCircle className="h-3.5 w-3.5 shrink-0 text-[#E11D2E]" />,
      badgeClass: 'border-[#E11D2E]/50 bg-[#E11D2E]/15 text-[#E11D2E]',
    },
    Running: {
      icon: <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#E11D2E]" />,
      badgeClass: 'border-[#E11D2E]/40 bg-[#E11D2E]/10 text-white',
    },
    Scanning: {
      icon: <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#E11D2E]" />,
      badgeClass: 'border-[#E11D2E]/40 bg-[#E11D2E]/10 text-white',
    },
    Pending: {
      icon: <Clock className="h-3.5 w-3.5 shrink-0 text-white/60" />,
      badgeClass: 'border-white/15 bg-white/5 text-white/75',
    },
    Busy: {
      icon: <Clock className="h-3.5 w-3.5 shrink-0 text-[#E11D2E]" />,
      badgeClass: 'border-[#E11D2E]/35 bg-[#E11D2E]/10 text-white/85',
    },
    Paused: {
      icon: <PauseCircle className="h-3.5 w-3.5 shrink-0 text-white/60" />,
      badgeClass: 'border-white/15 bg-white/5 text-white/75',
    },
    Skipped: {
      icon: <MinusCircle className="h-3.5 w-3.5 shrink-0 text-white/50" />,
      badgeClass: 'border-white/10 bg-white/5 text-white/60',
    },
    Draft: {
      icon: <MinusCircle className="h-3.5 w-3.5 shrink-0 text-white/50" />,
      badgeClass: 'border-white/10 bg-white/5 text-white/60',
    },
  };

  const entry = config[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${entry.badgeClass}`}
    >
      {entry.icon}
      <span>{status}</span>
    </span>
  );
};

export const PriorityLabel: React.FC<{
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
}> = ({ priority }) => {
  const styles: Record<'Critical' | 'High' | 'Medium' | 'Low', string> = {
    Critical: 'text-[#E11D2E] font-semibold',
    High: 'text-white font-semibold',
    Medium: 'text-white/75 font-medium',
    Low: 'text-white/50 font-normal',
  };

  return (
    <span className={`text-xs whitespace-nowrap ${styles[priority]}`}>
      {priority}
    </span>
  );
};
