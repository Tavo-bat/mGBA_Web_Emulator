import { useState, useEffect } from 'react';
import type { mGBAEmulator } from '@thenick775/mgba-wasm';

interface UseGamepadOptions {
  emulator: mGBAEmulator | null;
  romLoaded: boolean;
  isPaused: boolean;
  isAnyModalOpen: boolean;
  showStatus: (message: string, durationMs?: number) => void;
}

const GAMEPAD_BUTTONS = [
  'Up',
  'Down',
  'Left',
  'Right',
  'A',
  'B',
  'L',
  'R',
  'Select',
  'Start',
] as const;

type GamepadButtonName = (typeof GAMEPAD_BUTTONS)[number];

export function useGamepad({
  emulator,
  romLoaded,
  isPaused,
  isAnyModalOpen,
  showStatus,
}: UseGamepadOptions) {
  const [gamepadConnected, setGamepadConnected] = useState<string | null>(null);

  // Detect gamepad connect / disconnect
  useEffect(() => {
    const handleGamepadConnected = (e: GamepadEvent) => {
      const name = e.gamepad.id || 'Mando físico';
      setGamepadConnected(name);
      showStatus(`Mando conectado: ${name.slice(0, 28)}`, 3500);
    };

    const handleGamepadDisconnected = () => {
      setGamepadConnected(null);
      showStatus('Mando desconectado.', 2500);
    };

    window.addEventListener('gamepadconnected', handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', handleGamepadDisconnected);

    if (navigator.getGamepads) {
      const gp = navigator.getGamepads();
      for (let i = 0; i < gp.length; i++) {
        if (gp[i]) {
          setGamepadConnected(gp[i]!.id);
          break;
        }
      }
    }

    return () => {
      window.removeEventListener('gamepadconnected', handleGamepadConnected);
      window.removeEventListener('gamepaddisconnected', handleGamepadDisconnected);
    };
  }, [showStatus]);

  // Poll Gamepad API via requestAnimationFrame
  useEffect(() => {
    if (!emulator || !romLoaded) return;

    let animationFrameId = 0;
    const prevButtonState: Record<GamepadButtonName, boolean> = {
      Up: false,
      Down: false,
      Left: false,
      Right: false,
      A: false,
      B: false,
      L: false,
      R: false,
      Select: false,
      Start: false,
    };

    const releaseAllPressed = () => {
      for (const btn of GAMEPAD_BUTTONS) {
        if (prevButtonState[btn]) {
          emulator.buttonUnpress(btn);
          prevButtonState[btn] = false;
        }
      }
    };

    const updateGamepad = () => {
      if (isPaused || isAnyModalOpen) {
        releaseAllPressed();
        animationFrameId = requestAnimationFrame(updateGamepad);
        return;
      }

      const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      let activeGamepad: Gamepad | null = null;

      for (let i = 0; i < gamepads.length; i++) {
        if (gamepads[i]) {
          activeGamepad = gamepads[i];
          break;
        }
      }

      if (activeGamepad) {
        const currentButtonState: Record<GamepadButtonName, boolean> = {
          Up: false,
          Down: false,
          Left: false,
          Right: false,
          A: false,
          B: false,
          L: false,
          R: false,
          Select: false,
          Start: false,
        };

        const buttons = activeGamepad.buttons;
        if (buttons) {
          if (buttons[0]?.pressed || buttons[2]?.pressed) currentButtonState.B = true;
          if (buttons[1]?.pressed || buttons[3]?.pressed) currentButtonState.A = true;
          if (buttons[4]?.pressed) currentButtonState.L = true;
          if (buttons[5]?.pressed) currentButtonState.R = true;
          if (buttons[8]?.pressed) currentButtonState.Select = true;
          if (buttons[9]?.pressed) currentButtonState.Start = true;
          if (buttons[12]?.pressed) currentButtonState.Up = true;
          if (buttons[13]?.pressed) currentButtonState.Down = true;
          if (buttons[14]?.pressed) currentButtonState.Left = true;
          if (buttons[15]?.pressed) currentButtonState.Right = true;
        }

        const axes = activeGamepad.axes;
        if (axes && axes.length >= 2) {
          const axisX = axes[0];
          const axisY = axes[1];
          if (axisX < -0.4) currentButtonState.Left = true;
          if (axisX > 0.4) currentButtonState.Right = true;
          if (axisY < -0.4) currentButtonState.Up = true;
          if (axisY > 0.4) currentButtonState.Down = true;
        }

        for (const btn of GAMEPAD_BUTTONS) {
          const isPressed = currentButtonState[btn];
          if (isPressed !== prevButtonState[btn]) {
            if (isPressed) {
              emulator.buttonPress(btn);
            } else {
              emulator.buttonUnpress(btn);
            }
            prevButtonState[btn] = isPressed;
          }
        }
      }

      animationFrameId = requestAnimationFrame(updateGamepad);
    };

    animationFrameId = requestAnimationFrame(updateGamepad);
    return () => {
      cancelAnimationFrame(animationFrameId);
      releaseAllPressed();
    };
  }, [emulator, romLoaded, isPaused, isAnyModalOpen]);

  return { gamepadConnected };
}
