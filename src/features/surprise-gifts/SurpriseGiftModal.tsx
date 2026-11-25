import React, { Suspense, useState } from 'react';
import { CheckCircle2, Eye, Gift, Sparkles, X, FastForward } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useGameStore } from '@/stores/gameStore';
import { audioManager } from '@/services/audioManager';
import { isWebGLAvailable } from '@/features/three-scene/webglUtils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { OptionKey } from '@/types/quiz';

const SurpriseGiftScene3D = React.lazy(() => import('./SurpriseGiftScene3D'));

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export const SurpriseGiftModal: React.FC = () => {
  const {
    giftBoxOpen,
    giftBoxStatus,
    currentGiftReward,
    giftBonusQuestion,
    giftBonusSelectedOption,
    giftBonusAnswerRevealed,
    settings,
    unlockGiftLid,
    claimGiftReward,
    selectGiftBonusOption,
    revealGiftBonusAnswer,
    closeGiftBox,
  } = useGameStore();

  const [skipAnimation, setSkipAnimation] = useState(false);

  if (!giftBoxOpen || !currentGiftReward) return null;

  const canUse3D = isWebGLAvailable();

  const handleOpenLid = () => {
    if (giftBoxStatus !== 'closed') return;
    setSkipAnimation(false);
    if (settings.giftSoundEnabled && settings.surpriseGift.soundEnabled) {
      audioManager.playEffect('gift');
    }
    if (
      settings.confettiEnabled &&
      settings.surpriseGift.effectEnabled &&
      !settings.reduceMotion
    ) {
      try {
        confetti({
          particleCount: 45,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {
        // Ignore canvas errors in headless environments
      }
    }
    unlockGiftLid();
  };

  const handleClaim = () => {
    if (giftBoxStatus === 'claimed') return;
    claimGiftReward();
  };

  const fallback2DGiftSvg = (
    <div className="flex items-center justify-center h-full">
      <svg width="140" height="140" viewBox="0 0 160 160">
        <path
          d="M80 38 C58 14 40 34 65 46 C42 46 56 60 80 46 Z"
          fill="#F43F5E"
        />
        <path
          d="M80 38 C102 14 120 34 95 46 C118 46 104 60 80 46 Z"
          fill="#F43F5E"
        />
        <rect
          x="26"
          y={giftBoxStatus === 'closed' ? 44 : 26}
          width="108"
          height="26"
          rx="8"
          fill="#FB7185"
          stroke="#E11D48"
          strokeWidth="3"
        />
        <rect
          x="34"
          y="70"
          width="92"
          height="70"
          rx="10"
          fill="#FFE4E6"
          stroke="#FB7185"
          strokeWidth="3"
        />
        <rect x="71" y="70" width="18" height="70" fill="#FBBF24" />
        <rect x="34" y="96" width="92" height="16" fill="#FBBF24" />
      </svg>
    </div>
  );

  return (
    <div
      data-testid="surprise-gift-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden p-5 sm:p-6 space-y-4">
        {/* Clean Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Hộp Quà Yêu Thương
              </h3>
              <p className="text-xs text-slate-500">
                Món quà khích lệ tinh thần học giáo lý của cả lớp
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeGiftBox}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title="Đóng hộp quà"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3D / 2D Gift Box Showcase Stage */}
        <div className="relative h-44 sm:h-52 w-full rounded-xl bg-slate-50 border border-slate-200 overflow-hidden">
          {canUse3D ? (
            <Suspense fallback={fallback2DGiftSvg}>
              <SurpriseGiftScene3D
                status={giftBoxStatus}
                skipAnimation={skipAnimation}
                reduceMotion={settings.reduceMotion}
                onOpenLid={handleOpenLid}
                fallback={fallback2DGiftSvg}
              />
            </Suspense>
          ) : (
            fallback2DGiftSvg
          )}

          {giftBoxStatus === 'opened' && canUse3D && !skipAnimation && !settings.reduceMotion && (
            <button
              type="button"
              onClick={() => setSkipAnimation(true)}
              className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-white/90 border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 shadow-sm"
            >
              <FastForward className="w-3 h-3" />
              Bỏ qua hiệu ứng
            </button>
          )}
        </div>

        {/* Closed State Action */}
        {giftBoxStatus === 'closed' ? (
          <div className="flex justify-center pt-1">
            <Button
              type="button"
              variant="pink"
              size="lg"
              data-testid="open-gift-lid-btn"
              onClick={handleOpenLid}
              className="font-bold px-8"
            >
              <Sparkles className="w-4 h-4" />
              Nhấn để mở Hộp Quà Bất Ngờ
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Revealed Reward Card */}
            <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-4 text-center">
              <Badge variant="warning" className="mb-1.5">
                Phần thưởng yêu thương
              </Badge>
              <h4
                data-testid="gift-reward-label"
                className="text-lg sm:text-xl font-bold text-slate-900"
              >
                {currentGiftReward.label}
              </h4>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                {currentGiftReward.description}
              </p>
            </div>

            {/* Optional Bonus Question inside Gift */}
            {currentGiftReward.isBonusQuestion && giftBonusQuestion && (
              <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Câu hỏi thưởng đặc biệt
                  </span>
                  {!giftBonusAnswerRevealed && (
                    <Button
                      type="button"
                      variant="emerald"
                      size="sm"
                      data-testid="reveal-bonus-answer-btn"
                      onClick={revealGiftBonusAnswer}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Hiện đáp án
                    </Button>
                  )}
                </div>

                <p className="text-sm sm:text-base font-bold text-slate-900">
                  {giftBonusQuestion.content}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OPTION_KEYS.map((key) => {
                    const isSelected = giftBonusSelectedOption === key;
                    const isCorrect = giftBonusQuestion.correctDisplayKey === key;

                    let cardStyle =
                      'bg-white border-slate-200 text-slate-800 hover:border-blue-400';
                    if (giftBonusAnswerRevealed) {
                      if (isCorrect) {
                        cardStyle =
                          'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500';
                      } else if (isSelected) {
                        cardStyle = 'bg-rose-50 border-rose-200 text-rose-800 opacity-75';
                      } else {
                        cardStyle = 'bg-slate-50 border-slate-200 text-slate-400 opacity-50';
                      }
                    } else if (isSelected) {
                      cardStyle =
                        'bg-blue-50 border-blue-500 text-blue-950 ring-1 ring-blue-500';
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => selectGiftBonusOption(key)}
                        className={`flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs sm:text-sm font-semibold transition ${cardStyle}`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-slate-100 font-bold text-slate-800">
                          {key}
                        </span>
                        <span className="line-clamp-2">
                          {giftBonusQuestion.options[key]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Idempotent Claim & Continue Footer */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              {giftBoxStatus !== 'claimed' ? (
                <Button
                  type="button"
                  variant="emerald"
                  data-testid="claim-gift-reward-btn"
                  onClick={handleClaim}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Xác nhận trao quà cho lớp
                </Button>
              ) : (
                <Badge
                  variant="success"
                  data-testid="gift-claimed-badge"
                  className="py-1.5 px-3 text-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Đã nhận phần thưởng!
                </Badge>
              )}

              <Button
                type="button"
                variant="outline"
                data-testid="close-gift-modal-btn"
                onClick={closeGiftBox}
              >
                Tiếp tục trò chơi
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
