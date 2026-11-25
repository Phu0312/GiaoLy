import React, { Suspense, useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Trophy,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';
import {
  WHEEL_DURATION_PRESETS_MS,
  buildWheelSegments,
  computeExtraSpinsForDuration,
  computeTargetRotationForSegment,
  selectWheelSegment,
} from './luckyWheelEngine';
import type { ActiveWheelSpin } from './LuckyWheelScene3D';
import { WheelSubMode } from '@/types/quiz';
import { SharedQuestionModal } from '@/features/game-platform/components/SharedQuestionModal';
import { isWebGLAvailable } from '@/features/three-scene/webglUtils';
import { audioManager } from '@/services/audioManager';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const LuckyWheelScene3D = React.lazy(() => import('./LuckyWheelScene3D'));

function polarToCartesian(cx: number, cy: number, r: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(angleInRadians),
    y: cy + r * Math.sin(angleInRadians),
  };
}

function describeSlicePath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

export const LuckyWheelGameView: React.FC = () => {
  const {
    playableQuestions,
    settings,
    modeProgress,
    updateSettings,
    setWheelSpinning,
    completeWheelSpin,
    goToQuestion: openGoToRandomQuestion,
    finishGame,
  } = useGameStore();

  const {
    wheelSegments,
    wheelRotationDeg,
    isWheelSpinning,
    lastWheelRewardLabel,
  } = modeProgress;

  const [activeSpin, setActiveSpin] = useState<ActiveWheelSpin | null>(null);
  const [pendingRevealLabel, setPendingRevealLabel] = useState<string | null>(
    null
  );
  const spinCounterRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const availableSegments = wheelSegments.filter(
    (s) => !settings.luckyWheel.removeAfterSpin || !s.completed
  );

  const isBusy =
    isWheelSpinning || activeSpin !== null || pendingRevealLabel !== null;
  const configuredDurationMs = Math.min(
    Math.max(
      5000,
      settings.luckyWheel.spinDurationMs >= 5000
        ? settings.luckyWheel.spinDurationMs
        : 8000
    ),
    20000
  );

  const handleChangeSubMode = (subMode: WheelSubMode) => {
    if (isBusy) return;
    const nextWheelCfg = {
      ...settings.luckyWheel,
      subMode,
    };
    const nextSegments = buildWheelSegments(playableQuestions, nextWheelCfg);
    updateSettings({ luckyWheel: nextWheelCfg });
    useGameStore.setState((state) => ({
      modeProgress: {
        ...state.modeProgress,
        wheelSegments: nextSegments,
        activeSegmentId: null,
        lastWheelRewardLabel: null,
      },
    }));
  };

  const handleChangeDuration = (durationMs: number) => {
    if (isBusy) return;
    const clamped = Math.min(Math.max(5000, durationMs), 20000);
    updateSettings({
      luckyWheel: {
        ...settings.luckyWheel,
        spinDurationMs: clamped,
      },
    });
  };

  const handleResetWheelSegments = () => {
    if (isBusy) return;
    const freshSegments = buildWheelSegments(
      playableQuestions,
      settings.luckyWheel
    );
    useGameStore.setState((state) => ({
      modeProgress: {
        ...state.modeProgress,
        wheelSegments: freshSegments,
        activeSegmentId: null,
        lastWheelRewardLabel: null,
      },
    }));
  };

  const handleSpin = () => {
    if (isBusy || availableSegments.length === 0) return;

    const chosen = selectWheelSegment(
      wheelSegments,
      settings.luckyWheel.removeAfterSpin
    );
    if (!chosen) return;

    const fromDeg = wheelRotationDeg;
    const duration = settings.reduceMotion ? 40 : configuredDurationMs;
    const extraSpins = computeExtraSpinsForDuration(duration);

    const chosenIdx = wheelSegments.findIndex((s) => s.id === chosen.id);
    const nextRotation = computeTargetRotationForSegment(
      chosenIdx >= 0 ? chosenIdx : 0,
      wheelSegments.length,
      fromDeg,
      extraSpins
    );

    if (settings.wheelSoundEnabled) {
      audioManager.playEffect('wheel');
    }

    const spinPayload: ActiveWheelSpin = {
      spinId: ++spinCounterRef.current,
      fromDeg,
      toDeg: nextRotation,
      startedAt: performance.now(),
      durationMs: duration,
    };

    setPendingRevealLabel(null);
    setActiveSpin(spinPayload);
    setWheelSpinning(true, nextRotation);

    const spinTimer = window.setTimeout(() => {
      setActiveSpin(null);

      if (settings.reduceMotion) {
        completeWheelSpin(chosen.id);
        return;
      }

      // Stop spinning in store and hold cleanly on the winning slice for 1.5s before opening question!
      useGameStore.setState((state) => ({
        modeProgress: {
          ...state.modeProgress,
          isWheelSpinning: false,
        },
      }));
      setPendingRevealLabel(chosen.label);
      if (settings.wheelSoundEnabled) {
        audioManager.playEffect('reveal');
      }

      const pauseTimer = window.setTimeout(() => {
        setPendingRevealLabel(null);
        completeWheelSpin(chosen.id);
      }, 1800);
      timersRef.current.push(pauseTimer);
    }, duration);

    timersRef.current.push(spinTimer);
  };

  const handlePegTick = () => {
    if (settings.wheelSoundEnabled) {
      audioManager.playEffect('tick');
    }
  };

  const sliceAngle = 360 / Math.max(1, wheelSegments.length);
  const spinDurationSec = settings.reduceMotion
    ? 0.04
    : Math.min(Math.max(0.3, configuredDurationMs / 1000), 20);
  const canUse3D = isWebGLAvailable();

  const fallback2DWheel = (
    <div className="flex flex-col items-center justify-center relative h-full w-full p-3">
      <div className="relative z-20 -mb-3 shrink-0">
        <svg width="38" height="38" viewBox="0 0 44 44">
          <polygon
            points="22,40 6,8 38,8"
            fill="#E11D48"
            stroke="#FFFFFF"
            strokeWidth="3"
          />
          <circle cx="22" cy="14" r="5" fill="#FBBF24" />
        </svg>
      </div>

      <div
        data-testid="lucky-wheel-disc"
        style={{
          transform: `rotate(${wheelRotationDeg}deg)`,
          transition: isWheelSpinning
            ? `transform ${spinDurationSec}s cubic-bezier(0.12, 0.85, 0.25, 1)`
            : 'none',
        }}
        className={`w-[min(320px,46vh)] h-[min(320px,46vh)] rounded-full shadow-lg border-4 bg-white relative ${
          pendingRevealLabel ? 'border-amber-400 ring-4 ring-amber-200' : 'border-white'
        }`}
      >
        <svg viewBox="0 0 360 360" className="w-full h-full">
          {wheelSegments.map((seg, idx) => {
            const startAngle = idx * sliceAngle;
            const endAngle = (idx + 1) * sliceAngle;
            const midAngle = startAngle + sliceAngle / 2;
            const labelPos = polarToCartesian(180, 180, 114, midAngle);
            const isDone = settings.luckyWheel.removeAfterSpin && seg.completed;

            return (
              <g key={seg.id}>
                <path
                  d={describeSlicePath(180, 180, 174, startAngle, endAngle)}
                  fill={isDone ? '#E2E8F0' : seg.color}
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                <g transform={`translate(${labelPos.x}, ${labelPos.y}) rotate(${midAngle})`}>
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isDone ? '#94A3B8' : '#0F172A'}
                    fontWeight="800"
                    fontSize={wheelSegments.length > 10 ? '10' : '12'}
                  >
                    {seg.label.length > 16 ? `${seg.label.slice(0, 15)}…` : seg.label}
                  </text>
                </g>
              </g>
            );
          })}

          <circle
            cx="180"
            cy="180"
            r="32"
            fill="#FFFFFF"
            stroke="#F59E0B"
            strokeWidth="5"
          />
          <polygon
            points="180,160 185,172 198,174 188,183 191,196 180,189 169,196 172,183 162,174 175,172"
            fill="#F59E0B"
          />
        </svg>
      </div>
    </div>
  );

  return (
    <div
      data-testid="lucky-wheel-view"
      className="flex-1 min-h-0 flex flex-col px-4 sm:px-6 py-2.5 overflow-hidden"
    >
      {/* Top Bar & Sub-mode Tabs */}
      <div className="w-full max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 pb-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <Badge variant="warning" className="text-xs sm:text-sm py-1 px-3">
            Vòng Quay May Mắn 3D
          </Badge>
          <span className="text-xs sm:text-sm font-semibold text-slate-700">
            Còn {availableSegments.length}/{wheelSegments.length} ô
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-white border border-slate-200 p-1">
          {(
            [
              { id: 'question-number', label: 'Quay số câu hỏi' },
              { id: 'topic', label: 'Quay chủ đề' },
              { id: 'reward', label: 'Quay phần thưởng' },
            ] as { id: WheelSubMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`wheel-submode-${tab.id}`}
              disabled={isBusy}
              onClick={() => handleChangeSubMode(tab.id)}
              className={`rounded-lg px-2.5 sm:px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
                settings.luckyWheel.subMode === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Wheel Studio Stage — Strictly min-h-0 & stretched inside laptop screen */}
      <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch overflow-hidden">
        {/* 3D / 2D Wheel Stage */}
        <div className="md:col-span-7 h-full min-h-0 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex items-center justify-center relative">
          {canUse3D ? (
            <Suspense fallback={fallback2DWheel}>
              <LuckyWheelScene3D
                segments={wheelSegments}
                activeSpin={activeSpin}
                restingRotationDeg={wheelRotationDeg}
                highlightWin={pendingRevealLabel !== null}
                removeAfterSpin={settings.luckyWheel.removeAfterSpin}
                season={settings.liturgicalSeason}
                reduceMotion={settings.reduceMotion}
                onPegTick={handlePegTick}
                fallback={fallback2DWheel}
              />
            </Suspense>
          ) : (
            fallback2DWheel
          )}

          {/* Live Overlay Badge directly over wheel when stopped on winning slice */}
          {pendingRevealLabel && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2 rounded-full bg-amber-500 px-4 py-1.5 text-sm font-bold text-white shadow-lg border-2 border-white whitespace-nowrap">
              <Sparkles className="w-4 h-4" />
              <span>Trúng ô: {pendingRevealLabel}</span>
            </div>
          )}
        </div>

        {/* Clean Scrollable Control Column (never overflows or clips outer viewport) */}
        <div className="md:col-span-5 h-full min-h-0 overflow-y-auto flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-0.5">
                Điều khiển vòng quay
              </p>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                {isWheelSpinning
                  ? 'Vòng quay đang quay...'
                  : pendingRevealLabel
                    ? `Đã dừng ở: ${pendingRevealLabel}`
                    : lastWheelRewardLabel
                      ? `Kết quả: ${lastWheelRewardLabel}`
                      : 'Sẵn sàng cho lượt quay mới'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {settings.luckyWheel.subMode === 'question-number' &&
                  'Vòng quay dừng lại 1.8 giây để cả lớp nhìn rõ ô trúng trước khi hiện câu hỏi.'}
                {settings.luckyWheel.subMode === 'topic' &&
                  'Kim dừng ở chủ đề nào sẽ mở một câu hỏi thuộc chủ đề đó.'}
                {settings.luckyWheel.subMode === 'reward' &&
                  'Quay phần thưởng khích lệ tinh thần cho các em.'}
              </p>
            </div>

            {pendingRevealLabel && (
              <div
                data-testid="wheel-pending-reveal-banner"
                className="rounded-xl bg-amber-50 border border-amber-300 p-2.5 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-amber-950">
                  Trúng &ldquo;{pendingRevealLabel}&rdquo; — Chuẩn bị mở câu hỏi...
                </span>
              </div>
            )}

            {lastWheelRewardLabel && !isBusy && (
              <div
                data-testid="wheel-result-banner"
                className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-emerald-950">
                    Ô vừa trúng: {lastWheelRewardLabel}
                  </span>
                </div>
                {settings.luckyWheel.subMode === 'reward' && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      openGoToRandomQuestion(
                        Math.floor(Math.random() * playableQuestions.length)
                      );
                      useGameStore.setState((st) => ({
                        modeProgress: {
                          ...st.modeProgress,
                          activeQuestionModalOpen: true,
                        },
                      }));
                    }}
                  >
                    Mở câu hỏi
                  </Button>
                )}
              </div>
            )}

            {/* Configurable Spin Duration Selector */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  Thời gian quay
                </span>
                <span
                  data-testid="wheel-duration-display"
                  className="text-xs font-bold text-blue-700 tabular-nums"
                >
                  {Math.round(configuredDurationMs / 1000)} giây
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {WHEEL_DURATION_PRESETS_MS.map((ms) => {
                  const active = configuredDurationMs === ms;
                  return (
                    <button
                      key={ms}
                      type="button"
                      disabled={isBusy}
                      data-testid={`wheel-duration-${ms}`}
                      onClick={() => handleChangeDuration(ms)}
                      className={`rounded-lg py-1 text-xs font-semibold border transition-colors disabled:opacity-50 ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {ms / 1000}s
                    </button>
                  );
                })}
              </div>

              <input
                type="range"
                min={5000}
                max={20000}
                step={1000}
                disabled={isBusy}
                value={configuredDurationMs}
                onChange={(e) => handleChangeDuration(Number(e.target.value))}
                aria-label="Điều chỉnh thời gian quay"
                className="w-full accent-blue-600 disabled:opacity-50"
              />
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <Button
              type="button"
              variant="default"
              size="lg"
              data-testid="spin-wheel-btn"
              disabled={isBusy || availableSegments.length === 0}
              onClick={handleSpin}
              className="w-full text-base font-bold"
            >
              <Play className="w-4 h-4 fill-current" />
              {isWheelSpinning
                ? `Đang quay (${Math.round(configuredDurationMs / 1000)}s)...`
                : pendingRevealLabel
                  ? 'Đang mở câu hỏi...'
                  : availableSegments.length === 0
                    ? 'Đã quay hết các ô'
                    : 'Quay ngay'}
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.luckyWheel.removeAfterSpin}
                  onChange={(e) =>
                    updateSettings({
                      luckyWheel: {
                        ...settings.luckyWheel,
                        removeAfterSpin: e.target.checked,
                      },
                    })
                  }
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Không lặp lại ô đã quay
              </label>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isBusy}
                  data-testid="reset-wheel-btn"
                  onClick={handleResetWheelSegments}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Đặt lại
                </Button>

                <Button
                  type="button"
                  variant="emerald"
                  size="sm"
                  disabled={isBusy}
                  onClick={finishGame}
                >
                  <Trophy className="w-3.5 h-3.5" />
                  Tổng kết
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Shared Question Modal */}
      <SharedQuestionModal
        contextBadge={
          lastWheelRewardLabel
            ? `Vòng Quay: ${lastWheelRewardLabel}`
            : 'Vòng Quay May Mắn'
        }
      />
    </div>
  );
};
