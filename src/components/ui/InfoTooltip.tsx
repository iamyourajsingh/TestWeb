import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

export const InfoTooltip: React.FC<{ text: string }> = ({ text }) => {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={text}
        className="rounded-full p-0.5 text-white/50 transition-colors hover:text-[#E11D2E] focus-visible:outline-2 focus-visible:outline-[#E11D2E]"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 z-40 mb-2 w-56 -translate-x-1/2 rounded-xl border border-[#E11D2E]/40 bg-[#111111] px-3 py-2 text-xs font-normal leading-relaxed text-white shadow-[0_0_24px_rgba(225,29,46,0.2)]"
        >
          {text}
        </span>
      )}
    </span>
  );
};
