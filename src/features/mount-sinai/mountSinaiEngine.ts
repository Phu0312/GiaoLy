import { SinaiStation } from '@/types/quiz';

export interface SpecialMilestone {
  title: string;
  icon: string;
}

export const SINAI_MILESTONES: SpecialMilestone[] = [
  { title: 'Khu vườn yêu thương', icon: '🌸' },
  { title: 'Con đường hy vọng', icon: '🌈' },
  { title: 'Cây cầu đức tin', icon: '🌉' },
  { title: 'Đồi cầu nguyện', icon: '🙏' },
  { title: 'Đỉnh núi Sinai', icon: '⛰️' },
];

const TRAIL_WAYPOINTS: { x: number; y: number }[] = [
  { x: 16, y: 84 },
  { x: 28, y: 78 },
  { x: 40, y: 73 },
  { x: 54, y: 68 },
  { x: 38, y: 60 },
  { x: 26, y: 53 },
  { x: 38, y: 45 },
  { x: 52, y: 42 },
  { x: 66, y: 38 },
  { x: 76, y: 33 },
  { x: 60, y: 27 },
  { x: 46, y: 22 },
  { x: 54, y: 17 },
  { x: 50, y: 12 },
];

function getStationCoordinates(
  idx: number,
  total: number
): { x: number; y: number } {
  if (total <= 1) {
    return { x: 50, y: 12 };
  }
  const progress = idx / (total - 1);
  const exactPos = progress * (TRAIL_WAYPOINTS.length - 1);
  const lowerIdx = Math.floor(exactPos);
  const upperIdx = Math.min(TRAIL_WAYPOINTS.length - 1, lowerIdx + 1);
  const frac = exactPos - lowerIdx;

  const p1 = TRAIL_WAYPOINTS[lowerIdx];
  const p2 = TRAIL_WAYPOINTS[upperIdx];

  return {
    x: Math.round((p1.x + (p2.x - p1.x) * frac) * 10) / 10,
    y: Math.round((p1.y + (p2.y - p1.y) * frac) * 10) / 10,
  };
}

/**
 * Builds the Mount Sinai stations and maps each station to a question and milestone.
 */
export function buildSinaiStations(
  requestedStationCount: number,
  questionCount: number
): SinaiStation[] {
  const effectiveCount =
    requestedStationCount <= 0
      ? Math.max(1, questionCount)
      : Math.max(1, Math.min(20, requestedStationCount));

  const safeQuestionCount = Math.max(1, questionCount);
  const lastIdx = effectiveCount - 1;

  // Map each of the 5 special milestones uniquely across the journey
  const specialSlotMap = new Map<number, SpecialMilestone>();
  if (effectiveCount <= SINAI_MILESTONES.length) {
    for (let i = 0; i < effectiveCount; i++) {
      const mIdx =
        i === lastIdx
          ? SINAI_MILESTONES.length - 1
          : Math.min(i, SINAI_MILESTONES.length - 2);
      specialSlotMap.set(i, SINAI_MILESTONES[mIdx]);
    }
  } else {
    const milestoneIndices = [
      0,
      Math.round(lastIdx * 0.25),
      Math.round(lastIdx * 0.5),
      Math.round(lastIdx * 0.75),
      lastIdx,
    ];
    milestoneIndices.forEach((stIdx, mIdx) => {
      specialSlotMap.set(stIdx, SINAI_MILESTONES[mIdx]);
    });
  }

  return Array.from({ length: effectiveCount }, (_, idx) => {
    const coords = getStationCoordinates(idx, effectiveCount);
    const specialMilestone = specialSlotMap.get(idx);
    const isSpecial = Boolean(specialMilestone);

    const fallbackMilestoneIdx =
      idx === lastIdx
        ? SINAI_MILESTONES.length - 1
        : Math.min(
            SINAI_MILESTONES.length - 2,
            Math.floor(
              (idx / Math.max(1, lastIdx)) * (SINAI_MILESTONES.length - 1)
            )
          );
    const milestone = specialMilestone ?? SINAI_MILESTONES[fallbackMilestoneIdx];
    const stationTitle = specialMilestone
      ? specialMilestone.title
      : `Chặng thử thách ${idx + 1}`;

    return {
      id: `sinai-station-${idx + 1}`,
      index: idx,
      stationNumber: idx + 1,
      number: idx + 1,
      title: stationTitle,
      name: stationTitle,
      milestoneTitle: milestone.title,
      milestoneIcon: milestone.icon,
      isSpecialMilestone: isSpecial,
      x: coords.x,
      y: coords.y,
      xPercent: coords.x,
      yPercent: coords.y,
      questionIndex: idx % safeQuestionCount,
      status: idx === 0 ? 'current' : 'locked',
    };
  });
}

/**
 * Advances the pilgrim character from `currentStationIndex` according to whether
 * the question was answered/confirmed and the active wrong-answer policy.
 */
export function advanceSinaiStation(
  stations: readonly SinaiStation[],
  currentStationIndex: number,
  isCorrectOrConfirmed = true,
  wrongAnswerPolicy: 'stay' | 'learn_and_advance' = 'stay'
): {
  stations: SinaiStation[];
  nextStationIndex: number;
  isJourneyCompleted: boolean;
  reachedSummit: boolean;
} {
  if (stations.length === 0) {
    return {
      stations: [],
      nextStationIndex: 0,
      isJourneyCompleted: false,
      reachedSummit: false,
    };
  }

  const shouldMoveForward =
    isCorrectOrConfirmed || wrongAnswerPolicy === 'learn_and_advance';

  if (!shouldMoveForward) {
    return {
      stations: [...stations],
      nextStationIndex: currentStationIndex,
      isJourneyCompleted: false,
      reachedSummit: false,
    };
  }

  const isLastStation = currentStationIndex >= stations.length - 1;
  const nextIndex = isLastStation
    ? stations.length - 1
    : currentStationIndex + 1;

  const updated = stations.map((st, idx) => {
    if (idx <= currentStationIndex) {
      return { ...st, status: 'completed' as const };
    }
    if (idx === nextIndex && !isLastStation) {
      return { ...st, status: 'current' as const };
    }
    return st;
  });

  return {
    stations: updated,
    nextStationIndex: nextIndex,
    isJourneyCompleted: isLastStation,
    reachedSummit: isLastStation,
  };
}

const TRAIL_3D_WAYPOINTS: [number, number, number][] = [
  [-3.1, 0.35, 2.7],
  [-1.4, 0.72, 2.55],
  [0.6, 1.15, 2.35],
  [2.5, 1.62, 1.95],
  [1.3, 2.15, 1.55],
  [-0.9, 2.58, 1.28],
  [-2.4, 3.05, 0.92],
  [-0.8, 3.55, 0.55],
  [1.2, 4.02, 0.12],
  [0.0, 4.65, -0.45],
];

/**
 * Maps a station index [0..total-1] onto an ascending 3D winding mountain path
 * facing the isometric diorama camera cleanly without self-occlusion.
 */
export function mapSinaiStationTo3D(
  index: number,
  total: number
): [number, number, number] {
  if (total <= 1) {
    return TRAIL_3D_WAYPOINTS[TRAIL_3D_WAYPOINTS.length - 1];
  }
  const clampedIdx = Math.max(0, Math.min(total - 1, index));
  const progress = clampedIdx / (total - 1);
  const exactPos = progress * (TRAIL_3D_WAYPOINTS.length - 1);
  const lower = Math.floor(exactPos);
  const upper = Math.min(TRAIL_3D_WAYPOINTS.length - 1, lower + 1);
  const frac = exactPos - lower;

  const [x1, y1, z1] = TRAIL_3D_WAYPOINTS[lower];
  const [x2, y2, z2] = TRAIL_3D_WAYPOINTS[upper];

  return [
    Math.round((x1 + (x2 - x1) * frac) * 100) / 100,
    Math.round((y1 + (y2 - y1) * frac) * 100) / 100,
    Math.round((z1 + (z2 - z1) * frac) * 100) / 100,
  ];
}
