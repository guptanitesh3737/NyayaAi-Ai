import React, { useState, useRef, useEffect } from 'react';
import { Send, Trash2, Scale, Paperclip, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import axios, { AxiosError } from 'axios';
import MessageBubble from './MessageBubble';
import { motion, AnimatePresence } from 'motion/react';

interface Message {
  role: 'user' | 'ai';
  content: string;
  sources?: { text: string; source: string }[];
  confidence?: string;
}

interface ChatWindowProps {
  category: string;
}

export default function ChatWindow({ category }: ChatWindowProps) {
  const { t, i18n } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.includes('pdf')) {
      alert("Please upload a PDF document.");
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post('/api/ingest', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: t('uploadSuccess') + ` (${response.data.chunks_indexed} chunks indexed)` 
      }]);
    } catch (error) {
      console.error("Upload Error:", error);
      const detail = error instanceof AxiosError
        ? error.response?.data?.error ?? error.message
        : String(error);
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: `${t('uploadError')}: ${detail}` 
      }]);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    const currentInput = input;
    setInput('');
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await axios.post('/api/query', {
        question: currentInput,
        language: i18n.language,
        category: category
      });

      const aiMessage: Message = {
        role: 'ai',
        content: response.data.answer,
        sources: response.data.sources,
        confidence: response.data.confidence
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error("Chat Error:", error);
      const detail = error instanceof AxiosError
        ? error.response?.data?.error ?? error.message
        : String(error);
      setMessages(prev => [...prev, { 
        role: 'ai', 
        content: `${t('chatError')}: ${detail}` 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => setMessages([]);

  return (
    <div className="flex flex-col h-full bg-bg-dark overflow-hidden relative">
      {/* Header */}
      <header className="p-4 border-b border-white/10 flex items-center justify-between glass z-10">
        <div className="flex items-center gap-2">
          <Scale className="text-brand-gold w-5 h-5" />
          <h2 className="font-bold text-lg">{t(`categories.${category}`)}</h2>
        </div>
        <button 
          onClick={clearChat}
          className="text-white/40 hover:text-red-400 transition-colors flex items-center gap-2 text-xs font-bold uppercase tracking-widest"
        >
          <Trash2 className="w-4 h-4" />
          <span className="hidden sm:inline">{t('clearChat')}</span>
        </button>
      </header>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth custom-scrollbar"
      >
        <AnimatePresence initial={false}>
          {messages.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4"
            >
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center border border-white/10 mb-2">
                <Scale className="w-8 h-8 text-white/20" />
              </div>
              <h3 className="text-2xl font-bold text-white/50">{t('welcome')}</h3>
              <p className="text-xs text-white/30 max-w-xs">{t('disclaimer')}</p>
            </motion.div>
          ) : (
            messages.map((msg, i) => (
              <MessageBubble key={i} {...msg} />
            ))
          )}
        </AnimatePresence>
        
        {isLoading && (
          <div className="flex items-center gap-3 p-4">
            <div className="w-8 h-8 bg-brand-gold rounded-full flex items-center justify-center animate-pulse">
              <Scale className="w-5 h-5 text-brand-navy" />
            </div>
            <div className="bg-white/5 px-4 py-3 rounded-2xl flex items-center gap-3">
              <Loader2 className="w-4 h-4 animate-spin text-brand-gold" />
              <span className="text-xs font-bold uppercase tracking-widest text-white/40">Analyzing Legislation...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 bg-bg-dark border-t border-white/10 z-10">
        <div className="max-w-4xl mx-auto relative flex items-center group">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept="application/pdf"
          />
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="absolute left-4 text-white/30 hover:text-brand-gold transition-colors disabled:opacity-50"
          >
            {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
          </button>
          
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder={t('inputPlaceholder')}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-16 focus:outline-none focus:border-brand-gold transition-all text-white placeholder:text-white/20"
          />
          
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="absolute right-3 p-2 bg-brand-gold text-brand-navy rounded-xl hover:scale-105 active:scale-95 disabled:opacity-50 disabled:scale-100 transition-all shadow-lg"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
