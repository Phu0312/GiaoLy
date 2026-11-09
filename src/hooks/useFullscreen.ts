import { useState, useEffect, useCallback } from 'react';

export interface FullscreenControls {
  isFullscreen: boolean;
  fullscreenError: string | null;
  enterFullscreen: () => Promise<boolean>;
  exitFullscreen: () => Promise<void>;
  toggleFullscreen: () => Promise<void>;
  clearError: () => void;
}

/**
 * Safely manages Fullscreen API with fallback notifications when the browser
 * blocks automatic fullscreen or lacks Fullscreen API permissions.
 */
export function useFullscreen(): FullscreenControls {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    return typeof document !== 'undefined' && Boolean(document.fullscreenElement);
  });
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const enterFullscreen = useCallback(async (): Promise<boolean> => {
    setFullscreenError(null);
    try {
      if (typeof document === 'undefined' || !document.documentElement.requestFullscreen) {
        setFullscreenError(
          'Trình duyệt hiện tại không hỗ trợ chế độ toàn màn hình tự động. Giáo lý viên có thể nhấn phím F11.'
        );
        return false;
      }
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      setIsFullscreen(true);
      return true;
    } catch {
      setFullscreenError(
        'Trình duyệt cần thao tác bấm trực tiếp để bật Toàn màn hình. Hãy bấm nút "Toàn màn hình (F)" trên thanh điều khiển.'
      );
      return false;
    }
  }, []);

  const exitFullscreen = useCallback(async (): Promise<void> => {
    setFullscreenError(null);
    try {
      if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
      setIsFullscreen(false);
    } catch {
      // Ignore errors when exiting fullscreen
    }
  }, []);

  const toggleFullscreen = useCallback(async (): Promise<void> => {
    if (document.fullscreenElement) {
      await exitFullscreen();
    } else {
      await enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen]);

  const clearError = useCallback(() => setFullscreenError(null), []);

  return {
    isFullscreen,
    fullscreenError,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
    clearError,
  };
}
