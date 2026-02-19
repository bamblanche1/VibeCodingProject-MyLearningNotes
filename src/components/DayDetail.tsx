import React, { useState, useEffect, useCallback } from 'react';
import { db, syncChannel, type DayEntry, type MediaItem } from '../db';
import { useLiveQuery } from 'dexie-react-hooks';
import { Edit2, Check, Plus, Trash2, Image as ImageIcon, Link as LinkIcon, Download, ExternalLink, ArrowLeft, X } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import dayjs from 'dayjs';
import { cn } from '../lib/utils';

interface SectionProps {
  title: string;
  value: string;
  onSave: (val: string) => void;
  placeholder: string;
}

const ContentSection: React.FC<SectionProps> = ({ title, value, onSave, placeholder }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value);

  useEffect(() => {
    setTempValue(value);
  }, [value]);

  const handleDone = () => {
    setIsEditing(false);
    if (tempValue !== value) {
      onSave(tempValue);
    }
  };

  return (
    <div className="mb-8 group">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-accent/50">{title}</h3>
      </div>
      
      <div 
        onClick={() => !isEditing && setIsEditing(true)}
        className={cn(
          "rounded-2xl transition-all duration-300 cursor-text",
          isEditing 
            ? "bg-white ring-2 ring-accent/20 shadow-xl p-5" 
            : "bg-bg-secondary/40 p-5 hover:bg-bg-secondary/60"
        )}
      >
        {isEditing ? (
          <textarea
            autoFocus
            className="w-full bg-transparent border-none focus:ring-0 outline-none text-text-main resize-none min-h-[120px] text-sm leading-relaxed"
            value={tempValue}
            onChange={(e) => setTempValue(e.target.value)}
            onBlur={handleDone}
            placeholder={placeholder}
          />
        ) : (
          <div className="text-text-main text-sm leading-relaxed whitespace-pre-wrap min-h-[40px]">
            {value || <span className="text-text-main/20 italic font-medium">点击此处开始记录...</span>}
          </div>
        )}
      </div>
    </div>
  );
};

export const DayDetail: React.FC<{ date: string }> = ({ date }) => {
  const entry = useLiveQuery(() => db.dayEntries.get(date), [date]);
  const media = useLiveQuery(() => db.mediaItems.where('date').equals(date).toArray(), [date]);
  const [enlargedImage, setEnlargedImage] = useState<Blob | null>(null);

  const saveEntry = async (field: keyof DayEntry, value: string) => {
    const updated = {
      date,
      words: entry?.words || '',
      grammar: entry?.grammar || '',
      sentences: entry?.sentences || '',
      articles: entry?.articles || '',
      updatedAt: Date.now(),
      [field]: value
    };
    await db.dayEntries.put(updated);
    syncChannel.postMessage({ type: 'update', date });
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    for (const file of acceptedFiles) {
      const reader = new FileReader();
      reader.onload = async () => {
        const item: MediaItem = {
          date,
          type: 'image',
          content: new Blob([reader.result as ArrayBuffer], { type: file.type }),
          mimeType: file.type,
          createdAt: Date.now()
        };
        await db.mediaItems.add(item);
        syncChannel.postMessage({ type: 'update', date });
      };
      reader.readAsArrayBuffer(file);
    }
  }, [date]);

  const { getRootProps, getInputProps } = useDropzone({ 
    onDrop, 
    accept: { 'image/*': [] },
    noClick: true 
  });

  const addLink = async (url: string) => {
    if (!url) return;
    let linkType: 'youtube' | 'podcast' | 'other' = 'other';
    if (url.includes('youtube.com') || url.includes('youtu.be')) linkType = 'youtube';
    else if (url.includes('spotify.com') || url.includes('apple.com/podcast')) linkType = 'podcast';

    const item: MediaItem = {
      date,
      type: 'link',
      content: url,
      linkType,
      createdAt: Date.now()
    };
    await db.mediaItems.add(item);
    syncChannel.postMessage({ type: 'update', date });
  };

  const deleteMedia = async (id: number) => {
    await db.mediaItems.delete(id);
    syncChannel.postMessage({ type: 'update', date });
  };

  const downloadImage = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col bg-white md:rounded-l-[40px] shadow-2xl overflow-hidden border-l border-accent/5">
      {/* Header */}
      <div className="px-8 md:px-12 py-10 md:py-12 bg-bg-secondary/20 border-b border-accent/5 flex items-end justify-between">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-black text-text-main/80 tracking-tight uppercase">
              {dayjs(date).format('MMM DD')}
            </h1>
            <p className="text-[10px] md:text-xs text-text-main/30 mt-2 font-black uppercase tracking-[0.3em]">
              {dayjs(date).format('dddd')} · Daily Notes
            </p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-3">
           <div className="px-4 py-2 rounded-full border border-accent/10 text-accent/40 text-[9px] font-black uppercase tracking-[0.2em]">
             V1.0 Local-First
           </div>
        </div>
      </div>

      {/* Content Scroll Area */}
      <div className="flex-1 overflow-y-auto px-8 md:px-12 py-12 md:py-16" {...getRootProps()}>
        <input {...getInputProps()} />
        
        <div className="max-w-4xl mx-auto">
          {/* Text Sections */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
            <ContentSection 
              title="单词 (Words)" 
              value={entry?.words || ''} 
              onSave={(v) => saveEntry('words', v)} 
              placeholder="记录今日新词..."
            />
            <ContentSection 
              title="语法 (Grammar)" 
              value={entry?.grammar || ''} 
              onSave={(v) => saveEntry('grammar', v)} 
              placeholder="记录今日语法点..."
            />
            <ContentSection 
              title="句式 (Sentences)" 
              value={entry?.sentences || ''} 
              onSave={(v) => saveEntry('sentences', v)} 
              placeholder="记录今日优美句式..."
            />
            <ContentSection 
              title="文章 (Articles)" 
              value={entry?.articles || ''} 
              onSave={(v) => saveEntry('articles', v)} 
              placeholder="记录今日阅读或写作..."
            />
          </div>

          {/* Media Sections */}
          <div className="mt-12 space-y-12">
            {/* Images */}
            <section>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-accent/80 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" /> 图片记录
                </h3>
                <label className="cursor-pointer flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-bg-secondary hover:bg-accent hover:text-white transition-all active:scale-110">
                  <Plus className="w-3 h-3" /> 添加图片
                  <input type="file" className="hidden" accept="image/*" multiple onChange={(e) => {
                    if (e.target.files) onDrop(Array.from(e.target.files));
                  }} />
                </label>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {media?.filter(m => m.type === 'image').map((m) => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    key={m.id} 
                    className="relative aspect-square rounded-2xl overflow-hidden group shadow-sm cursor-zoom-in"
                    onClick={() => setEnlargedImage(m.content as Blob)}
                  >
                    <img 
                      src={URL.createObjectURL(m.content as Blob)} 
                      alt="Learning record" 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadImage(m.content as Blob, `note-${date}-${m.id}.png`);
                        }}
                        className="p-2 bg-white/20 hover:bg-white/40 rounded-full text-white backdrop-blur-md transition-all cursor-pointer active:scale-125"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteMedia(m.id!);
                        }}
                        className="p-2 bg-red-500/40 hover:bg-red-500/60 rounded-full text-white backdrop-blur-md transition-all cursor-pointer active:scale-125"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
                {media?.filter(m => m.type === 'image').length === 0 && (
                  <div className="col-span-full py-12 border-2 border-dashed border-accent/10 rounded-3xl flex flex-col items-center justify-center text-text-main/20">
                    <ImageIcon className="w-8 h-8 mb-2" />
                    <p className="text-sm text-center px-4">拖拽图片到此处或点击添加</p>
                  </div>
                )}
              </div>
            </section>

            {/* Links */}
            <section>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-accent/80 flex items-center gap-2">
                  <LinkIcon className="w-4 h-4" /> 链接记录
                </h3>
              </div>
              
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input 
                    type="text" 
                    placeholder="粘贴 YouTube 或 播客链接..."
                    className="flex-1 bg-bg-secondary/50 border-none rounded-xl px-4 py-3 text-sm focus:ring-1 focus:ring-accent/30"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        addLink((e.target as HTMLInputElement).value);
                        (e.target as HTMLInputElement).value = '';
                      }
                    }}
                  />
                  <button 
                    onClick={() => {
                      const input = document.querySelector('input[placeholder="粘贴 YouTube 或 播客链接..."]') as HTMLInputElement;
                      addLink(input.value);
                      input.value = '';
                    }}
                    className="px-6 py-3 sm:py-0 bg-accent text-white rounded-xl text-sm font-bold hover:bg-accent/90 transition-all cursor-pointer active:scale-105"
                  >
                    添加
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {media?.filter(m => m.type === 'link').map((m) => (
                    <motion.div 
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={m.id} 
                      className="flex items-center gap-4 p-4 bg-bg-secondary/30 rounded-2xl group hover:bg-bg-secondary/50 transition-colors"
                    >
                      <div className="w-12 h-12 md:w-16 md:h-16 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 overflow-hidden">
                        {m.linkType === 'youtube' ? (
                          <img src={`https://img.youtube.com/vi/${(m.content as string).split('v=')[1]?.split('&')[0] || (m.content as string).split('/').pop()}/default.jpg`} className="w-full h-full object-cover" />
                        ) : (
                          <LinkIcon className="w-6 h-6 text-accent/40" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-bold text-accent/60 uppercase tracking-widest mb-1">{m.linkType}</p>
                        <a href={m.content as string} target="_blank" rel="noreferrer" className="text-sm font-medium text-text-main truncate block hover:text-accent transition-colors">
                          {m.content as string}
                        </a>
                      </div>
                      <div className="flex items-center gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                        <a href={m.content as string} target="_blank" rel="noreferrer" className="p-2 hover:bg-accent/10 rounded-full text-accent transition-all cursor-pointer active:scale-125">
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button onClick={() => deleteMedia(m.id!)} className="p-2 hover:bg-red-500/10 rounded-full text-red-500 transition-all cursor-pointer active:scale-125">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
      
      {/* Footer Status */}
      <div className="px-6 md:px-10 py-4 bg-bg-secondary/10 border-t border-accent/5 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-text-main/30">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="hidden sm:inline">本地 IndexedDB 已就绪</span>
          <span className="sm:hidden">已就绪</span>
        </div>
        <div>
          最后更新: {entry?.updatedAt ? dayjs(entry.updatedAt).format('HH:mm') : '无'}
        </div>
      </div>

      {/* Image Lightbox */}
      <AnimatePresence>
        {enlargedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 md:p-10 cursor-zoom-out"
            onClick={() => setEnlargedImage(null)}
          >
            <button 
              className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
              onClick={() => setEnlargedImage(null)}
            >
              <X className="w-6 h-6" />
            </button>
            <motion.img
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              src={URL.createObjectURL(enlargedImage)}
              alt="Enlarged view"
              className="max-w-full max-h-full rounded-2xl shadow-2xl object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
