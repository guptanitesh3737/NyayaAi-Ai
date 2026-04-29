import React, { useState } from 'react';
import { FileText, ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils';

interface SourceCardProps {
  source: string;
  text: string;
}

export default function SourceCard({ source, text }: SourceCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white/5 border border-white/10 rounded-lg overflow-hidden transition-all">
      <button 
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-2 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-2">
          <FileText className="w-3 h-3 text-brand-gold" />
          <span className="text-[10px] font-bold text-white/70 truncate uppercase tracking-tighter">{source}</span>
        </div>
        <ChevronDown className={cn("w-3 h-3 text-white/30 transition-transform", expanded && "rotate-180")} />
      </button>
      
      {expanded && (
        <div className="p-2 pt-0 text-[10px] text-white/50 border-t border-white/5 leading-relaxed">
          {text}
        </div>
      )}
    </div>
  );
}
