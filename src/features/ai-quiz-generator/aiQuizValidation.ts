import {
  AiGeneratedQuestionDraft,
  AiQuizConfig,
} from '@/types/aiQuiz';

const FORBIDDEN_OPTION_PATTERNS: RegExp[] = [
  /tất\s*cả\s*(các\s*)?(đáp\s*án|phương\s*án|câu|ý)\s*(trên\s*)?(đều\s*)?đúng/i,
  /^tất\s*cả\s*đều\s*đúng\.?$/i,
  /không\s*(có\s*)?(đáp\s*án|phương\s*án|câu)\s*nào\s*đúng/i,
  /^cả\s*[a-d]\s*(,|và|&)\s*[a-d]/i,
  /^(a|b|c|d)\s*(và|&)\s*(a|b|c|d)\s*(đều\s*)?đúng/i,
];

export function hasForbiddenOptionText(text: string): boolean {
  const cleaned = text.trim().toLowerCase();
  if (!cleaned) return false;
  return FORBIDDEN_OPTION_PATTERNS.some((rx) => rx.test(cleaned));
}

export function normalizeCompareText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function validateDifficultyDistribution(
  total: number,
  easyCount: number,
  mediumCount: number,
  hardCount: number
): { valid: boolean; error?: string } {
  const nums = [total, easyCount, mediumCount, hardCount];
  if (nums.some((n) => !Number.isInteger(n) || n < 0)) {
    return {
      valid: false,
      error: 'Số câu hỏi phải là số nguyên không âm.',
    };
  }
  if (total < 1 || total > 30) {
    return {
      valid: false,
      error: 'Tổng số câu hỏi mỗi bộ phải từ 1 đến 30 câu.',
    };
  }
  const sum = easyCount + mediumCount + hardCount;
  if (sum !== total) {
    return {
      valid: false,
      error: `Tổng phân bổ (${easyCount} + ${mediumCount} + ${hardCount} = ${sum}) phải đúng bằng ${total} câu.`,
    };
  }
  return { valid: true };
}

export function computeDefaultDistribution(total: number): {
  easyCount: number;
  mediumCount: number;
  hardCount: number;
} {
  const safeTotal = Math.max(1, Math.min(30, Math.round(total)));
  if (safeTotal === 10) {
    return { easyCount: 5, mediumCount: 3, hardCount: 2 };
  }
  const easyCount = Math.max(1, Math.round(safeTotal * 0.5));
  const remainingAfterEasy = Math.max(0, safeTotal - easyCount);
  const mediumCount = Math.min(
    remainingAfterEasy,
    Math.round(safeTotal * 0.3)
  );
  const hardCount = Math.max(0, safeTotal - easyCount - mediumCount);
  return { easyCount, mediumCount, hardCount };
}

export function validateAiQuizConfig(config: AiQuizConfig): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (config.quizTitle.trim().length < 3) {
    errors.push('Tên bộ câu hỏi phải có ít nhất 3 ký tự.');
  }
  const dist = validateDifficultyDistribution(
    config.totalQuestions,
    config.easyCount,
    config.mediumCount,
    config.hardCount
  );
  if (!dist.valid && dist.error) {
    errors.push(dist.error);
  }
  if (
    config.pageSelectionMode === 'range' &&
    config.selectedPages.length === 0
  ) {
    errors.push('Vui lòng chọn ít nhất 1 trang trong phạm vi trang sách.');
  }
  return { valid: errors.length === 0, errors };
}

export function areFourOptionsDistinct(
  optionA: string,
  optionB: string,
  optionC: string,
  optionD: string
): boolean {
  const list = [optionA, optionB, optionC, optionD].map(normalizeCompareText);
  if (list.some((item) => !item)) return false;
  return new Set(list).size === 4;
}

export function validateAiDraftQuestion(q: AiGeneratedQuestionDraft): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [...q.qualityWarnings];

  if (q.content.trim().length < 5) {
    errors.push('Nội dung câu hỏi cần ít nhất 5 ký tự.');
  }
  if (
    !q.optionA.trim() ||
    !q.optionB.trim() ||
    !q.optionC.trim() ||
    !q.optionD.trim()
  ) {
    errors.push('Cần điền đủ cả 4 đáp án A, B, C, D.');
  } else if (!areFourOptionsDistinct(q.optionA, q.optionB, q.optionC, q.optionD)) {
    errors.push('Bốn đáp án A, B, C, D không được trùng lặp nội dung.');
  }

  if (!['A', 'B', 'C', 'D'].includes(q.correctAnswer)) {
    errors.push('Đáp án đúng phải là A, B, C hoặc D.');
  }

  if (
    [q.optionA, q.optionB, q.optionC, q.optionD].some(hasForbiddenOptionText)
  ) {
    warnings.push(
      'Nên thay thế đáp án kiểu "Tất cả đều đúng" hoặc "Cả A và B" bằng phương án cụ thể.'
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings: Array.from(new Set(warnings)),
  };
}

export function findDuplicateQuestionIndices(
  questions: Pick<AiGeneratedQuestionDraft, 'content'>[]
): number[] {
  const seenTokens: Array<Set<string>> = [];
  const duplicates: number[] = [];

  for (let i = 0; i < questions.length; i++) {
    const tokens = new Set(
      normalizeCompareText(questions[i].content)
        .split(' ')
        .filter((t) => t.length > 1)
    );

    let isDup = false;
    for (const prev of seenTokens) {
      if (prev.size === 0 || tokens.size === 0) continue;
      let hit = 0;
      for (const t of tokens) {
        if (prev.has(t)) hit++;
      }
      const union = prev.size + tokens.size - hit;
      if (union > 0 && hit / union >= 0.72) {
        isDup = true;
        break;
      }
    }

    if (isDup) {
      duplicates.push(i);
    } else {
      seenTokens.push(tokens);
    }
  }

  return duplicates;
}
