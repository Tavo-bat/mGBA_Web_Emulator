import { useState, useCallback, useEffect } from 'react';
import type { mGBAEmulator } from '@thenick775/mgba-wasm';
import type { ColorFilter } from '../types/emulator';
import type { DirectionPadMode } from '../components/TouchDirectionPad';

interface UseDisplayAudioOptions {
  emulator: mGBAEmulator | null;
  romLoaded: boolean;
  showStatus: (message: string, durationMs?: number) => void;
}

export function useDisplayAudio({
  emulator,
  romLoaded,
  showStatus,
}: UseDisplayAudioOptions) {
  const [volume, setVolumeState] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [speed, setSpeedState] = useState(1);
  const [isTurboActive, setIsTurboActive] = useState(false);
  const [isRewinding, setIsRewinding] = useState(false);
  const [useCrt, setUseCrt] = useState(true);
  const [useLcdGrid, setUseLcdGrid] = useState(false);
  const [colorFilter, setColorFilter] = useState<ColorFilter>('none');
  const [fpsCounter, setFpsCounter] = useState(false);

  const isHapticSupported =
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  const [hapticEnabled, setHapticEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('mgba_haptic_enabled');
    if (saved !== null) return saved === 'true';
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  });

  const [directionPadMode, setDirectionPadMode] = useState<DirectionPadMode>(() => {
    if (typeof window === 'undefined') return 'joystick';
    return localStorage.getItem('mgba_direction_pad_mode') === 'dpad' ? 'dpad' : 'joystick';
  });

  const [touchControlsOpacity, setTouchControlsOpacityState] = useState<number>(() => {
    if (typeof window === 'undefined') return 0.78;
    const raw = Number(localStorage.getItem('mgba_touch_opacity'));
    if (!Number.isNaN(raw) && raw >= 0.3 && raw <= 1) return raw;
    return 0.78;
  });

  const [autoHideTouchOnGamepad, setAutoHideTouchOnGamepad] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('mgba_auto_hide_touch_gamepad');
    return saved === null ? true : saved === 'true';
  });

  // Sync volume when emulator becomes ready
  useEffect(() => {
    if (!emulator) return;
    emulator.setVolume(isMuted ? 0 : volume / 100);
  }, [emulator, volume, isMuted]);

  const changeTouchControlsOpacity = useCallback((nextOpacity: number) => {
    const clamped = Math.max(0.3, Math.min(1, Math.round(nextOpacity * 100) / 100));
    setTouchControlsOpacityState(clamped);
    try {
      localStorage.setItem('mgba_touch_opacity', String(clamped));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleAutoHideTouchOnGamepad = useCallback(() => {
    setAutoHideTouchOnGamepad((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('mgba_auto_hide_touch_gamepad', String(next));
      } catch {
        // Ignore storage errors
      }
      showStatus(
        next
          ? 'Controles táctiles se ocultarán automáticamente con mando físico.'
          : 'Los controles táctiles permanecerán visibles aunque conectes un mando.',
        2600
      );
      return next;
    });
  }, [showStatus]);

  const triggerHaptic = useCallback(
    (durationMs = 12) => {
      if (!hapticEnabled || !isHapticSupported) return;
      try {
        navigator.vibrate(durationMs);
      } catch {
        // Ignore vibrate rejections on restricted browsers
      }
    },
    [hapticEnabled, isHapticSupported]
  );

  const toggleHaptic = useCallback(() => {
    setHapticEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('mgba_haptic_enabled', String(next));
      } catch {
        // Ignore storage errors
      }
      if (next && isHapticSupported) {
        try {
          navigator.vibrate(18);
        } catch {
          // Ignore
        }
      }
      showStatus(next ? 'Vibración háptica activada.' : 'Vibración háptica desactivada.', 2000);
      return next;
    });
  }, [isHapticSupported, showStatus]);

  const toggleDirectionPadMode = useCallback(() => {
    setDirectionPadMode((prev) => {
      const next: DirectionPadMode = prev === 'joystick' ? 'dpad' : 'joystick';
      try {
        localStorage.setItem('mgba_direction_pad_mode', next);
      } catch {
        // Ignore storage errors
      }
      showStatus(
        next === 'joystick'
          ? 'Control direccional: Joystick táctil'
          : 'Control direccional: Cruceta deslizable',
        2200
      );
      return next;
    });
  }, [showStatus]);

  const changeVolume = useCallback(
    (nextVolume: number) => {
      setVolumeState(nextVolume);
      if (isMuted) setIsMuted(false);
      if (emulator) {
        emulator.setVolume(nextVolume / 100);
      }
    },
    [emulator, isMuted]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (emulator) {
        emulator.setVolume(next ? 0 : volume / 100);
      }
      showStatus(next ? 'Audio silenciado.' : `Audio activado (${volume}%).`, 1800);
      return next;
    });
  }, [emulator, volume, showStatus]);

  const changeSpeed = useCallback(
    (targetSpeed: number) => {
      setSpeedState(targetSpeed);
      if (emulator) {
        emulator.setFastForwardMultiplier(targetSpeed);
        showStatus(`Velocidad: ${targetSpeed}x`, 1800);
      }
    },
    [emulator, showStatus]
  );

  const startRewind = useCallback(() => {
    if (!emulator || !romLoaded) return;
    emulator.toggleRewind(true);
    setIsRewinding(true);
  }, [emulator, romLoaded]);

  const stopRewind = useCallback(() => {
    if (!emulator || !romLoaded) return;
    emulator.toggleRewind(false);
    setIsRewinding(false);
  }, [emulator, romLoaded]);

  const startFastForward = useCallback(() => {
    if (!emulator || !romLoaded) return;
    const boostSpeed = speed < 2.5 ? 2.5 : 3;
    emulator.setFastForwardMultiplier(boostSpeed);
    setIsTurboActive(true);
  }, [emulator, romLoaded, speed]);

  const stopFastForward = useCallback(() => {
    if (!emulator || !romLoaded) return;
    emulator.setFastForwardMultiplier(speed);
    setIsTurboActive(false);
  }, [emulator, romLoaded, speed]);

  const cancelActiveHolds = useCallback(() => {
    if (!emulator) return;
    if (isRewinding) {
      emulator.toggleRewind(false);
      setIsRewinding(false);
    }
    if (isTurboActive) {
      emulator.setFastForwardMultiplier(speed);
      setIsTurboActive(false);
    }
  }, [emulator, isRewinding, isTurboActive, speed]);

  const toggleFps = useCallback(() => {
    setFpsCounter((prev) => {
      const next = !prev;
      if (emulator) {
        emulator.setCoreSettings({ showFpsCounter: next });
      }
      return next;
    });
  }, [emulator]);

  const getFilterStyle = useCallback(() => {
    switch (colorFilter) {
      case 'gb-green':
        return 'contrast-[1.25] saturate-[1.6] hue-rotate-[50deg] sepia brightness-[0.85]';
      case 'grayscale':
        return 'grayscale contrast-[1.2] brightness-[1.05]';
      case 'warm':
        return 'sepia-[0.35] contrast-[1.05] saturate-[1.1]';
      default:
        return '';
    }
  }, [colorFilter]);

  return {
    volume,
    isMuted,
    speed,
    isTurboActive,
    isRewinding,
    useCrt,
    setUseCrt,
    useLcdGrid,
    setUseLcdGrid,
    colorFilter,
    setColorFilter,
    fpsCounter,
    hapticEnabled,
    isHapticSupported,
    directionPadMode,
    touchControlsOpacity,
    autoHideTouchOnGamepad,
    triggerHaptic,
    toggleHaptic,
    toggleDirectionPadMode,
    changeTouchControlsOpacity,
    toggleAutoHideTouchOnGamepad,
    changeVolume,
    toggleMute,
    changeSpeed,
    startRewind,
    stopRewind,
    startFastForward,
    stopFastForward,
    cancelActiveHolds,
    toggleFps,
    getFilterStyle,
  };
}
