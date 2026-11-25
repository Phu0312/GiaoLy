import {
  GiftRewardItem,
  GiftTriggerMode,
  SurpriseGiftConfig,
} from '@/types/quiz';

export const DEFAULT_GIFT_REWARDS: GiftRewardItem[] = [
  {
    id: 'gift-applause',
    type: 'applause',
    label: 'Cả lớp cùng vỗ tay!',
    title: 'Cả lớp cùng vỗ tay!',
    description:
      'Cả lớp cùng dành một tràng pháo tay thật giòn giã khích lệ tinh thần học giáo lý!',
    icon: '👏',
    starsEarned: 1,
    isBonusQuestion: false,
  },
  {
    id: 'gift-star-1',
    type: 'star-1',
    label: 'Nhận 1 Ngôi Sao Đức Tin!',
    title: 'Nhận 1 Ngôi Sao Đức Tin!',
    description: 'Chúc mừng các em nhận được 1 Ngôi Sao Đức Tin lấp lánh!',
    icon: '⭐',
    starsEarned: 1,
    isBonusQuestion: false,
  },
  {
    id: 'gift-star-2',
    type: 'star-2',
    label: 'Nhận 2 Ngôi Sao Yêu Thương!',
    title: 'Nhận 2 Ngôi Sao Yêu Thương!',
    description: 'Tuyệt vời! Cả lớp nhận được 2 Ngôi Sao Yêu Thương!',
    icon: '🌟',
    starsEarned: 2,
    isBonusQuestion: false,
  },
  {
    id: 'gift-star-3',
    type: 'star-3',
    label: 'Nhận 3 Ngôi Sao Hồng Ân!',
    title: 'Nhận 3 Ngôi Sao Hồng Ân!',
    description: 'Quá xuất sắc! Cả lớp nhận được 3 Ngôi Sao Hồng Ân rực rỡ!',
    icon: '✨',
    starsEarned: 3,
    isBonusQuestion: false,
  },
  {
    id: 'gift-bonus-q',
    type: 'bonus-question',
    label: 'Câu Hỏi Thưởng Đặc Biệt!',
    title: 'Câu Hỏi Thưởng Đặc Biệt!',
    description:
      'Cơ hội nhận thêm ngôi sao với một câu đố vui giáo lý đặc biệt!',
    icon: '❓',
    starsEarned: 2,
    isBonusQuestion: true,
  },
  {
    id: 'gift-blessing',
    type: 'angel-blessing',
    label: 'Lời Chúc Từ Thiên Thần Nhỏ',
    title: 'Lời Chúc Từ Thiên Thần Nhỏ',
    description:
      'Xin Chúa Giêsu và Mẹ Maria luôn ban bình an, niềm vui và sự chăm ngoan cho các em!',
    icon: '👼',
    starsEarned: 1,
    isBonusQuestion: false,
  },
  {
    id: 'gift-challenge',
    type: 'fun-challenge',
    label: 'Thử Thách Vui Yêu Thương',
    title: 'Thử Thách Vui Yêu Thương',
    description:
      'Các em hãy quay sang mỉm cười thật tươi và nói với bạn bên cạnh: "Chúa yêu bạn nhiều lắm!"',
    icon: '💝',
    starsEarned: 2,
    isBonusQuestion: false,
  },
  {
    id: 'gift-song-prayer',
    type: 'short-song-prayer',
    label: 'Cùng Hát / Đọc Lời Nguyện Ngắn',
    title: 'Cùng Hát / Đọc Lời Nguyện Ngắn',
    description:
      'Cả lớp cùng chắp tay đọc 1 câu Kinh Sáng Danh hoặc hát vang 1 câu bài hát giáo lý!',
    icon: '🎵',
    starsEarned: 2,
    isBonusQuestion: false,
  },
];

/**
 * Selects a reward from the reward pool.
 */
export function pickSurpriseGiftReward(
  rewardsOrConfig: readonly GiftRewardItem[] | SurpriseGiftConfig,
  rng: () => number = Math.random
): GiftRewardItem {
  const pool = Array.isArray(rewardsOrConfig)
    ? rewardsOrConfig
    : (rewardsOrConfig as SurpriseGiftConfig).rewards || DEFAULT_GIFT_REWARDS;

  const effectivePool = pool.length > 0 ? pool : DEFAULT_GIFT_REWARDS;
  const idx = Math.floor(rng() * effectivePool.length);
  return effectivePool[idx] ?? effectivePool[0];
}

/**
 * Determines whether the Surprise Gift Box should automatically trigger
 * after answering `questionsAnsweredCount` questions or reaching a milestone.
 */
export function shouldAutoTriggerGift(
  config: SurpriseGiftConfig,
  questionsAnsweredCount: number,
  isMilestone = false,
  isGameCompleted = false
): boolean {
  if (!config.enabled) return false;
  const mode: GiftTriggerMode = config.triggerMode;

  if (mode === 'manual') return false;
  if (mode === 'every-3') {
    return questionsAnsweredCount > 0 && questionsAnsweredCount % 3 === 0;
  }
  if (mode === 'every-5') {
    return questionsAnsweredCount > 0 && questionsAnsweredCount % 5 === 0;
  }
  if (mode === 'milestone') {
    return Boolean(isMilestone);
  }
  if (mode === 'end-of-game') {
    return Boolean(isGameCompleted);
  }
  return false;
}
