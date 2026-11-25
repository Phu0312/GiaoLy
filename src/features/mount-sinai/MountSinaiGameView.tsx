import React, { Suspense, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  Play,
  RotateCcw,
  Trophy,
  Check,
} from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';
import { SharedQuestionModal } from '@/features/game-platform/components/SharedQuestionModal';
import { isWebGLAvailable } from '@/features/three-scene/webglUtils';
import { LITURGICAL_SEASONS } from '@/utils/themes';
import { audioManager } from '@/services/audioManager';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const MountSinaiScene3D = React.lazy(() => import('./MountSinaiScene3D'));

export const MountSinaiGameView: React.FC = () => {
  const {
    settings,
    modeProgress,
    openSinaiStation,
    stepSinaiCharacter,
    resetSinaiJourney,
    finishGame,
  } = useGameStore();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const { sinaiStations, currentStationIndex, sinaiJourneyCompleted } =
    modeProgress;
  const currentStation =
    sinaiStations[currentStationIndex] || sinaiStations[0];

  const completedCount = sinaiStations.filter(
    (s) => s.status === 'completed'
  ).length;

  const liturgicalInfo =
    LITURGICAL_SEASONS[settings.liturgicalSeason] || LITURGICAL_SEASONS.default;

  // Confetti burst when reaching Mount Sinai Summit
  useEffect(() => {
    if (
      sinaiJourneyCompleted &&
      settings.confettiEnabled &&
      !settings.reduceMotion &&
      !liturgicalInfo.gentleEffects
    ) {
      try {
        confetti({
          particleCount: 85,
          spread: 80,
          origin: { y: 0.6 },
        });
      } catch {
        // Ignore in headless tests
      }
    }
  }, [
    sinaiJourneyCompleted,
    settings.confettiEnabled,
    settings.reduceMotion,
    liturgicalInfo.gentleEffects,
  ]);

  const polylinePoints = sinaiStations.map((s) => `${s.x},${s.y}`).join(' ');
  const canUse3D = isWebGLAvailable();

  const fallback2DMap = (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="w-full h-full flex-1 select-none bg-gradient-to-b from-sky-100 via-amber-50 to-emerald-50"
    >
      <circle cx="14" cy="14" r="6" fill="#FDE047" opacity="0.9" />
      <polygon points="0,95 24,42 52,95" fill="#CBD5E1" opacity="0.5" />
      <polygon points="55,95 82,36 100,95" fill="#CBD5E1" opacity="0.45" />
      <polygon points="10,98 50,8 92,98" fill="#D97706" opacity="0.25" />
      <polygon points="16,98 50,10 86,98" fill="#F59E0B" opacity="0.3" />
      <polyline
        fill="none"
        stroke="#FFFBEB"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polylinePoints}
      />
      <polyline
        fill="none"
        stroke="#D97706"
        strokeWidth="0.9"
        strokeDasharray="1.8 1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polylinePoints}
      />

      {sinaiStations.map((st, idx) => {
        const isCompleted = st.status === 'completed';
        const isCurrent = idx === currentStationIndex;
        const fill = isCompleted
          ? '#10B981'
          : isCurrent
            ? '#F59E0B'
            : st.isSpecialMilestone
              ? '#EC4899'
              : '#94A3B8';

        return (
          <g
            key={st.id}
            onClick={() => openSinaiStation(idx)}
            className="cursor-pointer"
          >
            <circle
              cx={st.x}
              cy={st.y}
              r={st.isSpecialMilestone ? '2.8' : '2.2'}
              fill={fill}
              stroke="#FFFFFF"
              strokeWidth="0.8"
            />
            <text
              x={st.x}
              y={st.y + 0.8}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="2.2"
              fontWeight="900"
            >
              {st.stationNumber}
            </text>
          </g>
        );
      })}
    </svg>
  );

  return (
    <div
      data-testid="mount-sinai-view"
      className="flex-1 min-h-0 flex flex-col items-center justify-between px-4 sm:px-6 py-2.5 overflow-hidden"
    >
      {/* Top HUD Bar + Compact Interactive Station Stepper */}
      <div className="w-full max-w-5xl flex flex-wrap items-center justify-between gap-2 mb-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="success" className="text-xs sm:text-sm py-1 px-3">
            Hành Trình Núi Sinai 3D
          </Badge>
          <span
            data-testid="sinai-progress-badge"
            className="text-xs sm:text-sm font-semibold text-slate-700"
          >
            Trạm {currentStation?.stationNumber || 1}/{sinaiStations.length} • Đã vượt: {completedCount}
          </span>
          {/* Always-mounted character station status attribute */}
          <span
            data-testid="sinai-pilgrim-avatar"
            data-station={currentStation?.stationNumber || 1}
            className="sr-only"
          >
            Trạm hiện tại: {currentStation?.stationNumber || 1}
          </span>
        </div>

        {/* Station Progress Stepper Pills */}
        <div className="hidden md:flex items-center gap-1 rounded-full bg-white/95 border border-slate-200 px-2 py-1 shadow-sm">
          {sinaiStations.map((st, idx) => {
            const isCompleted = st.status === 'completed';
            const isCurrent = idx === currentStationIndex;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => openSinaiStation(idx)}
                title={`Trạm ${st.stationNumber}: ${st.title}`}
                className={`relative flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition ${
                  isCurrent
                    ? 'bg-blue-600 text-white ring-2 ring-blue-200'
                    : isCompleted
                      ? 'bg-emerald-500 text-white'
                      : st.isSpecialMilestone
                        ? 'bg-pink-100 text-pink-800 border border-pink-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {isCompleted && !isCurrent ? (
                  <Check className="w-3 h-3 stroke-[3]" />
                ) : (
                  st.stationNumber
                )}
              </button>
            );
          })}
        </div>

        {/* Catechist Quick Map Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="sinai-step-back-btn"
            disabled={currentStationIndex <= 0}
            onClick={() => stepSinaiCharacter('backward')}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lùi trạm</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="sinai-step-forward-btn"
            disabled={currentStationIndex >= sinaiStations.length - 1}
            onClick={() => {
              if (settings.mountSinai.soundEnabled) {
                audioManager.playEffect('step');
              }
              stepSinaiCharacter('forward');
            }}
          >
            <span className="hidden sm:inline">Tiến trạm</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>

          {!confirmResetOpen ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="sinai-reset-btn"
              onClick={() => setConfirmResetOpen(true)}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đặt lại</span>
            </Button>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-xs">
              <span className="font-semibold text-rose-800">Đặt lại?</span>
              <button
                type="button"
                data-testid="sinai-confirm-reset-yes"
                onClick={() => {
                  resetSinaiJourney();
                  setConfirmResetOpen(false);
                }}
                className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white"
              >
                Đồng ý
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600"
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main 3D / 2D Mountain Diorama Container */}
      <div className="relative flex-1 min-h-0 w-full max-w-5xl rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="flex-1 min-h-0 w-full">
          {canUse3D ? (
            <Suspense fallback={fallback2DMap}>
              <MountSinaiScene3D
                stations={sinaiStations}
                currentStationIndex={currentStationIndex}
                season={settings.liturgicalSeason}
                showLabels={settings.mountSinai.showLabels}
                journeyCompleted={sinaiJourneyCompleted}
                reduceMotion={settings.reduceMotion}
                onSelectStation={(idx) => openSinaiStation(idx)}
                fallback={fallback2DMap}
              />
            </Suspense>
          ) : (
            fallback2DMap
          )}
        </div>

        {/* Clean Bottom Station Action Bar */}
        <div className="relative z-10 bg-white/95 backdrop-blur border-t border-slate-200 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {sinaiJourneyCompleted ? (
            <div
              data-testid="sinai-summit-celebration"
              className="w-full flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <h4 className="text-base font-bold text-emerald-800">
                  Chúc mừng cả lớp đã chinh phục Đỉnh Núi Sinai!
                </h4>
                <p className="text-xs text-slate-500">
                  Các em đã hoàn thành toàn bộ các trạm thử thách giáo lý.
                </p>
              </div>

              <Button
                type="button"
                variant="emerald"
                data-testid="sinai-finish-journey-btn"
                onClick={finishGame}
              >
                <Trophy className="w-4 h-4" />
                Xem Bảng Vinh Danh
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white font-bold text-sm">
                  {currentStation?.stationNumber || 1}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {currentStation?.title}
                    </span>
                    {currentStation?.isSpecialMilestone && (
                      <Badge variant="warning" className="shrink-0">
                        Cột mốc đặc biệt
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    Nhấn nút bên phải hoặc chọn trực tiếp số trạm trên núi 3D
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="emerald"
                  data-testid="open-sinai-station-btn"
                  onClick={() => openSinaiStation(currentStationIndex)}
                >
                  <Play className="w-4 h-4 fill-current" />
                  Mở câu hỏi Trạm {currentStation?.stationNumber || 1}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={finishGame}
                  title="Kết thúc sớm"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Kết thúc
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Shared Question Modal */}
      <SharedQuestionModal
        contextBadge={
          currentStation
            ? `Trạm ${currentStation.stationNumber}: ${currentStation.title}`
            : 'Hành Trình Núi Sinai'
        }
      />
    </div>
  );
};
