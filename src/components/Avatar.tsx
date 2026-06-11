import React from 'react';
import { Scale, User } from 'lucide-react';
import { cn } from '../lib/utils';

interface AvatarProps {
  role: 'user' | 'ai';
  className?: string;
}

export default function Avatar({ role, className }: AvatarProps) {
  return (
    <div className={cn(
      "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
      role === 'user' ? "bg-brand-navy border border-white/20" : "bg-brand-gold",
      className
    )}>
      {role === 'user' ? <User className="w-5 h-5" /> : <Scale className="w-5 h-5 text-brand-navy" />}
    </div>
  );
}
