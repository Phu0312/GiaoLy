import { describe, it, expect, beforeEach } from 'vitest';
import { LittleFaithDatabase } from '@/database/db';
import { QuizService } from '@/services/quizService';
import { validateQuestionInput } from '@/utils/validation';
import {
  buildPlayableQuestions,
  createPlayableQuestion,
} from '@/utils/shuffle';
import {
  useGameStore,
  loadSavedSessionFromStorage,
  DEFAULT_GAME_SETTINGS,
} from '@/stores/gameStore';
import { parseQuestionRows } from '@/services/importExportService';
import { Question } from '@/types/quiz';

describe('Unit Tests – Bé Vui Học Giáo Lý (Little Faith Quiz)', () => {
  let testDb: LittleFaithDatabase;
  let service: QuizService;

  beforeEach(async () => {
    localStorage.clear();
    testDb = new LittleFaithDatabase(`TestDB_${Date.now()}_${Math.random()}`);
    service = new QuizService(testDb);
    useGameStore.getState().exitGame();
    useGameStore.getState().updateSettings(DEFAULT_GAME_SETTINGS);
  });

  // 1. Tạo bộ câu hỏi
  it('1. Tạo bộ câu hỏi mới thành công và lưu trữ trong IndexedDB', async () => {
    const created = await service.createQuiz(
      {
        title: 'Đố vui Chúa Giêsu',
        description: 'Bộ câu hỏi thiếu nhi',
        category: 'Chúa Giêsu',
        coverImage: '',
        recommendedAge: '7–10 tuổi (Chung)',
        difficulty: 'Dễ',
      },
      [
        {
          content: 'Chúa Giêsu sinh ra ở đâu?',
          imageUrl: '',
          optionA: 'Bêlem',
          optionB: 'Nadarét',
          optionC: 'Giêrusalem',
          optionD: 'Cana',
          correctAnswer: 'A',
          explanation: 'Chúa sinh ra tại Bêlem.',
          bibleVerse: 'Lc 2, 4-7',
          difficulty: 'Dễ',
          points: 10,
        },
      ]
    );

    expect(created.id).toBeDefined();
    expect(created.title).toBe('Đố vui Chúa Giêsu');
    expect(created.questionCount).toBe(1);
    expect(created.questions[0].optionA).toBe('Bêlem');

    const fetched = await service.getQuizById(created.id);
    expect(fetched).not.toBeNull();
    expect(fetched?.questions).toHaveLength(1);
  });

  // 2. Sửa câu hỏi
  it('2. Sửa câu hỏi cập nhật đúng nội dung và đáp án đúng', async () => {
    const created = await service.createQuiz(
      {
        title: 'Bộ câu hỏi thử nghiệm',
        description: '',
        category: 'Kinh Thánh',
        coverImage: '',
        recommendedAge: '7–10 tuổi (Chung)',
        difficulty: 'Dễ',
      },
      [
        {
          content: 'Câu hỏi ban đầu là gì?',
          imageUrl: '',
          optionA: 'Đáp án 1',
          optionB: 'Đáp án 2',
          optionC: 'Đáp án 3',
          optionD: 'Đáp án 4',
          correctAnswer: 'A',
          explanation: '',
          bibleVerse: '',
          difficulty: 'Dễ',
          points: 10,
        },
      ]
    );

    const qId = created.questions[0].id;
    const updatedQ = await service.updateQuestion(qId, {
      content: 'Câu hỏi đã được chỉnh sửa?',
      imageUrl: '',
      optionA: 'Phương án A mới',
      optionB: 'Phương án B mới',
      optionC: 'Phương án C mới',
      optionD: 'Phương án D mới',
      correctAnswer: 'C',
      explanation: 'Giải thích mới',
      bibleVerse: 'Mt 5, 1',
      difficulty: 'Trung bình',
      points: 20,
    });

    expect(updatedQ.content).toBe('Câu hỏi đã được chỉnh sửa?');
    expect(updatedQ.correctAnswer).toBe('C');
    expect(updatedQ.points).toBe(20);
  });

  // 3. Xóa câu hỏi
  it('3. Xóa câu hỏi cập nhật lại số lượng câu và thứ tự orderIndex', async () => {
    const created = await service.createQuiz(
      {
        title: 'Bộ câu hỏi xóa',
        description: '',
        category: 'Thánh lễ',
        coverImage: '',
        recommendedAge: '7–10 tuổi (Chung)',
        difficulty: 'Dễ',
      },
      [
        {
          content: 'Câu hỏi số 1 của bộ?',
          imageUrl: '',
          optionA: 'A1',
          optionB: 'B1',
          optionC: 'C1',
          optionD: 'D1',
          correctAnswer: 'A',
          explanation: '',
          bibleVerse: '',
          difficulty: 'Dễ',
          points: 10,
        },
        {
          content: 'Câu hỏi số 2 của bộ?',
          imageUrl: '',
          optionA: 'A2',
          optionB: 'B2',
          optionC: 'C2',
          optionD: 'D2',
          correctAnswer: 'B',
          explanation: '',
          bibleVerse: '',
          difficulty: 'Dễ',
          points: 10,
        },
      ]
    );

    await service.deleteQuestion(created.questions[0].id);
    const afterDelete = await service.getQuizById(created.id);
    expect(afterDelete?.questionCount).toBe(1);
    expect(afterDelete?.questions).toHaveLength(1);
    expect(afterDelete?.questions[0].content).toBe('Câu hỏi số 2 của bộ?');
    expect(afterDelete?.questions[0].orderIndex).toBe(0);
  });

  // 4. Kiểm tra đáp án hợp lệ
  it('4. Kiểm tra tính hợp lệ của câu hỏi và đáp án (không cho lưu câu hỏi thiếu nội dung/đáp án)', () => {
    const invalidMissingOption = validateQuestionInput({
      content: 'Chúa Giêsu có bao nhiêu Tông Đồ?',
      optionA: '12',
      optionB: '', // trống
      optionC: '10',
      optionD: '7',
      correctAnswer: 'A',
    });
    expect(invalidMissingOption.valid).toBe(false);
    expect(invalidMissingOption.errors.optionB).toBeDefined();

    const invalidShortQuestion = validateQuestionInput({
      content: 'Ai?',
      optionA: 'A',
      optionB: 'B',
      optionC: 'C',
      optionD: 'D',
      correctAnswer: 'B',
    });
    expect(invalidShortQuestion.valid).toBe(false);

    const validResult = validateQuestionInput({
      content: 'Chúa Giêsu có bao nhiêu Tông Đồ?',
      optionA: '12 Tông Đồ',
      optionB: '10 Tông Đồ',
      optionC: '7 Tông Đồ',
      optionD: '15 Tông Đồ',
      correctAnswer: 'A',
      difficulty: 'Dễ',
      points: 10,
    });
    expect(validResult.valid).toBe(true);
  });

  // 5. Trộn câu hỏi & 6. Trộn đáp án
  it('5 & 6. Trộn câu hỏi và trộn vị trí đáp án nhưng luôn giữ chính xác ánh xạ đáp án đúng', () => {
    const sampleQuestions: Question[] = [
      {
        id: 'q1',
        quizId: 'quiz1',
        orderIndex: 0,
        content: 'Câu hỏi thứ nhất?',
        optionA: 'Đúng Q1 (Gốc A)',
        optionB: 'Sai B',
        optionC: 'Sai C',
        optionD: 'Sai D',
        correctAnswer: 'A',
        difficulty: 'Dễ',
        points: 10,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'q2',
        quizId: 'quiz1',
        orderIndex: 1,
        content: 'Câu hỏi thứ hai?',
        optionA: 'Sai A',
        optionB: 'Sai B',
        optionC: 'Sai C',
        optionD: 'Đúng Q2 (Gốc D)',
        correctAnswer: 'D',
        difficulty: 'Dễ',
        points: 10,
        createdAt: '',
        updatedAt: '',
      },
    ];

    // Deterministic RNG that reverses order
    const reverseRng = () => 0.0;
    const playable = createPlayableQuestion(sampleQuestions[0], true, reverseRng);

    // Verify the text at correctDisplayKey is still the exact text of the original correct answer!
    expect(playable.options[playable.correctDisplayKey]).toBe('Đúng Q1 (Gốc A)');
    expect(playable.keyMapping[playable.correctDisplayKey]).toBe('A');

    const shuffledList = buildPlayableQuestions(
      sampleQuestions,
      { shuffleQuestions: true, shuffleAnswers: true },
      reverseRng
    );
    expect(shuffledList).toHaveLength(2);
    expect(shuffledList[0].originalQuestionId).toBe('q2');
    expect(shuffledList[0].options[shuffledList[0].correctDisplayKey]).toBe(
      'Đúng Q2 (Gốc D)'
    );
  });

  // 7. Đồng hồ đếm ngược & 8. Tạm dừng và tiếp tục
  it('7 & 8. Đồng hồ đếm ngược, tạm dừng, tiếp tục và khi hết giờ KHÔNG tự động công bố đáp án', async () => {
    const quiz = await service.createQuiz(
      {
        title: 'Quiz Timer',
        description: '',
        category: 'Chúa Giêsu',
        coverImage: '',
        recommendedAge: '7–10 tuổi (Chung)',
        difficulty: 'Dễ',
      },
      [
        {
          content: 'Câu hỏi kiểm tra đồng hồ?',
          imageUrl: '',
          optionA: 'A',
          optionB: 'B',
          optionC: 'C',
          optionD: 'D',
          correctAnswer: 'B',
          explanation: '',
          bibleVerse: '',
          difficulty: 'Dễ',
          points: 10,
        },
      ]
    );

    const store = useGameStore.getState();
    store.startGame(quiz, { timePerQuestion: 2, autoStartTimer: true });

    expect(useGameStore.getState().remainingTime).toBe(2);
    expect(useGameStore.getState().isTimerRunning).toBe(true);
    expect(useGameStore.getState().phase).toBe('displaying_question');

    // Pause timer
    useGameStore.getState().pauseTimer();
    expect(useGameStore.getState().isTimerRunning).toBe(false);
    // Tick while paused should not decrement
    useGameStore.getState().tickTimer();
    expect(useGameStore.getState().remainingTime).toBe(2);

    // Resume timer
    useGameStore.getState().startTimer();
    expect(useGameStore.getState().isTimerRunning).toBe(true);

    // Tick 1 second -> 1s left
    const tick1 = useGameStore.getState().tickTimer();
    expect(tick1.justTimedOut).toBe(false);
    expect(useGameStore.getState().remainingTime).toBe(1);

    // Tick 2nd second -> 0s left, timeout!
    const tick2 = useGameStore.getState().tickTimer();
    expect(tick2.justTimedOut).toBe(true);
    expect(useGameStore.getState().remainingTime).toBe(0);
    expect(useGameStore.getState().isTimeout).toBe(true);
    expect(useGameStore.getState().isTimerRunning).toBe(false);

    // CRITICAL REQUIREMENT: Timeout MUST NOT reveal the answer automatically!
    expect(useGameStore.getState().phase).toBe('displaying_question');
  });

  // 9. Công bố đáp án & 10. Chuyển câu
  it('9 & 10. Chọn đáp án tạm thời không làm lộ đáp án; chỉ khi công bố mới hiện và khi chuyển câu sẽ reset sạch sẽ', async () => {
    const quiz = await service.createQuiz(
      {
        title: 'Quiz State Machine',
        description: '',
        category: 'Thánh lễ',
        coverImage: '',
        recommendedAge: '7–10 tuổi (Chung)',
        difficulty: 'Dễ',
      },
      [
        {
          content: 'Câu hỏi số 1?',
          imageUrl: '',
          optionA: 'A1',
          optionB: 'B1',
          optionC: 'C1',
          optionD: 'D1',
          correctAnswer: 'A',
          explanation: 'Giải thích câu 1',
          bibleVerse: '',
          difficulty: 'Dễ',
          points: 10,
        },
        {
          content: 'Câu hỏi số 2?',
          imageUrl: '',
          optionA: 'A2',
          optionB: 'B2',
          optionC: 'C2',
          optionD: 'D2',
          correctAnswer: 'C',
          explanation: 'Giải thích câu 2',
          bibleVerse: '',
          difficulty: 'Dễ',
          points: 10,
        },
      ]
    );

    useGameStore.getState().startGame(quiz, {
      timePerQuestion: 15,
      shuffleQuestions: false,
      shuffleAnswers: false,
    });

    // State 2: Child picks option B (wrong), catechist marks it
    useGameStore.getState().selectOption('B');
    expect(useGameStore.getState().selectedOption).toBe('B');
    expect(useGameStore.getState().phase).toBe('waiting_for_answer');

    // State 3: Catechist reveals correct answer
    useGameStore.getState().revealAnswer();
    expect(useGameStore.getState().phase).toBe('answer_revealed');
    expect(useGameStore.getState().isTimerRunning).toBe(false);

    // State 4: Next question resets state completely so Q2 answer is never leaked
    useGameStore.getState().nextQuestion();
    expect(useGameStore.getState().currentIndex).toBe(1);
    expect(useGameStore.getState().phase).toBe('displaying_question');
    expect(useGameStore.getState().selectedOption).toBeNull();
    expect(useGameStore.getState().isTimeout).toBe(false);
    expect(useGameStore.getState().remainingTime).toBe(15);

    // Reveal Q2 and advance to State 5: Completed
    useGameStore.getState().revealAnswer();
    useGameStore.getState().nextQuestion();
    expect(useGameStore.getState().phase).toBe('completed');
  });

  // 11. Khôi phục phiên chơi
  it('11. Lưu và khôi phục phiên chơi chính xác khi tải lại trang', async () => {
    const quiz = await service.createQuiz(
      {
        title: 'Quiz Khôi Phục',
        description: '',
        category: 'Kinh Thánh',
        coverImage: '',
        recommendedAge: '7–10 tuổi (Chung)',
        difficulty: 'Dễ',
      },
      [
        {
          content: 'Câu 1 khôi phục?',
          imageUrl: '',
          optionA: 'A',
          optionB: 'B',
          optionC: 'C',
          optionD: 'D',
          correctAnswer: 'A',
          explanation: '',
          bibleVerse: '',
          difficulty: 'Dễ',
          points: 10,
        },
        {
          content: 'Câu 2 khôi phục?',
          imageUrl: '',
          optionA: 'A2',
          optionB: 'B2',
          optionC: 'C2',
          optionD: 'D2',
          correctAnswer: 'D',
          explanation: '',
          bibleVerse: '',
          difficulty: 'Dễ',
          points: 10,
        },
      ]
    );

    useGameStore.getState().startGame(quiz, { timePerQuestion: 30 });
    useGameStore.getState().nextQuestion(); // Move to index 1
    useGameStore.getState().selectOption('D');
    useGameStore.getState().revealAnswer();

    const saved = loadSavedSessionFromStorage();
    expect(saved).not.toBeNull();
    expect(saved?.quizTitle).toBe('Quiz Khôi Phục');
    expect(saved?.currentIndex).toBe(1);
    expect(saved?.phase).toBe('answer_revealed');

    // Simulate fresh store reload and restoreSession
    useGameStore.getState().exitGame();
    expect(useGameStore.getState().phase).toBe('idle');

    useGameStore.getState().restoreSession(saved!, quiz.questions);
    expect(useGameStore.getState().quizTitle).toBe('Quiz Khôi Phục');
    expect(useGameStore.getState().currentIndex).toBe(1);
    expect(useGameStore.getState().phase).toBe('answer_revealed');
    expect(useGameStore.getState().selectedOption).toBe('D');
  });

  // 12. Kiểm tra báo lỗi theo dòng khi nhập dữ liệu Excel/JSON
  it('12. Kiểm tra nhập dữ liệu Excel/JSON báo lỗi chi tiết theo từng dòng', () => {
    const result = parseQuestionRows([
      {
        Question: 'Chúa Giêsu sinh ra ở đâu?',
        OptionA: 'Bêlem',
        OptionB: 'Nadarét',
        OptionC: 'Giêrusalem',
        OptionD: 'Cana',
        CorrectAnswer: 'A',
        Explanation: 'Tại Bêlem',
        Difficulty: 'Dễ',
      },
      {
        Question: 'Câu hỏi bị sai ký tự đáp án đúng?',
        OptionA: 'A',
        OptionB: 'B',
        OptionC: 'C',
        OptionD: 'D',
        CorrectAnswer: 'Z', // Không hợp lệ
      },
    ]);

    expect(result.validQuestions).toHaveLength(1);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].row).toBe(3); // Row 3 in Excel (header is row 1)
    expect(result.errors[0].field).toBe('CorrectAnswer');
  });
});
