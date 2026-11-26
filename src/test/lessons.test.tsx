import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LittleFaithDatabase } from '@/database/db';
import { LessonService } from '@/services/lessonService';
import { createEmptyLesson } from '@/types/lesson';
import { LessonsPage } from '@/features/lessons/LessonsPage';
import { lessonPages } from '@/features/lessons/LessonAiQuizPage';

describe('Thư viện bài học', () => {
  let database: LittleFaithDatabase;
  beforeEach(async () => {
    localStorage.clear();
    database = new LittleFaithDatabase(`lesson-test-${crypto.randomUUID()}`);
  });

  it('migration v3 lên v4 giữ nguyên câu hỏi và phiên chơi', async () => {
    const name = `lesson-migration-${crypto.randomUUID()}`;
    const old = new Dexie(name);
    old.version(3).stores({ quizzes: 'id, title, category, updatedAt, createdAt', questions: 'id, quizId, orderIndex',
      customCategories: 'id, &name', kvStore: 'key', gameSessions: 'id, quizId, gameMode, savedAt', aiDrafts: 'id, updatedAt' });
    await old.open();
    await old.table('quizzes').put({ id: 'quiz-1', title: 'Bộ cũ' });
    await old.table('questions').put({ id: 'question-1', quizId: 'quiz-1', orderIndex: 0 });
    await old.table('gameSessions').put({ id: 'session-1', quizId: 'quiz-1', gameMode: 'mystery-tiles', savedAt: '2026-01-01' });
    old.close();
    const upgraded = new LittleFaithDatabase(name);
    expect((await upgraded.quizzes.get('quiz-1'))?.title).toBe('Bộ cũ');
    expect(await upgraded.questions.get('question-1')).toBeTruthy();
    expect(await upgraded.gameSessions.get('session-1')).toBeTruthy();
    expect(await upgraded.lessons.count()).toBe(0);
    await upgraded.delete();
  });

  it('lưu, sửa, nhân bản bài học và giữ số hỏi đáp nguyên văn', async () => {
    const service = new LessonService(database);
    const lesson = createEmptyLesson();
    lesson.number = '21'; lesson.title = 'Điều răn thứ hai';
    lesson.qa = [{ id: 'qa-1', number: '078', question: 'Câu hỏi', answer: 'Trả lời' }];
    lesson.poem = 'Dòng một\nDòng hai';
    const saved = await service.save(lesson);
    const changed = await service.save({ ...saved, title: 'Tôn kính Danh Thiên Chúa' });
    const copy = await service.duplicate(changed);
    expect(copy.qa[0].number).toBe('078');
    expect(copy.qa[0].id).not.toBe('qa-1');
    expect(copy.poem).toBe('Dòng một\nDòng hai');
    expect((await service.list())).toHaveLength(2);
    await expect(service.save(saved)).rejects.toThrow('đã được sửa');
    await database.delete();
  });

  it('chuyển đúng các phần bài học đã chọn thành nguồn AI có tham chiếu', () => {
    const first = createEmptyLesson(); first.number = '21'; first.title = 'Điều răn thứ hai';
    first.scripture = 'Ngươi không được dùng Danh Đức Chúa cách bất xứng.';
    first.scriptureReference = 'Xh 20,7';
    first.qa = [{ id: 'qa-1', number: '078', question: 'Ta phải làm gì?', answer: 'Tôn kính Danh Chúa.' }];
    first.notes = 'Ghi chú riêng không dùng để tạo câu hỏi';
    const second = createEmptyLesson(); second.number = '22'; second.title = 'Bài tiếp theo';
    second.keyPoints = ['Ý chính của bài 22'];
    const pages = lessonPages([first, second]);
    expect(pages.map((page) => page.lessonTitle)).toEqual(['Bài 21: Điều răn thứ hai', 'Bài 22: Bài tiếp theo']);
    expect(pages[0].blocks.map((block) => block.id)).toEqual(['l1-b0', 'l1-b1']);
    expect(pages[0].blocks[1].text).toContain('Hỏi đáp 078');
    expect(JSON.stringify(pages)).not.toContain(first.notes);
    expect(pages[1].blocks[0].text).toContain('Ý chính của bài 22');
  });

  it('soạn bài theo từng phần và tự lưu vào IndexedDB', async () => {
    // UI uses the application database; keep it empty for this flow.
    const { db } = await import('@/database/db');
    await db.lessons.clear();
    const user = userEvent.setup({ delay: null });
    render(<LessonsPage onGenerateQuestions={() => {}} />);
    await user.click(screen.getByRole('button', { name: /Tạo bài học/i }));
    await user.type(screen.getByLabelText('Số bài *'), '21');
    await user.type(screen.getByLabelText('Tên bài *'), 'Tôn kính Danh Thiên Chúa');
    await user.click(screen.getByRole('button', { name: /Lời Chúa/i }));
    await user.type(screen.getByLabelText('Trích dẫn Kinh Thánh'), 'Xh 20,7');
    await waitFor(async () => expect((await db.lessons.toArray())[0]?.scriptureReference).toBe('Xh 20,7'), { timeout: 3000 });
    await user.click(screen.getByRole('button', { name: /Xem bài học/i }));
    expect(screen.getByText('Xh 20,7')).toBeInTheDocument();
  });
});
