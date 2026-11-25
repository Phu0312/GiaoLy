import {
  LuckyWheelConfig,
  PlayableQuestion,
  WheelSegment,
} from '@/types/quiz';

const WHEEL_PALETTE = [
  { bg: '#BDE7FF', text: '#0C4A6E' }, // Pastel Blue
  { bg: '#FFD6E7', text: '#831843' }, // Pastel Pink
  { bg: '#FFF1B8', text: '#78350F' }, // Pastel Yellow
  { bg: '#CFF5D2', text: '#064E3B' }, // Pastel Green
  { bg: '#E5D5FF', text: '#4C1D95' }, // Pastel Purple
  { bg: '#FED7AA', text: '#7C2D12' }, // Soft Peach
];

export const DEFAULT_WHEEL_TOPICS = [
  'Chúa Giêsu',
  'Đức Mẹ',
  'Kinh Thánh',
  'Các Thánh',
  'Bí tích',
  'Thánh lễ',
];

export const DEFAULT_WHEEL_REWARDS = [
  '1 ngôi sao',
  '2 ngôi sao',
  '3 ngôi sao',
  'Câu hỏi thưởng',
  'Hộp quà bí mật',
  'Cả lớp cùng vỗ tay',
];

/**
 * Builds the wheel segments for Mode A (question-number), Mode B (topic), or Mode C (reward).
 */
export function buildWheelSegments(
  playableQuestions: readonly PlayableQuestion[],
  config: LuckyWheelConfig
): WheelSegment[] {
  const subMode = config.subMode || 'question-number';

  if (subMode === 'reward') {
    const rewards =
      config.customRewards && config.customRewards.length > 0
        ? config.customRewards
        : DEFAULT_WHEEL_REWARDS;
    return rewards.map((label, idx) => {
      const palette = WHEEL_PALETTE[idx % WHEEL_PALETTE.length];
      return {
        id: `wheel-reward-${idx + 1}`,
        label,
        shortLabel: label,
        color: palette.bg,
        textColor: palette.text,
        questionIndex: null,
        completed: false,
      };
    });
  }

  if (subMode === 'topic') {
    const topics =
      config.customTopics && config.customTopics.length > 0
        ? config.customTopics
        : DEFAULT_WHEEL_TOPICS;
    return topics.map((topic, idx) => {
      const palette = WHEEL_PALETTE[idx % WHEEL_PALETTE.length];
      return {
        id: `wheel-topic-${idx + 1}`,
        label: topic,
        shortLabel: topic,
        color: palette.bg,
        textColor: palette.text,
        questionIndex:
          playableQuestions.length > 0 ? idx % playableQuestions.length : null,
        topicCategory: topic,
        category: topic,
        completed: false,
      };
    });
  }

  // Default Mode A: 'question-number'
  const count = Math.max(1, playableQuestions.length);
  return Array.from({ length: count }, (_, idx) => {
    const palette = WHEEL_PALETTE[idx % WHEEL_PALETTE.length];
    return {
      id: `wheel-q-${idx + 1}`,
      label: `Câu ${idx + 1}`,
      shortLabel: `Câu ${idx + 1}`,
      color: palette.bg,
      textColor: palette.text,
      questionIndex: playableQuestions.length > 0 ? idx : null,
      completed: false,
    };
  });
}

/**
 * Uniformly selects a valid wheel segment.
 * If removeAfterSpin is true, excludes completed/disabled segments.
 */
export function selectWheelSegment(
  segments: readonly WheelSegment[],
  removeAfterSpin: boolean,
  rng: () => number = Math.random
): WheelSegment | null {
  if (segments.length === 0) return null;

  const eligible = segments.filter((seg) =>
    removeAfterSpin ? !seg.completed && !seg.disabled : true
  );
  if (eligible.length === 0) return null;

  const chosenPos = Math.floor(rng() * eligible.length);
  return eligible[chosenPos] ?? eligible[0];
}

export const WHEEL_DURATION_PRESETS_MS = [6000, 8000, 10000, 12000, 15000] as const;

/**
 * Computes extra full 360-degree spins proportional to duration so longer
 * spin times stay lively and exciting before smoothly decelerating.
 */
export function computeExtraSpinsForDuration(durationMs: number): number {
  return Math.max(8, Math.round((durationMs / 1000) * 1.8));
}

/**
 * Computes the exact target CSS rotation angle (in degrees, clockwise) so that
 * when the wheel finishes spinning, the pointer at the top (0 deg / 12 o'clock)
 * points directly at the center of `segmentIndex`.
 */
export function computeTargetRotationForSegment(
  segmentIndex: number,
  totalSegments: number,
  currentRotationDeg = 0,
  extraFullSpins = 5
): number {
  if (totalSegments <= 0) return currentRotationDeg;
  const sliceAngle = 360 / totalSegments;
  const segmentCenterAngle = (segmentIndex + 0.5) * sliceAngle;
  const desiredMod = (360 - segmentCenterAngle + 360) % 360;

  const currentMod = ((currentRotationDeg % 360) + 360) % 360;
  let delta = desiredMod - currentMod;
  if (delta <= 0) {
    delta += 360;
  }

  return currentRotationDeg + extraFullSpins * 360 + delta;
}

/**
 * Given a clockwise wheel rotation angle `rotationDeg` and `totalSegments`,
 * returns the exact 0-indexed segment currently under the 12 o'clock pointer.
 */
export function getSegmentIndexAtRotation(
  rotationDeg: number,
  totalSegments: number
): number {
  if (totalSegments <= 0) return -1;
  const sliceAngle = 360 / totalSegments;
  const normalizedRotation = ((rotationDeg % 360) + 360) % 360;
  const pointerAngleOnWheel = (360 - normalizedRotation) % 360;
  return Math.floor(pointerAngleOnWheel / sliceAngle) % totalSegments;
}

/**
 * Converts a clockwise 2D rotation in degrees into Three.js Z-axis radians
 * so a +Z facing wheel rotates clockwise matching the top pointer.
 */
export function cssDegToThreeZRad(cssClockwiseDeg: number): number {
  return -(cssClockwiseDeg * Math.PI) / 180;
}

/**
 * Smooth C1 physical wheel easing:
 * Gentle ramp-up in first 8% followed by a long suspenseful deceleration tail.
 */
export function easeWheelSpin(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const rampWindow = 0.08;
  const normalizedS =
    (clamped < rampWindow
      ? (clamped * clamped) / (2 * rampWindow)
      : clamped - rampWindow / 2) /
    (1 - rampWindow / 2);
  return 1 - Math.pow(1 - normalizedS, 2.45);
}

/**
 * Pure deterministic wheel angle interpolation from `fromDeg` to `toDeg`
 * for a given `elapsedMs` within `durationMs`.
 */
export function computeWheelAngleAtElapsed(
  fromDeg: number,
  toDeg: number,
  elapsedMs: number,
  durationMs: number
): number {
  if (durationMs <= 0 || elapsedMs >= durationMs) return toDeg;
  if (elapsedMs <= 0) return fromDeg;
  return fromDeg + (toDeg - fromDeg) * easeWheelSpin(elapsedMs / durationMs);
}
