import { describe, expect, it, vi } from 'vitest';
import { LittleFaithDatabase } from '@/database/db';
import { createEmptyLesson } from '@/types/lesson';
import { createFullBackup, importFullBackup, parseFullBackup, previewBackup } from '@/services/backupService';

describe('Sao lưu local', () => {
  it('xuất và nhập gộp đủ bài học, ảnh, câu hỏi, phiên cũ, bản nháp slide; không ghi đè ID trùng', async () => {
    const source = new LittleFaithDatabase(`backup-source-${crypto.randomUUID()}`);
    const target = new LittleFaithDatabase(`backup-target-${crypto.randomUUID()}`);
    const lesson = createEmptyLesson(); lesson.title = 'Bài 21'; lesson.number = '21'; lesson.imageDataUrl = 'data:image/png;base64,AA==';
    await source.lessons.add(lesson);
    await source.quizzes.add({ id: 'quiz-1', title: 'Bộ cũ' } as never);
    await source.questions.add({ id: 'q-1', quizId: 'quiz-1', orderIndex: 0 } as never);
    await source.gameSessions.add({ id: 'session-1', quizId: 'quiz-1', gameMode: 'mystery-tiles', savedAt: '2026-01-01' } as never);
    await source.slideDecks.add({ id: 'deck-1', title: 'Bản nháp', lessonIds: [lesson.id], outline: [], slides: [], updatedAt: '2026-01-01' } as never);
    const backup = parseFullBackup(JSON.stringify(await createFullBackup(source)));
    expect(backup.collections.lessons[0].imageDataUrl).toBe('data:image/png;base64,AA==');
    await target.quizzes.add({ id: 'quiz-1', title: 'Bộ trên máy' } as never);
    const preview = await previewBackup(backup, target);
    expect(preview.collisions.quizzes).toBe(1);
    await importFullBackup(backup, 'merge', target);
    expect((await target.quizzes.get('quiz-1'))?.title).toBe('Bộ trên máy');
    expect(await target.questions.count()).toBe(0);
    expect(await target.lessons.count()).toBe(1);
    expect(await target.gameSessions.count()).toBe(1);
    expect(await target.slideDecks.count()).toBe(1);
    await importFullBackup(backup, 'replace', target);
    expect((await target.quizzes.get('quiz-1'))?.title).toBe('Bộ cũ');
    expect(await target.questions.count()).toBe(1);
    await source.delete(); await target.delete();
  });

  it('file sai phiên bản hoặc câu hỏi mồ côi bị từ chối trước khi xóa dữ liệu hiện có', async () => {
    const database = new LittleFaithDatabase(`backup-invalid-${crypto.randomUUID()}`);
    await database.lessons.add({ ...createEmptyLesson(), title: 'Giữ nguyên', number: '1' });
    const backup = await createFullBackup(database);
    expect(() => parseFullBackup(JSON.stringify({ ...backup, schemaVersion: 999 }))).toThrow('không tương thích');
    const orphan = structuredClone(backup);
    orphan.collections.questions.push({ id: 'orphan', quizId: 'missing' } as never);
    await expect(importFullBackup(orphan, 'replace', database)).rejects.toThrow('không thuộc bộ');
    expect(await database.lessons.count()).toBe(1);
    await database.delete();
  });

  it('nhập thay thế xóa bản nháp cục bộ vắng trong file, nhập gộp giữ bản nháp hiện có', async () => {
    const database = new LittleFaithDatabase(`backup-local-${crypto.randomUUID()}`);
    const key = `lesson-draft-v1:${crypto.randomUUID()}`;
    localStorage.setItem(key, 'bản nháp trên máy');
    const backup = await createFullBackup(database);
    backup.localDrafts = {};
    await importFullBackup(backup, 'merge', database);
    expect(localStorage.getItem(key)).toBe('bản nháp trên máy');
    await importFullBackup(backup, 'replace', database);
    expect(localStorage.getItem(key)).toBeNull();
    await database.delete();
  });

  it('lỗi ghi bản nháp khi nhập không thay đổi IndexedDB hoặc bản nháp hiện có', async () => {
    const database = new LittleFaithDatabase(`backup-rollback-${crypto.randomUUID()}`);
    const lesson = createEmptyLesson(); lesson.title = 'Bài đang có'; lesson.number = '1';
    await database.lessons.add(lesson);
    const oldKey = `lesson-draft-v1:${crypto.randomUUID()}`;
    const newKey = `lesson-draft-v1:${crypto.randomUUID()}`;
    localStorage.setItem(oldKey, 'giữ lại');
    const backup = await createFullBackup(database);
    backup.collections.lessons = [];
    backup.localDrafts = { [newKey]: 'không thể lưu' };
    const originalSetItem = localStorage.setItem.bind(localStorage);
    const spy = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === newKey) throw new Error('Hết dung lượng');
      originalSetItem(key, value);
    });
    await expect(importFullBackup(backup, 'replace', database)).rejects.toThrow('Hết dung lượng');
    spy.mockRestore();
    expect(await database.lessons.count()).toBe(1);
    expect(localStorage.getItem(oldKey)).toBe('giữ lại');
    expect(localStorage.getItem(newKey)).toBeNull();
    await database.delete();
  });
});
