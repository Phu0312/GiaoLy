import { OptionKey, PlayableQuestion, Question } from '@/types/quiz';

/**
 * Pure Fisher-Yates shuffle that does not mutate the input array.
 */
export function fisherYatesShuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

/**
 * Converts a Question into a PlayableQuestion, optionally shuffling the 4 answers
 * while strictly preserving the exact mapping to the correct answer.
 */
export function createPlayableQuestion(
  question: Question,
  shuffleAnswers: boolean,
  rng: () => number = Math.random
): PlayableQuestion {
  const originalEntries: { originalKey: OptionKey; text: string }[] = [
    { originalKey: 'A', text: question.optionA },
    { originalKey: 'B', text: question.optionB },
    { originalKey: 'C', text: question.optionC },
    { originalKey: 'D', text: question.optionD },
  ];

  const orderedEntries = shuffleAnswers
    ? fisherYatesShuffle(originalEntries, rng)
    : originalEntries;

  const options: Record<OptionKey, string> = {
    A: orderedEntries[0].text,
    B: orderedEntries[1].text,
    C: orderedEntries[2].text,
    D: orderedEntries[3].text,
  };

  const keyMapping: Record<OptionKey, OptionKey> = {
    A: orderedEntries[0].originalKey,
    B: orderedEntries[1].originalKey,
    C: orderedEntries[2].originalKey,
    D: orderedEntries[3].originalKey,
  };

  const correctIndex = orderedEntries.findIndex(
    (entry) => entry.originalKey === question.correctAnswer
  );
  const correctDisplayKey: OptionKey = OPTION_KEYS[correctIndex >= 0 ? correctIndex : 0];

  return {
    id: `${question.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    originalQuestionId: question.id,
    content: question.content,
    imageUrl: question.imageUrl,
    options,
    keyMapping,
    correctDisplayKey,
    explanation: question.explanation,
    bibleVerse: question.bibleVerse,
    difficulty: question.difficulty,
    points: question.points ?? 10,
    category: question.category,
  };
}

/**
 * Builds the full list of PlayableQuestions for a game session,
 * applying question order shuffling and/or answer option shuffling.
 */
export function buildPlayableQuestions(
  questions: readonly Question[],
  options: { shuffleQuestions: boolean; shuffleAnswers: boolean },
  rng: () => number = Math.random
): PlayableQuestion[] {
  const sortedByOrder = [...questions].sort((a, b) => a.orderIndex - b.orderIndex);
  const orderedQuestions = options.shuffleQuestions
    ? fisherYatesShuffle(sortedByOrder, rng)
    : sortedByOrder;

  return orderedQuestions.map((q) => createPlayableQuestion(q, options.shuffleAnswers, rng));
}
