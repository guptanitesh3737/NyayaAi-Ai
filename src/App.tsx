import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import LanguageToggle from './components/LanguageToggle';
import { Menu, X, Landmark } from 'lucide-react';
import './i18n/config';

export default function App() {
  const [activeCategory, setActiveCategory] = useState('labour');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-bg-dark text-white selection:bg-brand-gold selection:text-brand-navy">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <Sidebar 
        activeCategory={activeCategory} 
        setActiveCategory={(id) => {
          setActiveCategory(id);
          setSidebarOpen(false);
        }} 
        isOpen={sidebarOpen}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative h-full">
        {/* Top Navbar */}
        <nav className="h-16 flex items-center justify-between px-4 md:px-8 glass border-b border-white/5 z-20">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 hover:bg-white/5 rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6 text-brand-gold" />
            </button>
            
            <div className="flex items-center gap-3">
              <Landmark className="w-5 h-5 text-brand-gold hidden sm:block" />
              <div className="hidden sm:block">
                <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-white/40 leading-none">Nepal Legal</p>
                <p className="text-xs font-bold text-white leading-none mt-1">Consolidated Portal</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <LanguageToggle />
          </div>
        </nav>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
          <ChatWindow category={activeCategory} />
        </div>
      </main>
    </div>
  );
}
