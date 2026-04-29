import React from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Briefcase, 
  Home, 
  ShieldAlert, 
  ShoppingCart, 
  Users, 
  Scale, 
  MapPin, 
  MessageSquare,
  ChevronRight,
  Heart,
  Building2,
  Receipt
} from 'lucide-react';
import { cn } from '../lib/utils';

const CATEGORIES = [
  { id: 'labour', icon: Briefcase, key: 'labour' },
  { id: 'property', icon: Home, key: 'property' },
  { id: 'criminal', icon: ShieldAlert, key: 'criminal' },
  { id: 'consumer', icon: ShoppingCart, key: 'consumer' },
  { id: 'women', icon: Users, key: 'women' },
  { id: 'constitution', icon: Scale, key: 'constitution' },
  { id: 'government', icon: MapPin, key: 'government' },
  { id: 'family', icon: Heart, key: 'family' },
  { id: 'business', icon: Building2, key: 'business' },
  { id: 'tax', icon: Receipt, key: 'tax' },
];

interface SidebarProps {
  activeCategory: string;
  setActiveCategory: (id: string) => void;
  isOpen: boolean;
}

export default function Sidebar({ activeCategory, setActiveCategory, isOpen }: SidebarProps) {
  const { t } = useTranslation();

  return (
    <aside className={cn(
      "fixed inset-y-0 left-0 z-30 w-72 bg-bg-surface border-r border-white/10 transition-transform duration-300 ease-in-out md:relative md:translate-x-0",
      isOpen ? "translate-x-0" : "-translate-x-full"
    )}>
      <div className="flex flex-col h-full">
        <div className="p-6 border-bottom border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-gold rounded-full flex items-center justify-center">
            <Scale className="text-brand-navy w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight text-white">Nyaya AI</h1>
            <p className="text-[10px] uppercase tracking-widest text-brand-gold font-bold">न्याय AIAssistant</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all group",
                activeCategory === cat.id 
                  ? "bg-brand-gold text-brand-navy shadow-lg" 
                  : "text-white/70 hover:bg-white/5 hover:text-white"
              )}
            >
              <cat.icon className={cn(
                "w-5 h-5",
                activeCategory === cat.id ? "text-brand-navy" : "text-white/40 group-hover:text-brand-gold"
              )} />
              <span className="flex-1 text-left font-medium">
                {t(`categories.${cat.key}`)}
              </span>
              <ChevronRight className={cn(
                "w-4 h-4 transition-transform",
                activeCategory === cat.id ? "rotate-90" : "opacity-0 group-hover:opacity-100"
              )} />
            </button>
          ))}
        </nav>

        <div className="p-4 mt-auto">
          <div className="p-4 glass rounded-2xl">
            <div className="flex items-center gap-3 mb-2">
              <MessageSquare className="w-4 h-4 text-brand-gold" />
              <span className="text-xs font-bold uppercase tracking-wider text-white/50">History</span>
            </div>
            <p className="text-xs text-white/40 italic">New session started...</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
