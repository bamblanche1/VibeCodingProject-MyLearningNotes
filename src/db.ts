import Dexie, { type Table } from 'dexie';

export interface DayEntry {
  date: string; // YYYY-MM-DD
  words: string;
  grammar: string;
  sentences: string;
  articles: string;
  updatedAt: number;
}

export interface MediaItem {
  id?: number;
  date: string;
  type: 'image' | 'link';
  content: Blob | string; // Blob for image, string for URL
  mimeType?: string;
  linkType?: 'youtube' | 'podcast' | 'other';
  thumbnail?: string;
  title?: string;
  createdAt: number;
}

export class MyDatabase extends Dexie {
  dayEntries!: Table<DayEntry>;
  mediaItems!: Table<MediaItem>;

  constructor() {
    super('LanguageNotesDB');
    this.version(1).stores({
      dayEntries: 'date, updatedAt',
      mediaItems: '++id, date, type'
    });
  }
}

export const db = new MyDatabase();

// Broadcast Channel for cross-tab sync
export const syncChannel = new BroadcastChannel('study-log-sync');
