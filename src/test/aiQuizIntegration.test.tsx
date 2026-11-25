import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '@/app/App';
import { db } from '@/database/db';
import { useGameStore, DEFAULT_GAME_SETTINGS } from '@/stores/gameStore';
import { useQuizStore } from '@/stores/quizStore';

const EXTRACTED_BLOCK_TEXT =
  'Trong ngày thứ nhất, Thiên Chúa dựng nên ánh sáng. Thiên Chúa yêu thương và ban sự sống cho muôn loài.';

function buildTenMockQuestions() {
  const levels: Array<'Dễ' | 'Trung bình' | 'Khó'> = [
    'Dễ',
    'Dễ',
    'Dễ',
    'Dễ',
    'Dễ',
    'Trung bình',
    'Trung bình',
    'Trung bình',
    'Khó',
    'Khó',
  ];

  return levels.map((difficulty, idx) => ({
    content: `Câu hỏi giáo lý số ${idx + 1}: Thiên Chúa đã ban điều gì cho con người (${difficulty})?`,
    optionA: `Ánh sáng và sự sống câu ${idx + 1}`,
    optionB: `Ngôi nhà bằng gỗ câu ${idx + 1}`,
    optionC: `Chiếc thuyền buồm câu ${idx + 1}`,
    optionD: `Vườn hoa hồng câu ${idx + 1}`,
    correctAnswer: 'A' as const,
    explanation: `Theo bài học trang 1: ${EXTRACTED_BLOCK_TEXT}`,
    difficulty,
    suggestedCategory: 'Thiên Chúa tạo dựng',
    bibleVerse: '',
    sourcePage: 1,
    sourceBlockId: 'p1-b1',
    sourceExcerpt: EXTRACTED_BLOCK_TEXT,
    reviewStatus: 'verified' as const,
    evidenceVerified: true,
    qualityWarnings: [],
  }));
}

describe('Integration Test – Tạo bộ câu hỏi từ sách giáo lý bằng Groq AI & chơi trong các trò chơi', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await db.quizzes.clear();
    await db.questions.clear();
    await db.customCategories.clear();
    await db.kvStore.clear();
    await db.aiDrafts.clear();
    useGameStore.getState().exitGame();
    useGameStore.getState().updateSettings(DEFAULT_GAME_SETTINGS);
    useQuizStore.getState().setSearchQuery('');
    useQuizStore.getState().setSelectedCategory('Tất cả');
    await useQuizStore.getState().initialize();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('Upload ảnh → Trích xuất → Sửa văn bản (0 gọi API thêm) → Tạo 10 câu (5-3-2) → Sửa & Xem nguồn → Tạo lại có xác nhận → Lưu → Chơi ABCD & Lật ô bí mật', async () => {
    const user = userEvent.setup({ delay: null });

    let extractCalls = 0;
    let generateCalls = 0;
    let regenerateCalls = 0;

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/ai/extract')) {
        extractCalls++;
        return new Response(
          JSON.stringify({
            pages: [
              {
                pageNumber: 1,
                lessonTitle: 'Bài 1 – Thiên Chúa Tạo Dựng',
                mainSummary: 'Thiên Chúa tạo dựng ánh sáng và muôn loài.',
                blocks: [
                  {
                    id: 'p1-b1',
                    pageNumber: 1,
                    kind: 'paragraph',
                    text: EXTRACTED_BLOCK_TEXT,
                    needsReview: false,
                  },
                ],
                keyPoints: ['Thiên Chúa tạo dựng ánh sáng'],
                catechismTerms: ['Đấng Tạo Hóa'],
                quotes: [],
                uncertainSegments: [],
                hasUnreadableParts: false,
              },
            ],
            tokenUsage: {
              promptTokens: 300,
              completionTokens: 120,
              totalTokens: 420,
              model: 'qwen/qwen3.8-27b',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/api/ai/generate')) {
        generateCalls++;
        return new Response(
          JSON.stringify({
            sufficientContent: true,
            insufficientReason: '',
            suggestedMaxQuestions: 10,
            questions: buildTenMockQuestions(),
            tokenUsage: {
              promptTokens: 500,
              completionTokens: 600,
              totalTokens: 1100,
              model: 'openai/gpt-oss-120b',
            },
            model: 'openai/gpt-oss-120b',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/api/ai/regenerate')) {
        regenerateCalls++;
        return new Response(
          JSON.stringify({
            question: {
              content:
                'Câu hỏi số 1 (Mới tạo lại): Ngày thứ nhất Thiên Chúa dựng nên điều gì?',
              optionA: 'Ánh sáng rực rỡ',
              optionB: 'Mặt trăng tròn',
              optionC: 'Các vì sao đêm',
              optionD: 'Biển cả mênh mông',
              correctAnswer: 'A',
              explanation: 'Thiên Chúa dựng nên ánh sáng ngay ngày thứ nhất.',
              difficulty: 'Dễ',
              suggestedCategory: 'Thiên Chúa tạo dựng',
              bibleVerse: '',
              sourcePage: 1,
              sourceBlockId: 'p1-b1',
              sourceExcerpt: EXTRACTED_BLOCK_TEXT,
              reviewStatus: 'verified',
              evidenceVerified: true,
              qualityWarnings: [],
            },
            tokenUsage: {
              promptTokens: 200,
              completionTokens: 120,
              totalTokens: 320,
              model: 'openai/gpt-oss-120b',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response('{}', { status: 404 });
    }) as typeof fetch;

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getAllByText('Bé tìm hiểu về Chúa Giêsu').length
      ).toBeGreaterThan(0);
    });

    // 1. Mở tính năng "Tạo bằng AI"
    await user.click(screen.getByTestId('open-ai-wizard-btn'));
    expect(
      screen.getByText(/Tạo bộ câu hỏi bằng AI từ sách giáo lý/i)
    ).toBeInTheDocument();

    // 2. Upload ảnh trang sách + đồng ý gửi Groq AI
    const fileInput = screen.getByTestId('ai-file-input');
    const mockBookImage = new File(['fake-jpeg-bytes'], 'sach-giao-ly-p1.jpg', {
      type: 'image/jpeg',
    });
    await user.upload(fileInput, mockBookImage);

    await waitFor(() => {
      expect(screen.getByTestId('uploaded-page-card-1')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('ai-consent-checkbox'));
    await user.click(screen.getByTestId('ai-extract-btn'));

    // 3. Kiểm tra và sửa văn bản AI đọc (KHÔNG làm phát sinh thêm fetch call)
    await waitFor(() => {
      expect(screen.getByTestId('extracted-content-review')).toBeInTheDocument();
    });
    expect(extractCalls).toBe(1);

    const blockInput = screen.getByTestId('extracted-block-input-1-0');
    await user.type(blockInput, ' Đã rà soát.');
    expect(extractCalls).toBe(1);
    expect(generateCalls).toBe(0);

    // 4. Sang Bước 2: kiểm tra mặc định 10 câu (5 Dễ, 3 Trung bình, 2 Khó) & tạo đề
    await user.click(screen.getByTestId('ai-step1-next-btn'));

    const titleInput = screen.getByTestId('ai-config-title') as HTMLInputElement;
    expect(titleInput.value).toContain('Bài 1');
    expect((screen.getByTestId('ai-config-total') as HTMLInputElement).value).toBe('10');
    expect((screen.getByTestId('ai-config-easy') as HTMLInputElement).value).toBe('5');
    expect((screen.getByTestId('ai-config-medium') as HTMLInputElement).value).toBe('3');
    expect((screen.getByTestId('ai-config-hard') as HTMLInputElement).value).toBe('2');

    await user.click(screen.getByTestId('ai-generate-btn'));

    // 5. Bước 3: hiển thị đủ 10 câu (5 Dễ, 3 Trung bình, 2 Khó)
    await waitFor(() => {
      expect(screen.getByTestId('ai-question-card-0')).toBeInTheDocument();
      expect(screen.getByTestId('ai-question-card-9')).toBeInTheDocument();
    });
    expect(generateCalls).toBe(1);

    // Sửa đáp án câu 1 và thêm hình minh họa cho câu 1
    await user.click(screen.getByTestId('ai-q-correct-0-B'));
    await user.click(
      screen.getAllByRole('button', { name: /Thêm hình minh họa/i })[0]
    );
    await user.click(screen.getByRole('button', { name: /Chúa Giêsu Mục Tử/i }));
    expect(screen.getByTestId('ai-q-image-preview-0')).toBeInTheDocument();

    // Xem nguồn trích dẫn câu 1
    await user.click(screen.getByTestId('view-source-btn-0'));
    expect(screen.getByTestId('source-evidence-modal')).toBeInTheDocument();
    expect(
      screen.getByText(/Đối chiếu nguồn sách giáo lý/i)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Đóng' }));

    // Tạo lại câu 1 (vì đã sửa tay nên phải hiện hộp thoại xác nhận)
    await user.click(screen.getByTestId('regen-full-btn-0'));
    expect(screen.getByTestId('confirm-overwrite-modal')).toBeInTheDocument();
    expect(regenerateCalls).toBe(0);

    await user.click(screen.getByTestId('confirm-overwrite-manual-btn'));
    await waitFor(() => {
      expect(regenerateCalls).toBe(1);
    });
    await waitFor(() => {
      expect(
        (screen.getByTestId('ai-q-content-0') as HTMLTextAreaElement).value
      ).toContain('Mới tạo lại');
    });

    // Câu 2 không bị ghi đè
    expect(
      (screen.getByTestId('ai-q-content-1') as HTMLTextAreaElement).value
    ).toContain('Câu hỏi giáo lý số 2');

    // 6. Lưu bộ câu hỏi vào ngân hàng câu hỏi chính
    await user.click(screen.getByTestId('ai-save-quiz-btn'));

    // Chờ wizard lưu xong vào IndexedDB và chuyển về thư viện Bộ câu hỏi
    await waitFor(() => {
      expect(screen.getByTestId('nav-quizzes')).toBeInTheDocument();
      expect(
        screen.getAllByText('Bài 1 – Thiên Chúa Tạo Dựng').length
      ).toBeGreaterThan(0);
    });

    // 7. Mở bộ câu hỏi vừa lưu trong chế độ ABCD truyền thống
    const playButtons = screen.getAllByRole('button', { name: /^Chơi ngay$/i });
    await user.click(playButtons[0]);

    await waitFor(() => {
      expect(
        screen.getByText(/Cài đặt trước khi trình chiếu/i)
      ).toBeInTheDocument();
    });
    await user.click(
      screen.getByRole('button', { name: /Bắt đầu trình chiếu/i })
    );

    await waitFor(() => {
      expect(screen.getByTestId('presentation-question-content')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('correct-indicator-A')).not.toBeInTheDocument();

    // Thoát chế độ ABCD qua menu Công cụ → Thoát trò chơi rồi mở cùng bộ câu hỏi AI trong Lật ô bí mật
    await user.click(screen.getByRole('button', { name: /Công cụ/i }));
    await user.click(screen.getByRole('button', { name: /Thoát trò chơi/i }));
    await user.click(screen.getByTestId('nav-games'));

    await waitFor(() => {
      expect(
        screen.getByTestId('game-mode-card-mystery-tiles')
      ).toBeInTheDocument();
    });
    await user.click(screen.getByTestId('game-mode-card-mystery-tiles'));
    await user.click(screen.getByTestId('games-hub-start-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('mystery-tile-1')).toBeInTheDocument();
    });
  });
});
