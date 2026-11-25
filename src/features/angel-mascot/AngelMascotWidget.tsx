import React, { Suspense, useMemo, useState } from 'react';
import { MessageCircle, VolumeX } from 'lucide-react';
import { AngelMascotConfig, AngelMoodState } from '@/types/quiz';
import { ANGEL_MOOD_LABELS, getAngelDialogue } from './angelDialogueEngine';
import { isWebGLAvailable } from '@/features/three-scene/webglUtils';
import { LittleAngelMascot } from '@/components/FaithDecorations';

const AngelMascot3D = React.lazy(() => import('./AngelMascot3D'));

interface AngelMascotWidgetProps {
  config: AngelMascotConfig;
  mood: AngelMoodState;
  customMessage?: string | null;
  reduceMotion?: boolean;
  avoidBottomBar?: boolean;
  onToggleDialogue?: (show: boolean) => void;
}

export const AngelMascotWidget: React.FC<AngelMascotWidgetProps> = ({
  config,
  mood,
  customMessage,
  reduceMotion = false,
  avoidBottomBar = false,
  onToggleDialogue,
}) => {
  const [bubbleDismissed, setBubbleDismissed] = useState(false);
  const [dialogueSeed, setDialogueSeed] = useState(0);

  const shouldShowForFrequency = useMemo(() => {
    if (config.frequency === 'always') return true;
    return (
      mood === 'welcome' ||
      mood === 'celebrating' ||
      mood === 'encouraging' ||
      mood === 'goodbye'
    );
  }, [config.frequency, mood]);

  const message = useMemo(() => {
    if (customMessage) return customMessage;
    return getAngelDialogue(mood, dialogueSeed);
  }, [customMessage, mood, dialogueSeed]);

  if (!config.enabled || !shouldShowForFrequency) {
    return null;
  }

  const bottomClass = avoidBottomBar ? 'bottom-36' : 'bottom-20';
  const positionClasses =
    config.position === 'bottom-left'
      ? `${bottomClass} left-4 flex-row`
      : config.position === 'top-right'
        ? 'top-16 right-4 flex-row-reverse'
        : `${bottomClass} right-4 flex-row-reverse`;

  const sizePx = config.size === 'sm' ? 76 : config.size === 'lg' ? 108 : 90;
  const showBubble = config.showDialogue && !bubbleDismissed;
  const canUse3D = isWebGLAvailable();

  const fallbackSvg = (
    <LittleAngelMascot
      className="w-full h-full"
      mood={
        mood === 'celebrating' || mood === 'cheering'
          ? 'cheering'
          : mood === 'thinking'
            ? 'thinking'
            : 'happy'
      }
    />
  );

  return (
    <div
      data-testid="angel-mascot-widget"
      className={`fixed z-30 flex items-end gap-2.5 pointer-events-none select-none ${positionClasses}`}
    >
      {/* Interactive 3D / 2D Angel Mascot */}
      <button
        type="button"
        onClick={() => {
          setBubbleDismissed(false);
          setDialogueSeed((s) => s + 1);
        }}
        title="Thiên Thần Nhỏ – Nhấn để đổi lời khích lệ"
        style={{ width: sizePx, height: sizePx }}
        className="pointer-events-auto relative rounded-full focus:outline-none hover:scale-105 transition-transform"
      >
        <div className="w-full h-full">
          {canUse3D ? (
            <Suspense fallback={fallbackSvg}>
              <AngelMascot3D
                mood={mood}
                reduceMotion={reduceMotion}
                animationEnabled={config.animationEnabled}
                fallback={fallbackSvg}
              />
            </Suspense>
          ) : (
            fallbackSvg
          )}
        </div>
        <span className="sr-only">{ANGEL_MOOD_LABELS[mood]}</span>
      </button>

      {/* Clean Minimal Speech Bubble */}
      {showBubble ? (
        <div
          data-testid="angel-speech-bubble"
          className="pointer-events-auto relative max-w-[230px] sm:max-w-[260px] rounded-xl bg-white/95 backdrop-blur-md px-3.5 py-2.5 shadow-md border border-slate-200 text-slate-800"
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-bold text-blue-600">
              Thiên Thần Nhỏ
            </span>
            <button
              type="button"
              onClick={() => {
                setBubbleDismissed(true);
                onToggleDialogue?.(false);
              }}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
              title="Ẩn lời thoại"
            >
              <VolumeX className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs sm:text-sm font-medium leading-snug text-slate-700">
            {message}
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setBubbleDismissed(false);
            onToggleDialogue?.(true);
          }}
          className="pointer-events-auto mb-2 rounded-full bg-white/95 p-2 text-blue-600 shadow border border-slate-200 hover:bg-slate-50"
          title="Hiện lời thoại Thiên Thần Nhỏ"
        >
          <MessageCircle className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
