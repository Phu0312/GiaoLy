import { db, LittleFaithDatabase, CustomCategoryRecord, KeyValueRecord, PersistedSessionRecord } from '@/database/db';
import { Quiz, Question } from '@/types/quiz';
import { AiQuizDraftRecord } from '@/types/aiQuiz';
import { Lesson } from '@/types/lesson';
import { SlideDeck } from '@/types/slides';

export const BACKUP_FORMAT = 'little-faith-complete-v1';
export const BACKUP_SCHEMA_VERSION = 5;
const LOCAL_KEYS = ['little_faith_active_session_v1'];
const LOCAL_PREFIXES = ['lesson-draft-v1:', 'lesson-ai-draft-v1:'];

export interface BackupCollections {
  quizzes: Quiz[];
  questions: Question[];
  customCategories: CustomCategoryRecord[];
  kvStore: KeyValueRecord[];
  gameSessions: PersistedSessionRecord[];
  aiDrafts: AiQuizDraftRecord[];
  lessons: Lesson[];
  slideDecks: SlideDeck[];
}

export interface FullBackup {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  collections: BackupCollections;
  localDrafts: Record<string, string>;
}

const collectionNames = ['quizzes', 'questions', 'customCategories', 'kvStore', 'gameSessions', 'aiDrafts', 'lessons', 'slideDecks'] as const;
type CollectionName = typeof collectionNames[number];
const keyOf = (name: CollectionName, record: Record<string, unknown>) => String(record[name === 'kvStore' ? 'key' : 'id']);

function collectLocalDrafts(): Record<string, string> {
  const result: Record<string, string> = {};
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index);
    if (key && (LOCAL_KEYS.includes(key) || LOCAL_PREFIXES.some((prefix) => key.startsWith(prefix)))) {
      const value = localStorage.getItem(key);
      if (value !== null) result[key] = value;
    }
  }
  return result;
}

export async function createFullBackup(database: LittleFaithDatabase = db): Promise<FullBackup> {
  const collections = {} as BackupCollections;
  await database.transaction('r', collectionNames.map((name) => database.table(name)), async () => {
    for (const name of collectionNames) {
      (collections[name] as unknown) = await database.table(name).toArray();
    }
  });
  return { format: BACKUP_FORMAT, schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt: new Date().toISOString(), collections,
    localDrafts: collectLocalDrafts() };
}

export function parseFullBackup(text: string): FullBackup {
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new Error('File JSON không hợp lệ.'); }
  if (!value || typeof value !== 'object') throw new Error('File sao lưu không hợp lệ.');
  const payload = value as Partial<FullBackup>;
  if (payload.format !== BACKUP_FORMAT) throw new Error('Định dạng sao lưu không được hỗ trợ.');
  if (payload.schemaVersion !== BACKUP_SCHEMA_VERSION) throw new Error(`Phiên bản dữ liệu ${payload.schemaVersion ?? '?'} không tương thích với phiên bản ${BACKUP_SCHEMA_VERSION}.`);
  if (typeof payload.exportedAt !== 'string' || Number.isNaN(Date.parse(payload.exportedAt))) throw new Error('Bản sao lưu thiếu thời điểm xuất hợp lệ.');
  if (!payload.collections || typeof payload.collections !== 'object') throw new Error('Bản sao lưu thiếu dữ liệu.');
  for (const name of collectionNames) {
    const rows = payload.collections[name];
    if (!Array.isArray(rows)) throw new Error(`Bản sao lưu thiếu bảng ${name}.`);
    const seen = new Set<string>();
    for (const row of rows) {
      if (!row || typeof row !== 'object') throw new Error(`Bảng ${name} có dòng không hợp lệ.`);
      const key = keyOf(name, row as unknown as Record<string, unknown>);
      if (!key || key === 'undefined' || key === 'null' || seen.has(key)) throw new Error(`Bảng ${name} có khóa trùng hoặc thiếu.`);
      seen.add(key);
    }
  }
  const collections = payload.collections as BackupCollections;
  const quizIds = new Set(collections.quizzes.map((quiz) => quiz.id));
  if (collections.questions.some((question) => !quizIds.has(question.quizId))) throw new Error('Bản sao lưu có câu hỏi không thuộc bộ câu hỏi nào.');
  if (collections.lessons.some((lesson) => !lesson.title || !lesson.number || !Array.isArray(lesson.qa) || !Array.isArray(lesson.keyPoints))) throw new Error('Bản sao lưu có bài học không hợp lệ.');
  if (collections.slideDecks.some((deck) => !Array.isArray(deck.slides) || !Array.isArray(deck.outline) || !Array.isArray(deck.lessonIds))) throw new Error('Bản sao lưu có bản nháp PowerPoint không hợp lệ.');
  if (!payload.localDrafts || typeof payload.localDrafts !== 'object' || Array.isArray(payload.localDrafts)) throw new Error('Bản sao lưu thiếu dữ liệu cục bộ.');
  const localDrafts = payload.localDrafts;
  for (const [key, val] of Object.entries(localDrafts)) {
    if (!(LOCAL_KEYS.includes(key) || LOCAL_PREFIXES.some((prefix) => key.startsWith(prefix))) || typeof val !== 'string') throw new Error('Bản sao lưu có dữ liệu cục bộ không hợp lệ.');
  }
  return payload as FullBackup;
}

export interface BackupPreview {
  counts: Record<CollectionName, number>;
  collisions: Record<CollectionName, number>;
  localDraftCount: number;
}

export async function previewBackup(backup: FullBackup, database: LittleFaithDatabase = db): Promise<BackupPreview> {
  const counts = {} as BackupPreview['counts'];
  const collisions = {} as BackupPreview['collisions'];
  for (const name of collectionNames) {
    counts[name] = backup.collections[name].length;
    const existing = new Set((await database.table(name).toArray()).map((record: Record<string, unknown>) => keyOf(name, record)));
    collisions[name] = backup.collections[name].filter((record) => existing.has(keyOf(name, record as unknown as Record<string, unknown>))).length;
  }
  return { counts, collisions, localDraftCount: Object.keys(backup.localDrafts).length };
}

export async function importFullBackup(backup: FullBackup, mode: 'merge' | 'replace', database: LittleFaithDatabase = db): Promise<void> {
  if (mode !== 'merge' && mode !== 'replace') throw new Error('Cách nhập không hợp lệ.');
  // Parse again so callers cannot mutate a previewed object into an invalid payload.
  const valid = parseFullBackup(JSON.stringify(backup));
  const existing = {} as Record<CollectionName, Set<string>>;
  if (mode === 'merge') {
    for (const name of collectionNames) {
      existing[name] = new Set((await database.table(name).toArray()).map((record: Record<string, unknown>) => keyOf(name, record)));
    }
  }
  const importedQuizIds = new Set(valid.collections.quizzes.filter((quiz) => mode === 'replace' || !existing.quizzes.has(quiz.id)).map((quiz) => quiz.id));
  const previousLocal = collectLocalDrafts();
  try {
    if (mode === 'replace') {
      for (const key of Object.keys(previousLocal)) {
        if (!(key in valid.localDrafts)) localStorage.removeItem(key);
      }
    }
    for (const [key, value] of Object.entries(valid.localDrafts)) {
      if (mode === 'replace' || localStorage.getItem(key) === null) localStorage.setItem(key, value);
    }
    await database.transaction('rw', [database.quizzes, database.questions, database.customCategories,
      database.kvStore, database.gameSessions, database.aiDrafts, database.lessons, database.slideDecks], async () => {
      if (mode === 'replace') for (const name of collectionNames) await database.table(name).clear();
      for (const name of collectionNames) {
        const rows = valid.collections[name].filter((record) => {
          const key = keyOf(name, record as unknown as Record<string, unknown>);
          return (mode === 'replace' || !existing[name].has(key)) &&
            (name !== 'questions' || importedQuizIds.has((record as Question).quizId));
        });
        if (rows.length) await database.table(name).bulkAdd(rows);
      }
    });
  } catch (error) {
    // IndexedDB rolls back its transaction; restore browser drafts if a write fails.
    for (const key of Object.keys(collectLocalDrafts())) localStorage.removeItem(key);
    for (const [key, value] of Object.entries(previousLocal)) localStorage.setItem(key, value);
    throw error;
  }
}

export function downloadFullBackup(backup: FullBackup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url;
  link.download = `be-vui-hoc-giao-ly-backup-${backup.exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
}
