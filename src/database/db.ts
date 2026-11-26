import Dexie, { type EntityTable } from 'dexie';
import { Quiz, Question, SavedGameSession } from '@/types/quiz';
import { AiQuizDraftRecord } from '@/types/aiQuiz';
import { Lesson } from '@/types/lesson';
import { SlideDeck } from '@/types/slides';
import { SEED_QUIZZES, SEED_QUESTIONS } from './seedData';

export interface CustomCategoryRecord {
  id: string;
  name: string;
  createdAt: string;
}

export interface KeyValueRecord {
  key: string;
  value: unknown;
  updatedAt: string;
}

export interface PersistedSessionRecord extends SavedGameSession {
  id: string;
}

export class LittleFaithDatabase extends Dexie {
  quizzes!: EntityTable<Quiz, 'id'>;
  questions!: EntityTable<Question, 'id'>;
  customCategories!: EntityTable<CustomCategoryRecord, 'id'>;
  kvStore!: EntityTable<KeyValueRecord, 'key'>;
  gameSessions!: EntityTable<PersistedSessionRecord, 'id'>;
  aiDrafts!: EntityTable<AiQuizDraftRecord, 'id'>;
  lessons!: EntityTable<Lesson, 'id'>;
  slideDecks!: EntityTable<SlideDeck, 'id'>;

  constructor(dbName = 'LittleFaithQuizDB') {
    super(dbName);
    this.version(1).stores({
      quizzes: 'id, title, category, updatedAt, createdAt',
      questions: 'id, quizId, orderIndex',
      customCategories: 'id, &name',
      kvStore: 'key',
    });

    // Version 2: Backward-compatible schema upgrade adding gameSessions table
    // without modifying or deleting any existing quizzes, questions, or categories.
    this.version(2)
      .stores({
        quizzes: 'id, title, category, updatedAt, createdAt',
        questions: 'id, quizId, orderIndex',
        customCategories: 'id, &name',
        kvStore: 'key',
        gameSessions: 'id, quizId, gameMode, savedAt',
      })
      .upgrade(async (tx) => {
        await tx.table('kvStore').put({
          key: 'schema_version',
          value: 2,
          updatedAt: new Date().toISOString(),
        });
      });

    // Version 3: Backward-compatible schema upgrade adding aiDrafts table for
    // auto-saving catechism book AI wizard drafts without affecting existing data.
    this.version(3)
      .stores({
        quizzes: 'id, title, category, updatedAt, createdAt',
        questions: 'id, quizId, orderIndex',
        customCategories: 'id, &name',
        kvStore: 'key',
        gameSessions: 'id, quizId, gameMode, savedAt',
        aiDrafts: 'id, updatedAt',
      })
      .upgrade(async (tx) => {
        await tx.table('kvStore').put({
          key: 'schema_version',
          value: 3,
          updatedAt: new Date().toISOString(),
        });
      });

    // Existing records and historical game sessions remain intact.
    this.version(4).stores({
      quizzes: 'id, title, category, updatedAt, createdAt',
      questions: 'id, quizId, orderIndex',
      customCategories: 'id, &name',
      kvStore: 'key',
      gameSessions: 'id, quizId, gameMode, savedAt',
      aiDrafts: 'id, updatedAt',
      lessons: 'id, bookId, grade, number, title, status, updatedAt',
    });

    this.version(5).stores({
      quizzes: 'id, title, category, updatedAt, createdAt',
      questions: 'id, quizId, orderIndex',
      customCategories: 'id, &name',
      kvStore: 'key',
      gameSessions: 'id, quizId, gameMode, savedAt',
      aiDrafts: 'id, updatedAt',
      lessons: 'id, bookId, grade, number, title, status, updatedAt',
      slideDecks: 'id, updatedAt',
    });
  }
}

export const db = new LittleFaithDatabase();

/**
 * Ensures the 3 sample Catholic Catechism quizzes are seeded on first launch
 * without overwriting user modifications on subsequent reloads.
 */
export async function ensureDatabaseSeeded(
  database: LittleFaithDatabase = db
): Promise<void> {
  const seedFlag = await database.kvStore.get('initial_seed_v1_completed');
  const existingCount = await database.quizzes.count();

  if (!seedFlag && existingCount === 0) {
    await database.transaction(
      'rw',
      database.quizzes,
      database.questions,
      database.kvStore,
      async () => {
        await database.quizzes.bulkPut(SEED_QUIZZES);
        await database.questions.bulkPut(SEED_QUESTIONS);
        await database.kvStore.put({
          key: 'initial_seed_v1_completed',
          value: true,
          updatedAt: new Date().toISOString(),
        });
      }
    );
  }
}

/**
 * Restores the 3 built-in sample quizzes without deleting any user-created quizzes.
 */
export async function restoreSampleQuizzes(
  database: LittleFaithDatabase = db
): Promise<void> {
  await database.transaction(
    'rw',
    database.quizzes,
    database.questions,
    async () => {
      for (const sq of SEED_QUIZZES) {
        await database.questions.where('quizId').equals(sq.id).delete();
      }
      await database.quizzes.bulkPut(SEED_QUIZZES);
      await database.questions.bulkPut(SEED_QUESTIONS);
    }
  );
}
