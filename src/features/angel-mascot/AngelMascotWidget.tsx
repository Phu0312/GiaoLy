import React, { useMemo, useState } from 'react';
import { MessageCircle, VolumeX } from 'lucide-react';
import { AngelMascotConfig, AngelMoodState } from '@/types/quiz';
import { ANGEL_MOOD_LABELS, getAngelDialogue } from './angelDialogueEngine';
import { LittleAngelMascot } from '@/components/FaithDecorations';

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

  const sizePx = config.size === 'sm' ? 74 : config.size === 'lg' ? 104 : 88;
  const showBubble = config.showDialogue && !bubbleDismissed;

  const angelSvg = (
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
      className={`fixed z-20 hidden 2xl:flex items-end gap-2.5 pointer-events-none select-none ${positionClasses}`}
    >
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
        <div className="w-full h-full">{angelSvg}</div>
        <span className="sr-only">{ANGEL_MOOD_LABELS[mood]}</span>
      </button>

      {showBubble ? (
        <div
          data-testid="angel-speech-bubble"
          className="pointer-events-auto relative max-w-[220px] rounded-2xl bg-[#FFFCF7]/95 backdrop-blur-md px-3.5 py-2.5 shadow-storybook border border-[#DECAB0] text-[#3D2C1E]"
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-serif text-[11px] font-bold text-[#9A7438]">
              Thiên Thần Nhỏ
            </span>
            <button
              type="button"
              onClick={() => {
                setBubbleDismissed(true);
                onToggleDialogue?.(false);
              }}
              className="text-[#9A8573] hover:text-[#3D2C1E] p-0.5 rounded"
              title="Ẩn lời thoại"
            >
              <VolumeX className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs font-medium leading-snug text-[#5B4636]">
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
          className="pointer-events-auto mb-2 rounded-full bg-[#FFFCF7] p-2 text-[#9A7438] shadow-storybook border border-[#DECAB0] hover:bg-[#F5E9D5]"
          title="Hiện lời thoại Thiên Thần Nhỏ"
        >
          <MessageCircle className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
