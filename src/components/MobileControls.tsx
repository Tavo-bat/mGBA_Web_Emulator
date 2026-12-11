import React from 'react';
import { Rewind, FastForward } from 'lucide-react';
import {
  TouchDirectionPad,
  type DirectionKey,
  type DirectionPadMode,
} from './TouchDirectionPad';
import type { PointerButtonBindings } from '../types/emulator';

interface MobileControlsProps {
  layout: 'landscape-fullscreen' | 'portrait';
  isFullscreen: boolean;
  directionPadMode: DirectionPadMode;
  isRewinding: boolean;
  isTurboActive: boolean;
  onDirectionPress: (dir: DirectionKey) => void;
  onDirectionUnpress: (dir: DirectionKey) => void;
  onHaptic: () => void;
  bindTouch: (name: string) => PointerButtonBindings;
  bindTurboTouch: (name: string) => PointerButtonBindings;
  bindRewindPointer: PointerButtonBindings;
  bindFastForwardPointer: PointerButtonBindings;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  layout,
  isFullscreen,
  directionPadMode,
  isRewinding,
  isTurboActive,
  onDirectionPress,
  onDirectionUnpress,
  onHaptic,
  bindTouch,
  bindTurboTouch,
  bindRewindPointer,
  bindFastForwardPointer,
}) => {
  // Modo horizontal en pantalla completa (3 columnas tipo consola portátil)
  if (layout === 'landscape-fullscreen') {
    return (
      <>
        {/* Columna Izquierda: L + Joystick/Cruceta + Select */}
        <div className="order-1 w-[144px] sm:w-[164px] shrink-0 h-full flex flex-col items-center justify-between py-2 px-1 touch-none select-none">
          <button
            type="button"
            className="w-full min-h-[40px] py-2 bg-gray-800/90 active:bg-purple-600 border border-gray-700/70 text-xs font-bold text-gray-200 rounded-xl active:scale-95 transition-transform select-none touch-none shadow"
            {...bindTouch('L')}
          >
            L
          </button>

          <TouchDirectionPad
            mode={directionPadMode}
            onPress={onDirectionPress}
            onUnpress={onDirectionUnpress}
            onHaptic={onHaptic}
            sizeClassName="w-[128px] h-[128px] sm:w-[140px] sm:h-[140px]"
          />

          <div className="flex flex-col items-center">
            <button
              type="button"
              aria-label="Select"
              className="w-16 h-6 bg-gray-800 active:bg-purple-600 border-2 border-gray-950 rounded-full shadow active:scale-90 select-none touch-none"
              {...bindTouch('Select')}
            />
            <span className="text-[9px] font-bold text-gray-400 mt-1 tracking-wider select-none">
              Select
            </span>
          </div>
        </div>

        {/* Columna Derecha: R + Turbo/A/B + Start */}
        <div className="order-3 w-[144px] sm:w-[164px] shrink-0 h-full flex flex-col items-center justify-between py-2 px-1 touch-none select-none">
          <button
            type="button"
            className="w-full min-h-[40px] py-2 bg-gray-800/90 active:bg-purple-600 border border-gray-700/70 text-xs font-bold text-gray-200 rounded-xl active:scale-95 transition-transform select-none touch-none shadow"
            {...bindTouch('R')}
          >
            R
          </button>

          <div className="flex flex-col items-center gap-3 w-full">
            <div className="flex items-center justify-center gap-2 w-full">
              <button
                type="button"
                className="flex-1 py-1.5 bg-pink-950/90 active:bg-pink-600 border border-pink-700/70 text-pink-200 text-[10px] font-mono font-bold rounded-lg active:scale-95 select-none touch-none"
                {...bindTurboTouch('B')}
              >
                Turbo B
              </button>
              <button
                type="button"
                className="flex-1 py-1.5 bg-purple-950/90 active:bg-purple-600 border border-purple-700/70 text-purple-200 text-[10px] font-mono font-bold rounded-lg active:scale-95 select-none touch-none"
                {...bindTurboTouch('A')}
              >
                Turbo A
              </button>
            </div>

            <div className="flex items-start justify-center gap-3">
              <div className="flex flex-col items-center mt-4">
                <button
                  type="button"
                  className="w-12 h-12 sm:w-14 sm:h-14 bg-pink-700 active:bg-pink-500 border-[3px] border-gray-900 rounded-full shadow-lg flex items-center justify-center font-bold text-base text-white active:scale-90 transition-transform select-none touch-none"
                  {...bindTouch('B')}
                >
                  B
                </button>
                <span className="text-[8px] text-gray-400 font-mono tracking-wider mt-1 select-none">
                  Atrás
                </span>
              </div>
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  className="w-12 h-12 sm:w-14 sm:h-14 bg-purple-600 active:bg-purple-400 border-[3px] border-gray-900 rounded-full shadow-lg flex items-center justify-center font-bold text-base text-white active:scale-90 transition-transform select-none touch-none"
                  {...bindTouch('A')}
                >
                  A
                </button>
                <span className="text-[8px] text-gray-400 font-mono tracking-wider mt-1 select-none">
                  Acción
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center">
            <button
              type="button"
              aria-label="Start"
              className="w-16 h-6 bg-gray-800 active:bg-purple-600 border-2 border-gray-950 rounded-full shadow active:scale-90 select-none touch-none"
              {...bindTouch('Start')}
            />
            <span className="text-[9px] font-bold text-gray-400 mt-1 tracking-wider select-none">
              Start
            </span>
          </div>
        </div>
      </>
    );
  }

  // Modo vertical (móvil retrato 100dvh, pantalla completa retrato, o escritorio con táctil activado)
  return (
    <div
      className={`w-full max-w-md rounded-2xl border border-gray-800/70 shadow-xl touch-none select-none flex flex-col justify-between ${
        isFullscreen
          ? 'flex-1 bg-gray-900/55 p-3.5 sm:p-4 max-h-[340px] my-auto'
          : 'flex-1 md:flex-none bg-gray-900/40 p-3 sm:p-4 min-h-[224px] max-h-[320px]'
      }`}
    >
      {/* Fila superior: L, Rebobinar, Acelerar, R */}
      <div className="flex justify-between items-center gap-1.5 mb-2.5">
        <button
          type="button"
          className="min-w-[48px] min-h-[38px] px-3.5 py-2 bg-gray-800 active:bg-purple-600 border border-gray-700/60 hover:bg-gray-700 text-xs font-bold text-gray-200 rounded-xl active:scale-95 transition-transform select-none touch-none shadow"
          {...bindTouch('L')}
        >
          L
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            {...bindRewindPointer}
            className={`min-h-[36px] px-2.5 py-1.5 rounded-xl text-[10px] font-mono flex items-center gap-1 font-bold select-none touch-none transition-colors ${
              isRewinding
                ? 'bg-amber-600 text-white'
                : 'bg-gray-800 text-amber-300 border border-gray-700/70'
            }`}
            title="Mantén presionado para rebobinar"
          >
            <Rewind size={12} /> Rebobinar
          </button>
          <button
            type="button"
            {...bindFastForwardPointer}
            className={`min-h-[36px] px-2.5 py-1.5 rounded-xl text-[10px] font-mono flex items-center gap-1 font-bold select-none touch-none transition-colors ${
              isTurboActive
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 text-purple-300 border border-gray-700/70'
            }`}
            title="Mantén presionado para acelerar"
          >
            <FastForward size={12} /> Acelerar
          </button>
        </div>

        <button
          type="button"
          className="min-w-[48px] min-h-[38px] px-3.5 py-2 bg-gray-800 active:bg-purple-600 border border-gray-700/60 hover:bg-gray-700 text-xs font-bold text-gray-200 rounded-xl active:scale-95 transition-transform select-none touch-none shadow"
          {...bindTouch('R')}
        >
          R
        </button>
      </div>

      {/* Zona central: Joystick/Cruceta + Turbo/B/A */}
      <div className="flex justify-between items-center w-full px-1 sm:px-2 gap-3 my-auto">
        <TouchDirectionPad
          mode={directionPadMode}
          onPress={onDirectionPress}
          onUnpress={onDirectionUnpress}
          onHaptic={onHaptic}
          sizeClassName="w-[128px] h-[128px] sm:w-[144px] sm:h-[144px]"
        />

        <div className="flex flex-col items-end gap-2.5 shrink-0">
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              className="px-2.5 py-1.5 bg-pink-950/85 active:bg-pink-600 border border-pink-700/60 text-pink-200 text-[10px] font-mono font-bold rounded-lg active:scale-95 select-none touch-none shadow-sm"
              {...bindTurboTouch('B')}
            >
              Turbo B
            </button>
            <button
              type="button"
              className="px-2.5 py-1.5 bg-purple-950/85 active:bg-purple-600 border border-purple-700/60 text-purple-200 text-[10px] font-mono font-bold rounded-lg active:scale-95 select-none touch-none shadow-sm"
              {...bindTurboTouch('A')}
            >
              Turbo A
            </button>
          </div>

          <div className="flex items-start gap-3.5 pr-1">
            <div className="flex flex-col items-center mt-4">
              <button
                type="button"
                className="w-[52px] h-[52px] sm:w-14 sm:h-14 bg-pink-700 active:bg-pink-500 border-[3px] border-gray-900 rounded-full shadow-lg flex items-center justify-center font-bold text-base text-white active:scale-90 transition-transform select-none touch-none"
                {...bindTouch('B')}
              >
                B
              </button>
              <span className="text-[9px] text-gray-400 font-mono mt-1 select-none">Atrás</span>
            </div>
            <div className="flex flex-col items-center">
              <button
                type="button"
                className="w-[52px] h-[52px] sm:w-14 sm:h-14 bg-purple-600 active:bg-purple-400 border-[3px] border-gray-900 rounded-full shadow-lg flex items-center justify-center font-bold text-base text-white active:scale-90 transition-transform select-none touch-none"
                {...bindTouch('A')}
              >
                A
              </button>
              <span className="text-[9px] text-gray-400 font-mono mt-1 select-none">Acción</span>
            </div>
          </div>
        </div>
      </div>

      {/* Fila inferior: Select & Start */}
      <div className="flex justify-center gap-10 mt-2 pt-2 border-t border-gray-800/50">
        <div className="flex flex-col items-center">
          <button
            type="button"
            aria-label="Select"
            className="w-14 sm:w-16 h-5 bg-gray-800 active:bg-purple-600 border-2 border-gray-950 rounded-full shadow active:scale-90 select-none touch-none"
            {...bindTouch('Select')}
          />
          <span className="text-[9px] font-bold text-gray-400 mt-1 tracking-wider select-none">
            Select
          </span>
        </div>
        <div className="flex flex-col items-center">
          <button
            type="button"
            aria-label="Start"
            className="w-14 sm:w-16 h-5 bg-gray-800 active:bg-purple-600 border-2 border-gray-950 rounded-full shadow active:scale-90 select-none touch-none"
            {...bindTouch('Start')}
          />
          <span className="text-[9px] font-bold text-gray-400 mt-1 tracking-wider select-none">
            Start
          </span>
        </div>
      </div>
    </div>
  );
};
