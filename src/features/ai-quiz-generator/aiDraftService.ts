import { db, LittleFaithDatabase } from '@/database/db';
import {
  AiQuizDraftRecord,
  DEFAULT_AI_QUIZ_CONFIG,
} from '@/types/aiQuiz';

export const ACTIVE_AI_DRAFT_ID = 'active-ai-quiz-draft-v1';

export function createEmptyAiDraft(): AiQuizDraftRecord {
  return {
    id: ACTIVE_AI_DRAFT_ID,
    step: 1,
    consentAccepted: false,
    pages: [],
    extractedPages: [],
    extractCache: {},
    config: { ...DEFAULT_AI_QUIZ_CONFIG },
    questions: [],
    insufficientContentInfo: null,
    tokenUsage: {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      callsCount: 0,
    },
    updatedAt: new Date().toISOString(),
  };
}

export async function loadAiDraft(
  database: LittleFaithDatabase = db
): Promise<AiQuizDraftRecord | null> {
  try {
    const found = await database.aiDrafts.get(ACTIVE_AI_DRAFT_ID);
    return found ?? null;
  } catch {
    return null;
  }
}

export async function saveAiDraft(
  draft: AiQuizDraftRecord,
  database: LittleFaithDatabase = db
): Promise<{ saved: boolean; error?: string }> {
  try {
    await database.aiDrafts.put({
      ...draft,
      id: ACTIVE_AI_DRAFT_ID,
      updatedAt: new Date().toISOString(),
    });
    return { saved: true };
  } catch {
    // Retry saving lighter draft without heavy base64 images if IndexedDB quota is tight
    try {
      const compactPages = draft.pages.map((p) => ({
        ...p,
        imageDataUrl: '',
        thumbnailDataUrl: p.thumbnailDataUrl || '',
      }));
      await database.aiDrafts.put({
        ...draft,
        id: ACTIVE_AI_DRAFT_ID,
        pages: compactPages,
        updatedAt: new Date().toISOString(),
      });
      return { saved: true };
    } catch {
      return {
        saved: false,
        error:
          'Bộ nhớ trình duyệt gần đầy, không thể lưu tự động toàn bộ ảnh bản nháp.',
      };
    }
  }
}

export async function deleteAiDraft(
  database: LittleFaithDatabase = db
): Promise<void> {
  try {
    await database.aiDrafts.delete(ACTIVE_AI_DRAFT_ID);
  } catch {
    // Ignore storage delete errors
  }
}
