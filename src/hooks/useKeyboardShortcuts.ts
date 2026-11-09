import { useEffect } from 'react';

interface ShortcutHandlers {
  enabled: boolean;
  onToggleTimer: () => void;
  onRevealAnswer: () => void;
  onNextQuestion: () => void;
  onPrevQuestion: () => void;
  onResetTimer: () => void;
  onToggleFullscreen: () => void;
  onExitFullscreen?: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true;
  }
  if (target.isContentEditable) {
    return true;
  }
  return false;
}

/**
 * Registers Catechist keyboard shortcuts during the presentation/game screen
 * while strictly ignoring key events when typing in inputs or dialogs.
 */
export function useKeyboardShortcuts({
  enabled,
  onToggleTimer,
  onRevealAnswer,
  onNextQuestion,
  onPrevQuestion,
  onResetTimer,
  onToggleFullscreen,
  onExitFullscreen,
}: ShortcutHandlers) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Never trigger shortcuts if user is typing in an input/textarea or using modifiers
      if (isEditableElement(event.target)) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      switch (event.code) {
        case 'Space': {
          event.preventDefault();
          onToggleTimer();
          break;
        }
        case 'Enter': {
          event.preventDefault();
          onRevealAnswer();
          break;
        }
        case 'ArrowRight': {
          event.preventDefault();
          onNextQuestion();
          break;
        }
        case 'ArrowLeft': {
          event.preventDefault();
          onPrevQuestion();
          break;
        }
        case 'KeyR': {
          event.preventDefault();
          onResetTimer();
          break;
        }
        case 'KeyF': {
          event.preventDefault();
          onToggleFullscreen();
          break;
        }
        case 'Escape': {
          if (onExitFullscreen) {
            onExitFullscreen();
          }
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    enabled,
    onToggleTimer,
    onRevealAnswer,
    onNextQuestion,
    onPrevQuestion,
    onResetTimer,
    onToggleFullscreen,
    onExitFullscreen,
  ]);
}
