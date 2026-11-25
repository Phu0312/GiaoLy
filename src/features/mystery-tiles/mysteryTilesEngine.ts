import { MysteryTileItem, MysteryTilesConfig } from '@/types/quiz';

const TILE_COLOR_VARIANTS: NonNullable<MysteryTileItem['colorVariant']>[] = [
  'blue',
  'pink',
  'yellow',
  'green',
  'purple',
];

export interface GridDimensions {
  cols: number;
  rows: number;
  gridClass?: string;
}

/**
 * Recommends optimal grid layout (columns x rows) for a given number of tiles.
 */
export function getOptimalTileGrid(tileCount: number): GridDimensions {
  if (tileCount <= 4) {
    return { cols: 2, rows: 2 };
  }
  if (tileCount <= 6) {
    return { cols: 3, rows: 2 };
  }
  if (tileCount <= 9) {
    return { cols: 3, rows: 3 };
  }
  if (tileCount <= 12) {
    return { cols: 4, rows: 3 };
  }
  if (tileCount <= 16) {
    return { cols: 4, rows: 4 };
  }
  return { cols: 5, rows: Math.ceil(tileCount / 5) };
}

/**
 * Initializes the Mystery Tiles board.
 * If tileCount exceeds available questions and allowRepeatQuestions is false,
 * excess tiles receive `questionIndex: null` so the UI displays a warning and locks excess tiles.
 */
export function buildMysteryTiles(
  questionCount: number,
  config: MysteryTilesConfig
): MysteryTileItem[] {
  const safeRequested = Math.max(1, Math.min(24, config.tileCount || 9));

  return Array.from({ length: safeRequested }, (_, idx) => {
    let qIdx: number | null = null;
    if (questionCount > 0) {
      if (idx < questionCount) {
        qIdx = idx;
      } else if (config.allowRepeatQuestions) {
        qIdx = idx % questionCount;
      }
    }

    return {
      id: `tile-${idx + 1}`,
      tileNumber: idx + 1,
      number: idx + 1,
      questionIndex: qIdx,
      status: 'closed',
      colorVariant: TILE_COLOR_VARIANTS[idx % TILE_COLOR_VARIANTS.length],
    };
  });
}

/**
 * Opens a tile by ID.
 * Rule IV.2: Completed tiles CANNOT be opened again to receive a new question.
 */
export function openMysteryTile(
  tiles: readonly MysteryTileItem[],
  tileId: string
): {
  openedTile: MysteryTileItem | null;
  updatedTiles: MysteryTileItem[];
  rejectedCompleted: boolean;
} {
  const target = tiles.find((t) => t.id === tileId);
  if (!target || target.questionIndex === null) {
    return {
      openedTile: null,
      updatedTiles: [...tiles],
      rejectedCompleted: false,
    };
  }

  if (target.status === 'completed') {
    return {
      openedTile: null,
      updatedTiles: [...tiles],
      rejectedCompleted: true,
    };
  }

  const updatedTiles = tiles.map((t) => {
    if (t.id === tileId) {
      return { ...t, status: 'open' as const };
    }
    if (t.status === 'open' || t.status === 'selected') {
      return { ...t, status: 'closed' as const };
    }
    return t;
  });

  const openedTile = updatedTiles.find((t) => t.id === tileId) || null;
  return {
    openedTile,
    updatedTiles,
    rejectedCompleted: false,
  };
}

/**
 * Marks an open tile as completed after the question is answered/revealed.
 */
export function completeMysteryTile(
  tiles: readonly MysteryTileItem[],
  tileId: string
): MysteryTileItem[] {
  return tiles.map((t) =>
    t.id === tileId ? { ...t, status: 'completed' as const } : t
  );
}
