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
import {
  buildMysteryTiles,
  completeMysteryTile,
  getOptimalTileGrid,
  openMysteryTile,
} from '@/features/mystery-tiles/mysteryTilesEngine';
import {
  buildWheelSegments,
  computeExtraSpinsForDuration,
  computeTargetRotationForSegment,
  computeWheelAngleAtElapsed,
  cssDegToThreeZRad,
  getSegmentIndexAtRotation,
  selectWheelSegment,
} from '@/features/lucky-wheel/luckyWheelEngine';
import {
  advanceSinaiStation,
  buildSinaiStations,
  mapSinaiStationTo3D,
} from '@/features/mount-sinai/mountSinaiEngine';
import { getAngelDialogue } from '@/features/angel-mascot/angelDialogueEngine';
import {
  LITURGICAL_SEASONS,
  suggestLiturgicalSeasonForDate,
} from '@/utils/themes';
import {
  isWebGLAvailable,
  resetWebGLAvailabilityCache,
} from '@/features/three-scene/webglUtils';
import { LITURGICAL_3D_THEMES } from '@/features/three-scene/liturgical3DThemes';
import { mergeWithDefaultSettings } from '@/stores/gameStore';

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

  // 13. Lật ô bí mật: mở ô đúng câu hỏi & không mở lại ô đã hoàn thành
  it('13 & 14. Lật ô bí mật: mở ô đúng câu hỏi và khóa không mở lại ô đã hoàn thành', async () => {
    expect(getOptimalTileGrid(6)).toEqual({ cols: 3, rows: 2 });
    expect(getOptimalTileGrid(9)).toEqual({ cols: 3, rows: 3 });
    expect(getOptimalTileGrid(12)).toEqual({ cols: 4, rows: 3 });
    expect(getOptimalTileGrid(16)).toEqual({ cols: 4, rows: 4 });

    const tiles = buildMysteryTiles(4, {
      tileCount: 6,
      allowRepeatQuestions: false,
      secretPictureEnabled: true,
      secretPictureUrl: '',
      secretPictureTitle: '',
      secretPictureDescription: '',
    });
    expect(tiles).toHaveLength(6);
    // Only 4 questions without repeat -> first 4 tiles have questions, last 2 are null
    expect(tiles.filter((t) => t.questionIndex !== null)).toHaveLength(4);

    // Open tile 1
    const { updatedTiles, openedTile } = openMysteryTile(tiles, 'tile-1');
    expect(openedTile?.status).toBe('open');
    expect(openedTile?.questionIndex).not.toBeNull();

    // Complete tile 1
    const afterComplete = completeMysteryTile(updatedTiles, 'tile-1');
    expect(afterComplete.find((t) => t.id === 'tile-1')?.status).toBe(
      'completed'
    );

    // Attempting to re-open completed tile-1 must be rejected
    const reopenAttempt = openMysteryTile(afterComplete, 'tile-1');
    expect(reopenAttempt.openedTile).toBeNull();
  });

  // 15. Khám phá bức tranh: mở từng phần bức tranh và hoàn tất khi mở hết ô
  it('15. Khám phá bức tranh: mở từng phần bức tranh khi hoàn thành từng ô cửa', async () => {
    const quiz = await service.createQuiz(
      {
        title: 'Quiz Bức Tranh Bí Mật',
        description: '',
        category: 'Chúa Giêsu',
        coverImage: '',
        recommendedAge: '7–10 tuổi (Chung)',
        difficulty: 'Dễ',
      },
      [
        {
          content: 'Câu 1 bức tranh?',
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
          content: 'Câu 2 bức tranh?',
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

    useGameStore.getState().startGame(quiz, {
      gameMode: 'mystery-tiles',
      mysteryTiles: {
        ...DEFAULT_GAME_SETTINGS.mysteryTiles,
        tileCount: 2,
        secretPictureEnabled: true,
      },
    });

    expect(useGameStore.getState().modeProgress.secretPictureCompleted).toBe(
      false
    );

    // Open and complete tile-1
    useGameStore.getState().openTile('tile-1');
    expect(useGameStore.getState().modeProgress.activeQuestionModalOpen).toBe(
      true
    );
    useGameStore.getState().revealAnswer();
    useGameStore.getState().returnToTileBoard();
    expect(
      useGameStore.getState().modeProgress.tiles.find((t) => t.id === 'tile-1')
        ?.status
    ).toBe('completed');
    expect(useGameStore.getState().modeProgress.secretPictureCompleted).toBe(
      false
    );

    // Open and complete tile-2 -> All tiles completed -> Secret picture completed!
    useGameStore.getState().openTile('tile-2');
    useGameStore.getState().revealAnswer();
    useGameStore.getState().returnToTileBoard();
    expect(useGameStore.getState().modeProgress.secretPictureCompleted).toBe(
      true
    );
  });

  // 16 & 17. Vòng quay may mắn: kết quả dừng khớp với phần tử được chọn & không lặp lại ô đã quay
  it('16 & 17. Vòng quay may mắn: góc quay dừng chính xác tại ô được chọn và không lặp lại ô đã quay', () => {
    const playable = buildPlayableQuestions(
      [
        {
          id: 'q1',
          quizId: 'qz',
          orderIndex: 0,
          content: 'Q1?',
          optionA: 'A',
          optionB: 'B',
          optionC: 'C',
          optionD: 'D',
          correctAnswer: 'A',
          difficulty: 'Dễ',
          points: 10,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'q2',
          quizId: 'qz',
          orderIndex: 1,
          content: 'Q2?',
          optionA: 'A',
          optionB: 'B',
          optionC: 'C',
          optionD: 'D',
          correctAnswer: 'B',
          difficulty: 'Dễ',
          points: 10,
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'q3',
          quizId: 'qz',
          orderIndex: 2,
          content: 'Q3?',
          optionA: 'A',
          optionB: 'B',
          optionC: 'C',
          optionD: 'D',
          correctAnswer: 'C',
          difficulty: 'Dễ',
          points: 10,
          createdAt: '',
          updatedAt: '',
        },
      ],
      { shuffleQuestions: false, shuffleAnswers: false }
    );

    const segments = buildWheelSegments(playable, {
      ...DEFAULT_GAME_SETTINGS.luckyWheel,
      subMode: 'question-number',
      removeAfterSpin: true,
    });
    expect(segments).toHaveLength(3);

    // Verify mathematical alignment for every segment index
    for (let idx = 0; idx < segments.length; idx++) {
      const targetDeg = computeTargetRotationForSegment(
        idx,
        segments.length,
        0,
        4
      );
      const landedIndex = getSegmentIndexAtRotation(targetDeg, segments.length);
      expect(landedIndex).toBe(idx);
    }

    // Verify no-repeat filtering when removeAfterSpin=true
    const withFirstTwoCompleted = segments.map((s, i) =>
      i < 2 ? { ...s, completed: true } : s
    );
    const chosen = selectWheelSegment(withFirstTwoCompleted, true);
    expect(chosen?.id).toBe(segments[2].id);
  });

  // 18 & 19. Núi Sinai: di chuyển nhân vật đúng khi trả lời đúng/sai & lưu/khôi phục tiến trình
  it('18 & 19. Hành trình Núi Sinai: di chuyển nhân vật đúng khi trả lời đúng/sai và khôi phục phiên chơi', async () => {
    const stations = buildSinaiStations(5, 5);
    expect(stations).toHaveLength(5);
    expect(stations[0].status).toBe('current');

    // Wrong answer with 'stay' policy keeps character at station 0
    const afterWrong = advanceSinaiStation(stations, 0, false, 'stay');
    expect(afterWrong.nextStationIndex).toBe(0);
    expect(afterWrong.isJourneyCompleted).toBe(false);

    // Correct answer advances character to station 1
    const afterCorrect = advanceSinaiStation(stations, 0, true, 'stay');
    expect(afterCorrect.nextStationIndex).toBe(1);
    expect(afterCorrect.stations[0].status).toBe('completed');
    expect(afterCorrect.stations[1].status).toBe('current');

    // Store persistence & recovery for Mount Sinai
    const quiz = await service.createQuiz(
      {
        title: 'Quiz Sinai',
        description: '',
        category: 'Mười Điều Răn',
        coverImage: '',
        recommendedAge: '7–10 tuổi (Chung)',
        difficulty: 'Dễ',
      },
      [
        {
          content: 'Môi-sê lãnh nhận Mười Điều Răn ở đâu?',
          imageUrl: '',
          optionA: 'Núi Sinai',
          optionB: 'Núi Tabor',
          optionC: 'Núi Ôliu',
          optionD: 'Núi Cát Minh',
          correctAnswer: 'A',
          explanation: '',
          bibleVerse: '',
          difficulty: 'Dễ',
          points: 10,
        },
      ]
    );

    useGameStore.getState().startGame(quiz, {
      gameMode: 'mount-sinai',
      mountSinai: {
        stationCount: 5,
        wrongAnswerPolicy: 'stay',
        soundEnabled: true,
        showLabels: true,
      },
    });
    useGameStore.getState().openSinaiStation(0);
    useGameStore.getState().revealAnswer();
    useGameStore.getState().resolveSinaiQuestion('correct');
    expect(useGameStore.getState().modeProgress.currentStationIndex).toBe(1);

    const saved = loadSavedSessionFromStorage();
    expect(saved?.modeProgress?.currentStationIndex).toBe(1);

    useGameStore.getState().exitGame();
    useGameStore.getState().restoreSession(saved!, quiz.questions);
    expect(useGameStore.getState().modeProgress.currentStationIndex).toBe(1);
  });

  // 20, 21, 22, 23. Thiên thần, Mùa phụng vụ, Hộp quà bất ngờ & Migration dữ liệu cũ
  it('20. Thiên Thần Nhỏ, Mùa Phụng Vụ, Hộp Quà Bất Ngờ (chống nhận trùng) và tương thích ngược dữ liệu cũ', async () => {
    // Angel Mascot dialogues
    expect(getAngelDialogue('welcome', 0)).toContain('Chào các em');
    expect(getAngelDialogue('encouraging', 0)).toContain('Đừng buồn');

    // Liturgical season calendar suggestion & themes
    expect(suggestLiturgicalSeasonForDate(new Date(2026, 11, 25))).toBe(
      'christmas'
    );
    expect(LITURGICAL_SEASONS.lent.gentleEffects).toBe(true);
    expect(LITURGICAL_SEASONS.easter.name).toContain('Phục Sinh');

    useGameStore.getState().updateSettings({ liturgicalSeason: 'advent' });
    expect(useGameStore.getState().settings.liturgicalSeason).toBe('advent');

    // Surprise Gift Box idempotency (prevent duplicate claim on same giftId)
    const quiz = await service.createQuiz(
      {
        title: 'Quiz Gift',
        description: '',
        category: 'Chúa Giêsu',
        coverImage: '',
        recommendedAge: '7–10 tuổi (Chung)',
        difficulty: 'Dễ',
      },
      [
        {
          content: 'Câu hỏi hộp quà?',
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
      ]
    );
    useGameStore.getState().startGame(quiz);
    useGameStore.getState().openGiftBox('gift-unique-1');
    expect(useGameStore.getState().giftBoxOpen).toBe(true);
    useGameStore.getState().unlockGiftLid();
    useGameStore.getState().claimGiftReward();
    expect(useGameStore.getState().giftBoxStatus).toBe('claimed');
    expect(useGameStore.getState().modeProgress.claimedGiftIds).toEqual([
      'gift-unique-1',
    ]);

    // Closing and attempting to re-open the exact same trigger ID is blocked
    useGameStore.getState().closeGiftBox();
    useGameStore.getState().openGiftBox('gift-unique-1');
    expect(useGameStore.getState().giftBoxOpen).toBe(false);

    // Schema / Settings backward compatibility migration
    const legacySettingsPartial = {
      timePerQuestion: 45,
      theme: 'rainbow-love' as const,
    };
    const migrated = mergeWithDefaultSettings(legacySettingsPartial);
    expect(migrated.timePerQuestion).toBe(45);
    expect(migrated.gameMode).toBe('classic-quiz');
    expect(migrated.angelMascot.enabled).toBe(true);
    expect(migrated.mysteryTiles.tileCount).toBe(9);
  });

  // 24. Kiểm tra hệ thống 3D utilities: WebGL fallback an toàn, tọa độ Núi Sinai 3D, góc quay 3D & Theme 3D Mùa Phụng Vụ
  it('21. Hệ thống 3D: isWebGLAvailable an toàn trong môi trường không có WebGL, tọa độ Núi Sinai tăng dần, góc quay 3D khớp kim & 6 mùa phụng vụ 3D', () => {
    resetWebGLAvailabilityCache();
    expect(typeof isWebGLAvailable()).toBe('boolean');
    expect(isWebGLAvailable()).toBe(false);

    // Kiểm tra 6 mùa phụng vụ 3D & Mùa Chay dùng chế độ tiết chế gentleMotion
    const seasons = ['default', 'advent', 'christmas', 'lent', 'easter', 'ordinary'] as const;
    seasons.forEach((s) => {
      expect(LITURGICAL_3D_THEMES[s]).toBeDefined();
      expect(LITURGICAL_3D_THEMES[s].skyColor).toMatch(/^#/);
    });
    expect(LITURGICAL_3D_THEMES.lent.gentleMotion).toBe(true);

    // Kiểm tra góc quay 3D cssDegToThreeZRad giữ nguyên tỷ lệ đối dấu với đồng hồ 2D
    expect(cssDegToThreeZRad(0)).toBe(-0);
    expect(cssDegToThreeZRad(180)).toBeCloseTo(-Math.PI, 6);
    expect(cssDegToThreeZRad(360)).toBeCloseTo(-Math.PI * 2, 6);

    // Kiểm tra tọa độ Núi Sinai 3D tăng dần theo chiều cao Y cho 5, 10, 15 trạm
    [5, 10, 15].forEach((count) => {
      let prevY = -Infinity;
      for (let i = 0; i < count; i++) {
        const [x, y, z] = mapSinaiStationTo3D(i, count);
        expect(Number.isFinite(x)).toBe(true);
        expect(Number.isFinite(y)).toBe(true);
        expect(Number.isFinite(z)).toBe(true);
        expect(y).toBeGreaterThanOrEqual(prevY);
        prevY = y;
      }
    });

    // Kiểm tra 5 cột mốc đặc biệt Núi Sinai luôn phân bố duy nhất không bị trùng
    const stations10 = buildSinaiStations(10, 10);
    const specialTitles10 = stations10
      .filter((s) => s.isSpecialMilestone)
      .map((s) => s.title);
    expect(specialTitles10).toHaveLength(5);
    expect(new Set(specialTitles10).size).toBe(5);

    // Kiểm tra thời gian quay mặc định Vòng quay là 8000ms, nâng cấp giá trị cũ < 5000ms và số vòng tăng tỷ lệ
    expect(DEFAULT_GAME_SETTINGS.luckyWheel.spinDurationMs).toBe(8000);
    expect(
      mergeWithDefaultSettings({
        luckyWheel: {
          ...DEFAULT_GAME_SETTINGS.luckyWheel,
          spinDurationMs: 4200,
        },
      }).luckyWheel.spinDurationMs
    ).toBe(8000);
    expect(
      mergeWithDefaultSettings({
        luckyWheel: {
          ...DEFAULT_GAME_SETTINGS.luckyWheel,
          spinDurationMs: 12000,
        },
      }).luckyWheel.spinDurationMs
    ).toBe(12000);
    expect(computeExtraSpinsForDuration(12000)).toBeGreaterThan(
      computeExtraSpinsForDuration(6000)
    );
    expect(computeExtraSpinsForDuration(10000)).toBeGreaterThan(
      computeExtraSpinsForDuration(4000)
    );

    // Kiểm tra hàm nội suy góc quay xác định cho hoạt ảnh 3D (tránh lỗi nhảy thẳng tới đích)
    expect(computeWheelAngleAtElapsed(30, 2190, 0, 6000)).toBe(30);
    const midAngle = computeWheelAngleAtElapsed(30, 2190, 3000, 6000);
    expect(midAngle).toBeGreaterThan(30);
    expect(midAngle).toBeLessThan(2190);
    expect(computeWheelAngleAtElapsed(30, 2190, 6000, 6000)).toBe(2190);
  });
});
