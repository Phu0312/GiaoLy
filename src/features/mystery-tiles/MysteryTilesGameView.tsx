import React, { Suspense, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Lock,
  Star,
  Trophy,
} from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';
import { getOptimalTileGrid } from './mysteryTilesEngine';
import { SECRET_PICTURES } from '@/assets/illustrations';
import { SharedQuestionModal } from '@/features/game-platform/components/SharedQuestionModal';
import { isWebGLAvailable } from '@/features/three-scene/webglUtils';
import { audioManager } from '@/services/audioManager';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const MysteryTilesScene3D = React.lazy(
  () => import('./MysteryTilesScene3D')
);

const TILE_PALETTE = [
  'bg-blue-600 border-blue-700 text-white',
  'bg-rose-500 border-rose-600 text-white',
  'bg-amber-500 border-amber-600 text-white',
  'bg-emerald-600 border-emerald-700 text-white',
  'bg-violet-600 border-violet-700 text-white',
  'bg-cyan-600 border-cyan-700 text-white',
];

export const MysteryTilesGameView: React.FC = () => {
  const {
    playableQuestions,
    settings,
    modeProgress,
    openTile,
    revealFullSecretPicture,
    finishGame,
  } = useGameStore();

  const { tiles, activeTileId, secretPictureCompleted } = modeProgress;
  const { cols, rows } = useMemo(
    () => getOptimalTileGrid(tiles.length || 9),
    [tiles.length]
  );

  const secretPic = useMemo(() => {
    const cfg = settings.mysteryTiles;
    const fallback = SECRET_PICTURES[0];
    return {
      enabled: cfg.secretPictureEnabled,
      url: cfg.secretPictureUrl || fallback.url,
      title: cfg.secretPictureTitle || fallback.title,
      description: cfg.secretPictureDescription || fallback.description,
    };
  }, [settings.mysteryTiles]);

  const completedCount = tiles.filter((t) => t.status === 'completed').length;
  const playableTileCount = tiles.filter((t) => t.questionIndex !== null).length;
  const hasInsufficientQuestions =
    playableQuestions.length < tiles.length &&
    !settings.mysteryTiles.allowRepeatQuestions;

  const activeTile = tiles.find((t) => t.id === activeTileId);
  const canUse3D = isWebGLAvailable();

  const handleTileClick = (tileId: string) => {
    const tile = tiles.find((t) => t.id === tileId);
    if (!tile || tile.status === 'completed' || tile.questionIndex === null) {
      return;
    }
    audioManager.playEffect('tile');
    openTile(tileId);
  };

  const fallback2DBoard = (
    <div className="relative w-full h-full flex flex-col">
      {secretPic.enabled && (
        <img
          src={secretPic.url}
          alt={secretPic.title}
          data-testid="secret-picture-img"
          className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
        />
      )}

      {!secretPictureCompleted && (
        <div
          data-testid="mystery-tiles-grid"
          className="relative z-10 flex-1 grid gap-2.5 sm:gap-3 p-3 sm:p-4"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          }}
        >
          {tiles.map((tile, idx) => {
            const palette = TILE_PALETTE[idx % TILE_PALETTE.length];
            const isCompleted = tile.status === 'completed';
            const isUnassigned = tile.questionIndex === null;

            if (isCompleted && secretPic.enabled) {
              return (
                <div
                  key={tile.id}
                  data-testid={`mystery-tile-${tile.tileNumber}`}
                  data-status="completed"
                  className="relative rounded-xl border border-white/40 bg-transparent flex items-start justify-end p-2"
                >
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2 py-0.5 text-[11px] font-bold text-white shadow">
                    <CheckCircle2 className="w-3 h-3" />
                    Ô {tile.tileNumber}
                  </span>
                </div>
              );
            }

            if (isCompleted && !secretPic.enabled) {
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled
                  data-testid={`mystery-tile-${tile.tileNumber}`}
                  data-status="completed"
                  className="rounded-xl border border-emerald-300 bg-emerald-50/90 flex flex-col items-center justify-center p-2 text-emerald-800 opacity-85 cursor-not-allowed"
                >
                  <Star className="w-6 h-6 text-amber-400 fill-amber-400 mb-1" />
                  <span className="text-xs font-bold">
                    Ô {tile.tileNumber} đã mở
                  </span>
                </button>
              );
            }

            if (isUnassigned) {
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled
                  data-testid={`mystery-tile-${tile.tileNumber}`}
                  data-status="locked"
                  className="rounded-xl border border-slate-300 bg-slate-200/90 flex flex-col items-center justify-center p-2 text-slate-500 cursor-not-allowed"
                >
                  <Lock className="w-4 h-4 mb-1 opacity-60" />
                  <span className="text-xs font-semibold">Ô {tile.tileNumber}</span>
                </button>
              );
            }

            return (
              <button
                key={tile.id}
                type="button"
                data-testid={`mystery-tile-${tile.tileNumber}`}
                data-status={tile.status}
                onClick={() => handleTileClick(tile.id)}
                className={`rounded-xl border-2 ${palette} shadow-sm hover:brightness-105 transition-all flex flex-col items-center justify-center p-2 select-none`}
              >
                <span
                  className="font-bold leading-none"
                  style={{ fontSize: 'clamp(1.5rem, 3.2vw, 2.5rem)' }}
                >
                  {tile.tileNumber}
                </span>
                <span className="mt-1 text-[11px] font-semibold opacity-90">
                  Mở ô
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div
      data-testid="mystery-tiles-view"
      className="flex-1 min-h-0 flex flex-col items-center justify-between px-4 sm:px-6 py-3 overflow-hidden"
    >
      {/* Clean Top Status Header */}
      <div className="w-full max-w-5xl flex flex-wrap items-center justify-between gap-2 mb-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <Badge variant="primary" className="text-xs sm:text-sm py-1 px-3">
            Lật Ô Bí Mật 3D
          </Badge>
          <span className="text-xs sm:text-sm font-semibold text-slate-700">
            Đã mở {completedCount}/{playableTileCount} ô
          </span>
        </div>

        <div className="flex items-center gap-2">
          {secretPic.enabled && !secretPictureCompleted && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="reveal-secret-picture-btn"
              onClick={revealFullSecretPicture}
            >
              <Eye className="w-3.5 h-3.5" />
              Mở toàn bộ bức tranh
            </Button>
          )}

          {completedCount >= playableTileCount && playableTileCount > 0 && (
            <Button
              type="button"
              variant="emerald"
              size="sm"
              data-testid="finish-tiles-game-btn"
              onClick={finishGame}
            >
              <Trophy className="w-3.5 h-3.5" />
              Tổng kết hành trình
            </Button>
          )}
        </div>
      </div>

      {/* Warning if question count < tile count */}
      {hasInsufficientQuestions && (
        <div
          data-testid="insufficient-questions-warning"
          className="w-full max-w-5xl mb-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-1.5 flex items-center gap-2 text-xs font-medium text-amber-900 shrink-0"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Bộ câu hỏi có {playableQuestions.length} câu cho {tiles.length} ô cửa. Các ô dư sẽ được khóa.
          </span>
        </div>
      )}

      {/* Main 3D / 2D Stage */}
      <div className="relative flex-1 min-h-0 w-full max-w-5xl rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
        {canUse3D ? (
          <Suspense fallback={fallback2DBoard}>
            <MysteryTilesScene3D
              tiles={tiles}
              cols={cols}
              rows={rows}
              season={settings.liturgicalSeason}
              secretPictureEnabled={secretPic.enabled}
              secretPictureUrl={secretPic.url}
              secretPictureCompleted={secretPictureCompleted}
              reduceMotion={settings.reduceMotion}
              onSelectTile={handleTileClick}
              fallback={fallback2DBoard}
            />
          </Suspense>
        ) : (
          fallback2DBoard
        )}

        {/* Full Secret Picture Celebration Banner */}
        {secretPic.enabled && secretPictureCompleted && (
          <div
            data-testid="secret-picture-revealed-banner"
            className="absolute inset-x-0 bottom-0 z-20 bg-slate-900/85 backdrop-blur-md p-4 sm:p-5 text-white flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-0.5">
                Khám phá bức tranh hoàn tất
              </p>
              <h3 className="text-lg sm:text-xl font-bold text-white">
                {secretPic.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-200 max-w-2xl mt-0.5">
                {secretPic.description}
              </p>
            </div>

            <Button
              type="button"
              variant="emerald"
              onClick={finishGame}
            >
              <Trophy className="w-4 h-4" />
              Hoàn thành trò chơi
            </Button>
          </div>
        )}
      </div>

      {/* Shared Question Modal */}
      <SharedQuestionModal
        contextBadge={
          activeTile ? `Ô Cửa Bí Mật số ${activeTile.tileNumber}` : 'Ô Cửa Bí Mật'
        }
      />
    </div>
  );
};
