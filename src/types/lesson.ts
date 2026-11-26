export type LessonStatus = 'draft' | 'completed' | 'approved';

export interface LessonQa {
  id: string;
  number: string;
  question: string;
  answer: string;
}

export interface Lesson {
  id: string;
  bookId: string;
  grade: string;
  number: string;
  title: string;
  pages: string;
  scripture: string;
  scriptureReference: string;
  keyPoints: string[];
  qa: LessonQa[];
  poem: string;
  prayer: string;
  practice: string;
  notes: string;
  imageDataUrl: string;
  status: LessonStatus;
  createdAt: string;
  updatedAt: string;
}

export const BOOKS = [
  { id: 'den-ban-tiec-thanh', name: 'Đến Bàn Tiệc Thánh – Giáo Lý Hồng Ân' },
  { id: 'lon-len-trong-chua-thanh-than', name: 'Lớn Lên Trong Chúa Thánh Thần' },
  { id: 'song-dao', name: 'Sống Đạo' },
] as const;

export function createEmptyLesson(): Lesson {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(), bookId: BOOKS[0].id, grade: '', number: '', title: '', pages: '',
    scripture: '', scriptureReference: '', keyPoints: [], qa: [], poem: '', prayer: '',
    practice: '', notes: '', imageDataUrl: '', status: 'draft', createdAt: now, updatedAt: now,
  };
}
