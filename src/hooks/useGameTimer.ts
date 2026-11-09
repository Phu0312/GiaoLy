import { useEffect, useRef } from 'react';
import { useGameStore } from '@/stores/gameStore';
import { audioManager } from '@/services/audioManager';

/**
 * Manages the single countdown interval for the active game session.
 * Uses a ref-guarded interval so re-renders never spawn duplicate timers.
 */
export function useGameTimer() {
  const isTimerRunning = useGameStore((s) => s.isTimerRunning);
  const timePerQuestion = useGameStore((s) => s.settings.timePerQuestion);
  const countdownSoundEnabled = useGameStore((s) => s.settings.countdownSoundEnabled);
  const tickTimer = useGameStore((s) => s.tickTimer);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const soundEnabledRef = useRef(countdownSoundEnabled);
  soundEnabledRef.current = countdownSoundEnabled;

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (!isTimerRunning || timePerQuestion <= 0) {
      return;
    }

    intervalRef.current = setInterval(() => {
      const { justTimedOut, remaining } = tickTimer();
      if (justTimedOut) {
        if (soundEnabledRef.current) {
          audioManager.play('timeout');
        }
      } else if (remaining > 0 && remaining <= 5 && soundEnabledRef.current) {
        audioManager.play('tick');
      }
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isTimerRunning, timePerQuestion, tickTimer]);
}
