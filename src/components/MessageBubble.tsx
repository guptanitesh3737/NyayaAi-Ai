import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Scale, User, ShieldCheck, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { useTranslation } from 'react-i18next';
import SourceCard from './SourceCard';

interface MessageProps {
  role: 'user' | 'ai';
  content: string;
  sources?: { text: string; source: string }[];
  confidence?: string;
}

export default function MessageBubble({ role, content, sources, confidence }: MessageProps) {
  const { t } = useTranslation();
  
  return (
    <div className={cn(
      "flex flex-col gap-2 p-4 animate-in fade-in slide-in-from-bottom-4 duration-300",
      role === 'user' ? "items-end" : "items-start"
    )}>
      <div className={cn(
        "flex gap-3 max-w-[85%]",
        role === 'user' ? "flex-row-reverse" : "flex-row"
      )}>
        <div className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
          role === 'user' ? "bg-brand-navy border border-white/20" : "bg-brand-gold"
        )}>
          {role === 'user' ? <User className="w-5 h-5" /> : <Scale className="w-5 h-5 text-brand-navy" />}
        </div>
        
        <div className={cn(
          "rounded-2xl px-4 py-3 shadow-md",
          role === 'user' 
            ? "bg-brand-navy border border-white/10" 
            : "bg-white/10 backdrop-blur-sm border border-white/5"
        )}>
          <div className="prose prose-invert prose-sm">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        </div>
      </div>

      {role === 'ai' && (
        <div className="ml-11 flex flex-col gap-3 w-full max-w-[80%]">
          {confidence && (
            <div className="flex items-center gap-2 text-[10px] uppercase font-bold tracking-widest text-white/40">
              {confidence === 'high' ? <ShieldCheck className="w-3 h-3 text-green-500" /> : <AlertCircle className="w-3 h-3 text-yellow-500" />}
              {t('confidence')}: <span className={cn(
                confidence === 'high' ? "text-green-500" : "text-yellow-500"
              )}>{t(confidence)}</span>
            </div>
          )}
          
          {sources && sources.length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-white/40">{t('sources')}</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sources.map((src, i) => (
                  <SourceCard key={i} source={src.source} text={src.text} />
                ))}
              </div>
            </div>
          )}

          <p className="text-[10px] text-white/30 italic mt-2 border-t border-white/5 pt-2">
            {t('disclaimer')}
          </p>
        </div>
      )}
    </div>
  );
}
