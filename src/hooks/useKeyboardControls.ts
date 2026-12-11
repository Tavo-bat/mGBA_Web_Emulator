import { useEffect, type RefObject } from 'react';
import type { mGBAEmulator } from '@thenick775/mgba-wasm';

interface UseKeyboardControlsOptions {
  emulator: mGBAEmulator | null;
  romLoaded: boolean;
  isAnyModalOpen: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onCanvasFocused: () => void;
  onStartFastForward: () => void;
  onStopFastForward: () => void;
  onStartRewind: () => void;
  onStopRewind: () => void;
  onTogglePause: () => void;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
  onSaveState: (slot: number) => void;
  onLoadState: (slot: number) => void;
}

function isEditableElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function useKeyboardControls({
  emulator,
  romLoaded,
  isAnyModalOpen,
  canvasRef,
  onCanvasFocused,
  onStartFastForward,
  onStopFastForward,
  onStartRewind,
  onStopRewind,
  onTogglePause,
  onToggleFullscreen,
  onToggleMute,
  onSaveState,
  onLoadState,
}: UseKeyboardControlsOptions) {
  // Isolate SDL2 keyboard input inside WASM whenever a modal or text input is active
  useEffect(() => {
    if (!emulator) return;

    if (isAnyModalOpen) {
      emulator.toggleInput(false);
      return;
    }

    const handleFocusIn = (e: FocusEvent) => {
      if (isEditableElement(e.target)) {
        emulator.toggleInput(false);
      }
    };

    const handleFocusOut = () => {
      requestAnimationFrame(() => {
        if (!isEditableElement(document.activeElement)) {
          emulator.toggleInput(true);
        }
      });
    };

    if (!isEditableElement(document.activeElement)) {
      emulator.toggleInput(true);
    }

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    let focusTimer: ReturnType<typeof setTimeout> | undefined;
    if (romLoaded && !isEditableElement(document.activeElement)) {
      focusTimer = setTimeout(() => {
        canvasRef.current?.focus();
        onCanvasFocused();
      }, 50);
    }

    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      if (focusTimer) clearTimeout(focusTimer);
    };
  }, [emulator, isAnyModalOpen, romLoaded, canvasRef, onCanvasFocused]);

  // Global emulator keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnyModalOpen || isEditableElement(e.target)) return;
      if (!romLoaded || !emulator) return;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'Space' && !e.repeat) {
        onStartFastForward();
      }

      if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.repeat) {
        onStartRewind();
      }

      if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.repeat) {
        onTogglePause();
      }

      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.repeat) {
        onToggleFullscreen();
      }

      if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.repeat) {
        onToggleMute();
      }

      if (e.code === 'Digit1' && !e.repeat) onSaveState(1);
      if (e.code === 'Digit2' && !e.repeat) onSaveState(2);
      if (e.code === 'Digit3' && !e.repeat) onSaveState(3);

      if (e.code === 'F1') {
        e.preventDefault();
        onLoadState(1);
      }
      if (e.code === 'F2') {
        e.preventDefault();
        onLoadState(2);
      }
      if (e.code === 'F3') {
        e.preventDefault();
        onLoadState(3);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (isAnyModalOpen || isEditableElement(e.target)) return;
      if (!emulator) return;

      if (e.code === 'Space') {
        onStopFastForward();
      }
      if (e.key === 'r' || e.key === 'R') {
        onStopRewind();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    romLoaded,
    emulator,
    isAnyModalOpen,
    onStartFastForward,
    onStopFastForward,
    onStartRewind,
    onStopRewind,
    onTogglePause,
    onToggleFullscreen,
    onToggleMute,
    onSaveState,
    onLoadState,
  ]);
}
