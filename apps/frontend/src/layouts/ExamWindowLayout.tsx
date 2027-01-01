import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';

interface ExamWindowLayoutProps {
  children: ReactNode;
}

interface KeyboardLockNavigator extends Navigator {
  keyboard?: {
    lock?: (keyCodes?: string[]) => Promise<void>;
    unlock?: () => void;
  };
}

/**
 * Standalone distraction-free exam window layout:
 * - No sidebar or global navigation links
 * - Blocks mouse scrollwheel events so scrolling is only possible
 *   by clicking and dragging the scrollbar.
 * - Disables text selection, copying, right-click context menu, and page keyboard input.
 * - Requests Fullscreen mode + Keyboard Lock API (Chrome/Edge) when supported.
 * - Detects tab switching / minimizing / fullscreen exit / losing focus and shows a warning modal.
 */
export function ExamWindowLayout({ children }: ExamWindowLayoutProps) {
  const [showTabWarning, setShowTabWarning] = useState(false);

  const lockExamEnvironment = useCallback(async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Browser may require a user gesture before entering fullscreen
    }

    try {
      const nav = navigator as KeyboardLockNavigator;
      if (nav.keyboard?.lock) {
        await nav.keyboard.lock();
      }
    } catch {
      // Keyboard Lock API is only supported in Chromium browsers during fullscreen
    }
  }, []);

  useEffect(() => {
    void lockExamEnvironment();

    const blockWheelScroll = (event: WheelEvent) => {
      event.preventDefault();
    };

    const blockEvent = (event: Event) => {
      event.preventDefault();
    };

    const blockKeyboard = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setShowTabWarning(true);
      }
    };

    const handleWindowBlur = () => {
      setShowTabWarning(true);
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setShowTabWarning(true);
      }
    };

    window.addEventListener('wheel', blockWheelScroll, { passive: false });
    document.addEventListener('keydown', blockKeyboard, true);
    document.addEventListener('keypress', blockKeyboard, true);
    document.addEventListener('keyup', blockKeyboard, true);
    document.addEventListener('selectstart', blockEvent);
    document.addEventListener('copy', blockEvent);
    document.addEventListener('cut', blockEvent);
    document.addEventListener('contextmenu', blockEvent);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('wheel', blockWheelScroll);
      document.removeEventListener('keydown', blockKeyboard, true);
      document.removeEventListener('keypress', blockKeyboard, true);
      document.removeEventListener('keyup', blockKeyboard, true);
      document.removeEventListener('selectstart', blockEvent);
      document.removeEventListener('copy', blockEvent);
      document.removeEventListener('cut', blockEvent);
      document.removeEventListener('contextmenu', blockEvent);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('blur', handleWindowBlur);

      const nav = navigator as KeyboardLockNavigator;
      nav.keyboard?.unlock?.();
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => { });
      }
    };
  }, [lockExamEnvironment]);

  const handleReturnToExam = () => {
    setShowTabWarning(false);
    void lockExamEnvironment();
  };

  return (
    <div className="min-h-screen select-none bg-slate-50 text-slate-900 overflow-y-scroll">
      {children}

      {showTabWarning ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tab-warning-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-xl border border-amber-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <Icon name="warning" size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="tab-warning-title"
                  className="text-base font-semibold text-slate-900"
                >
                  Exiting Full Screen Lock
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Please stay in fullscreen mode to continue your exam. Exiting fullscreen,
                  switching tabs, or minimizing the window is not allowed during the real exam.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <Button
                type="button"
                variant="primary"
                onClick={handleReturnToExam}
              >
                OK, Return to Exam
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
