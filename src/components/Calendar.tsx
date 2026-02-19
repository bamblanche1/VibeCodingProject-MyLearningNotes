import React from 'react';
import dayjs from 'dayjs';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { cn } from '../lib/utils';

interface CalendarProps {
  selectedDate: string;
  onDateSelect: (date: string) => void;
  currentMonth: dayjs.Dayjs;
  setCurrentMonth: (month: dayjs.Dayjs) => void;
}

export const Calendar: React.FC<CalendarProps> = ({
  selectedDate,
  onDateSelect,
  currentMonth,
  setCurrentMonth,
}) => {
  const startOfMonth = currentMonth.startOf('month');
  const endOfMonth = currentMonth.endOf('month');
  const daysInMonth = currentMonth.daysInMonth();
  
  // Get the day of the week for the 1st of the month (0-6, 0 is Sunday)
  const startDay = startOfMonth.day();
  
  // Fetch all entries for the current month to show markers
  const monthEntries = useLiveQuery(async () => {
    const start = startOfMonth.format('YYYY-MM-DD');
    const end = endOfMonth.format('YYYY-MM-DD');
    const entries = await db.dayEntries.where('date').between(start, end, true, true).toArray();
    const media = await db.mediaItems.where('date').between(start, end, true, true).toArray();
    
    const markedDates = new Set<string>();
    entries.forEach(e => {
      if (e.words || e.grammar || e.sentences || e.articles) markedDates.add(e.date);
    });
    media.forEach(m => markedDates.add(m.date));
    
    return markedDates;
  }, [currentMonth]);

  const prevMonth = () => setCurrentMonth(currentMonth.subtract(1, 'month'));
  const nextMonth = () => setCurrentMonth(currentMonth.add(1, 'month'));

  const days = [];
  // Padding for the start of the month
  for (let i = 0; i < startDay; i++) {
    days.push(<div key={`pad-${i}`} className="h-12 w-full" />);
  }

  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = currentMonth.date(i).format('YYYY-MM-DD');
    const isSelected = dateStr === selectedDate;
    const isToday = dateStr === dayjs().format('YYYY-MM-DD');
    const hasContent = monthEntries?.has(dateStr);

    days.push(
      <button
        key={dateStr}
        onClick={() => onDateSelect(dateStr)}
        className={cn(
          "relative aspect-square w-full flex flex-col items-center justify-center rounded-2xl transition-all duration-300 group cursor-pointer active:scale-95",
          isSelected ? "bg-accent text-white shadow-lg shadow-accent/30 scale-105 z-10" : "hover:bg-bg-secondary text-text-main",
          isToday && !isSelected && "ring-2 ring-accent/20"
        )}
      >
        <span className={cn(
          "text-base font-semibold z-10",
          isSelected ? "text-white" : "text-text-main"
        )}>{i}</span>
        {hasContent && (
          <div 
            className={cn(
              "absolute bottom-2 w-1.5 h-1.5 rounded-full transition-colors",
              isSelected ? "bg-white" : "bg-mark"
            )} 
          />
        )}
      </button>
    );
  }

  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-end justify-between mb-12">
        <div>
          <div className="flex items-baseline gap-3">
            <h2 className="text-6xl font-black text-text-main tracking-tighter leading-none">
              {currentMonth.format('MMM').toUpperCase()}
            </h2>
            <span className="text-2xl font-bold text-accent/40 tracking-tight">
              {currentMonth.format('YYYY')}
            </span>
          </div>
          <p className="text-[10px] text-accent/60 font-black mt-3 uppercase tracking-[0.3em] border-l-2 border-accent/20 pl-3">
            Learning Progress
          </p>
        </div>
        <div className="flex gap-2 pb-1">
          <button onClick={prevMonth} className="p-3 hover:bg-bg-secondary rounded-2xl transition-all duration-200 active:scale-90 cursor-pointer border border-accent/5 bg-white/50">
            <ChevronLeft className="w-5 h-5 text-text-main/60" />
          </button>
          <button onClick={nextMonth} className="p-3 hover:bg-bg-secondary rounded-2xl transition-all duration-200 active:scale-90 cursor-pointer border border-accent/5 bg-white/50">
            <ChevronRight className="w-5 h-5 text-text-main/60" />
          </button>
        </div>
      </div>

      <div className="calendar-grid gap-2 mb-4">
        {weekDays.map(d => (
          <div key={d} className="text-center text-[10px] font-black text-accent/30 py-2 uppercase tracking-tighter">
            {d}
          </div>
        ))}
      </div>

      <div className="calendar-grid gap-3 flex-1">
        {days}
      </div>
      
      <div className="mt-10 pt-8 border-t border-accent/5">
        <div className="flex items-center gap-3 text-xs font-bold text-text-main/40 uppercase tracking-widest">
          <div className="w-2.5 h-2.5 rounded-full bg-mark shadow-sm shadow-mark/40" />
          <span>有学习记录</span>
        </div>
      </div>
    </div>
  );
};
