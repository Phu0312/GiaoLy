import { db, LittleFaithDatabase } from '@/database/db';
import { Lesson } from '@/types/lesson';

export class LessonService {
  constructor(private database: LittleFaithDatabase = db) {}

  async list(): Promise<Lesson[]> {
    return (await this.database.lessons.toArray()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async get(id: string): Promise<Lesson | undefined> {
    return this.database.lessons.get(id);
  }

  async save(lesson: Lesson): Promise<Lesson> {
    if (!lesson.title.trim()) throw new Error('Vui lòng nhập tên bài học.');
    if (!lesson.number.trim()) throw new Error('Vui lòng nhập số bài.');
    return this.database.transaction('rw', this.database.lessons, async () => {
      const existing = await this.database.lessons.get(lesson.id);
      if (existing && existing.updatedAt !== lesson.updatedAt) {
        throw new Error('Bài học đã được sửa ở nơi khác. Hãy tải lại trước khi lưu.');
      }
      const nextTime = Math.max(Date.now(), existing ? Date.parse(existing.updatedAt) + 1 : 0);
      const saved = { ...lesson, title: lesson.title.trim(), number: lesson.number.trim(), updatedAt: new Date(nextTime).toISOString() };
      await this.database.lessons.put(saved);
      return saved;
    });
  }

  async duplicate(lesson: Lesson): Promise<Lesson> {
    const now = new Date().toISOString();
    const copy = { ...lesson, id: crypto.randomUUID(), title: `${lesson.title} (bản sao)`, status: 'draft' as const,
      qa: lesson.qa.map((item) => ({ ...item, id: crypto.randomUUID() })), createdAt: now, updatedAt: now };
    await this.database.lessons.add(copy);
    return copy;
  }

  async delete(id: string): Promise<void> {
    await this.database.lessons.delete(id);
  }
}

export const lessonService = new LessonService();
