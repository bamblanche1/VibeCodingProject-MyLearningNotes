/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import dayjs from 'dayjs';
import { Calendar } from './components/Calendar';
import { DayDetail } from './components/DayDetail';
import { syncChannel } from './db';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Search, Settings, User } from 'lucide-react';
import { cn } from './lib/utils';

export default function App() {
  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [currentMonth, setCurrentMonth] = useState(dayjs());
  const [syncKey, setSyncKey] = useState(0);
  const [mobileView, setMobileView] = useState<'calendar' | 'detail'>('calendar');

  // Handle cross-tab sync
  useEffect(() => {
    const handleSync = (event: MessageEvent) => {
      if (event.data.type === 'update') {
        setSyncKey(prev => prev + 1);
      }
    };
    syncChannel.addEventListener('message', handleSync);
    return () => syncChannel.removeEventListener('message', handleSync);
  }, []);

  const handleDateSelect = (date: string) => {
    setSelectedDate(date);
    if (window.innerWidth < 768) {
      document.getElementById('day-detail-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;

      if (e.key === 'ArrowLeft') {
        const newDate = dayjs(selectedDate).subtract(1, 'day');
        setSelectedDate(newDate.format('YYYY-MM-DD'));
        if (newDate.month() !== currentMonth.month()) {
          setCurrentMonth(newDate);
        }
      } else if (e.key === 'ArrowRight') {
        const newDate = dayjs(selectedDate).add(1, 'day');
        setSelectedDate(newDate.format('YYYY-MM-DD'));
        if (newDate.month() !== currentMonth.month()) {
          setCurrentMonth(newDate);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedDate, currentMonth]);

  return (
    <div className="flex flex-col md:flex-row h-screen w-full bg-bg-primary overflow-hidden">
      {/* Sidebar Rail - Hidden on mobile, shown on desktop */}
      <aside className="hidden md:flex w-20 flex-col items-center py-8 border-r border-accent/5 bg-white/50 backdrop-blur-xl z-20">
        <div className="w-12 h-12 bg-accent rounded-2xl flex items-center justify-center shadow-lg shadow-accent/20 mb-12">
          <BookOpen className="text-white w-6 h-6" />
        </div>
        
        <nav className="flex flex-col gap-8">
          <button className="p-3 text-accent bg-accent/10 rounded-xl transition-all cursor-pointer active:scale-110">
            <BookOpen className="w-6 h-6" />
          </button>
          <button className="p-3 text-text-main/30 hover:text-accent transition-all cursor-pointer active:scale-110">
            <Search className="w-6 h-6" />
          </button>
          <button className="p-3 text-text-main/30 hover:text-accent transition-all cursor-pointer active:scale-110">
            <User className="w-6 h-6" />
          </button>
          <button className="p-3 text-text-main/30 hover:text-accent transition-all cursor-pointer active:scale-110">
            <Settings className="w-6 h-6" />
          </button>
        </nav>
      </aside>

      {/* Main Content Area - Scrollable on mobile */}
      <main className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden relative">
        {/* Left: Calendar (35% on desktop, full on mobile) */}
        <section className="w-full md:w-[35%] md:min-w-[450px] flex flex-col bg-bg-primary shrink-0">
          <div className="px-6 md:px-10 py-10 md:py-12">
            <Calendar 
              selectedDate={selectedDate} 
              onDateSelect={handleDateSelect}
              currentMonth={currentMonth}
              setCurrentMonth={setCurrentMonth}
              key={`cal-${syncKey}`}
            />
          </div>
        </section>

        {/* Right: Detail (65% on desktop, follows calendar on mobile) */}
        <section id="day-detail-section" className="flex-1 min-h-screen md:min-h-0 md:h-full relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedDate}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="h-full w-full"
            >
              <DayDetail 
                date={selectedDate} 
                key={`detail-${syncKey}`} 
              />
            </motion.div>
          </AnimatePresence>
        </section>
      </main>

      {/* Mobile Bottom Nav - Only on mobile */}
      <nav className="md:hidden h-16 flex items-center justify-around border-t border-accent/5 bg-white/80 backdrop-blur-xl z-20">
        <button className="p-3 text-accent bg-accent/10 rounded-xl">
          <BookOpen className="w-6 h-6" />
        </button>
        <button className="p-3 text-text-main/30">
          <Search className="w-6 h-6" />
        </button>
        <button className="p-3 text-text-main/30">
          <User className="w-6 h-6" />
        </button>
        <button className="p-3 text-text-main/30">
          <Settings className="w-6 h-6" />
        </button>
      </nav>
    </div>
  );
}
