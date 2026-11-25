import { AngelMoodState } from '@/types/quiz';

export const ANGEL_MOOD_LABELS: Record<AngelMoodState, string> = {
  welcome: '👼 Xin chào!',
  waiting: '🙋 Ai biết nào?',
  thinking: '🤔 Suy nghĩ kỹ nhé!',
  cheering: '🌟 Cố lên!',
  celebrating: '🎉 Giỏi quá!',
  encouraging: '💖 Cùng học thêm!',
  goodbye: '🌈 Hẹn gặp lại!',
};

export const ANGEL_DIALOGUES: Record<AngelMoodState, string[]> = {
  welcome: [
    'Chào các em thiếu nhi! Chúng mình cùng khám phá giáo lý với thật nhiều niềm vui nhé!',
    'Xin chào các bạn nhỏ! Hôm nay chúng mình sẽ học thêm nhiều điều hay về Chúa Giêsu!',
  ],
  waiting: [
    'Bạn nào biết câu trả lời nào? Hãy mạnh dạn giơ tay xung phong nhé!',
    'Em nào đã có đáp án rồi? Cùng giơ tay cao để thầy cô gọi tên nào!',
  ],
  thinking: [
    'Câu hỏi thú vị quá! Chúng mình cùng suy nghĩ thật kỹ nhé!',
    'Đáp án đã được đánh dấu rồi! Cùng chờ thầy cô công bố kết quả nhé!',
  ],
  cheering: [
    'Cố lên các bạn nhỏ ơi! Chúa Giêsu luôn yêu thương và đồng hành cùng chúng mình!',
    'Tuyệt lắm! Các em lớp mình hôm nay rất chăm chú và hăng hái!',
  ],
  celebrating: [
    'Giỏi quá! Chính xác rồi! Cả lớp chúng mình cùng vỗ tay chúc mừng nào!',
    'Xuất sắc! Các em nhớ bài giáo lý rất tốt, Thiên Thần Nhỏ khen cả lớp nhé!',
  ],
  encouraging: [
    'Đừng buồn nhé! Không sao đâu, chúng mình cùng lắng nghe giải thích để nhớ bài hơn nhé!',
    'Gần đúng rồi! Mỗi câu hỏi là một cơ hội để chúng mình hiểu thêm Lời Chúa!',
  ],
  goodbye: [
    'Tuyệt vời! Chúc mừng cả lớp đã hoàn thành hành trình! Hẹn gặp lại các em nhé!',
    'Cảm ơn thầy cô và các em! Chúc các em luôn ngoan ngoãn trong tình yêu Chúa!',
  ],
};

/**
 * Returns a positive Vietnamese dialogue string for the given `mood` and deterministic `seed`.
 */
export function getAngelDialogue(
  mood: AngelMoodState,
  seed = 0
): string {
  const list = ANGEL_DIALOGUES[mood] || ANGEL_DIALOGUES.welcome;
  const idx = Math.abs(seed) % list.length;
  return list[idx] || list[0];
}
