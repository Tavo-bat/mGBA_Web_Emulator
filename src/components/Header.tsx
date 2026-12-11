import React from 'react';
import {
  Gamepad2,
  Power,
  FolderOpen,
  Wand2,
  HelpCircle,
  AlertTriangle,
} from 'lucide-react';
import type { IsolationState } from '../types/emulator';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  isolationState: IsolationState;
  emulatorReady: boolean;
  romLoaded: boolean;
  romName: string;
  statusMessage: string;
  activeCheatsCount: number;
  gamepadConnected: string | null;
  gamepadShortName: string | null;
  onInitEmulator: () => void;
  onOpenRomPicker: () => void;
  onOpenCheats: () => void;
  onOpenShortcuts: () => void;
  onPwaModalChange: (open: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({
  isolationState,
  emulatorReady,
  romLoaded,
  romName,
  statusMessage,
  activeCheatsCount,
  gamepadConnected,
  gamepadShortName,
  onInitEmulator,
  onOpenRomPicker,
  onOpenCheats,
  onOpenShortcuts,
  onPwaModalChange,
}) => {
  const isIsolated = isolationState === 'isolated';

  return (
    <header className="w-full max-w-6xl flex flex-wrap items-center justify-between gap-2 sm:gap-3 py-1.5 sm:py-2.5 border-b border-gray-800/60 shrink-0 z-10">
      {/* Marca */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="p-1.5 sm:p-2 bg-gradient-to-tr from-purple-600 to-pink-600 rounded-xl shadow-md shadow-purple-950/40 shrink-0">
          <Gamepad2 className="text-white w-5 h-5 sm:w-5 sm:h-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base sm:text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-400 to-amber-300 tracking-tight whitespace-nowrap">
            mGBA Web
          </h1>
          <p className="text-[11px] text-gray-400 truncate max-w-[175px] sm:max-w-[260px]">
            {!isIsolated ? (
              <span className="text-amber-400 inline-flex items-center gap-1 font-medium">
                <AlertTriangle size={11} className="shrink-0" />
                Requiere pestaña aislada
              </span>
            ) : statusMessage ? (
              <span className="text-amber-300 font-medium">{statusMessage}</span>
            ) : romLoaded ? (
              <span className="text-gray-300">{romName}</span>
            ) : emulatorReady ? (
              <span>Consola lista</span>
            ) : (
              <span>Iniciando núcleo...</span>
            )}
          </p>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
        {gamepadShortName && isIsolated && (
          <span
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-emerald-950/70 border border-emerald-500/35 text-[11px] font-mono text-emerald-300 max-w-[130px] sm:max-w-[160px] truncate"
            title={`Mando físico conectado: ${gamepadConnected ?? gamepadShortName}`}
          >
            <Gamepad2 size={13} className="text-emerald-400 shrink-0" />
            <span className="truncate">{gamepadShortName}</span>
          </span>
        )}

        {isIsolated && !emulatorReady && (
          <button
            type="button"
            onClick={onInitEmulator}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
          >
            <Power size={14} />
            <span>Encender</span>
          </button>
        )}

        {isIsolated && (
          <button
            type="button"
            onClick={onOpenRomPicker}
            className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm shadow-purple-950/40 whitespace-nowrap shrink-0 active:scale-95"
            title="Seleccionar archivo ROM (.gba, .gbc, .gb, .zip)"
          >
            <FolderOpen size={14} />
            <span>{romLoaded ? 'Cambiar ROM' : 'Cargar ROM'}</span>
          </button>
        )}

        {isIsolated && (
          <button
            type="button"
            onClick={onOpenCheats}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl border transition-colors text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
              romLoaded && activeCheatsCount > 0
                ? 'bg-purple-950/60 hover:bg-purple-900/60 border-purple-500/60 text-purple-200'
                : 'bg-gray-900/70 hover:bg-gray-800 border-gray-800 text-purple-300 hover:text-white'
            }`}
            title="Gestionar trucos (Cheats)"
          >
            <Wand2 size={14} className="text-purple-400" />
            <span>Cheats</span>
            {romLoaded && activeCheatsCount > 0 && (
              <span className="text-[10px] font-mono font-bold text-purple-200 tabular-nums">
                ({activeCheatsCount})
              </span>
            )}
          </button>
        )}

        <PWAInstallButton onModalVisibilityChange={onPwaModalChange} />

        <button
          type="button"
          onClick={onOpenShortcuts}
          className="p-2 sm:px-2.5 sm:py-1.5 rounded-xl bg-gray-900/70 hover:bg-gray-800 text-gray-400 hover:text-white border border-gray-800 transition-colors cursor-pointer text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0"
          title="Ver controles y atajos de teclado"
          aria-label="Atajos de teclado"
        >
          <HelpCircle size={15} />
          <span className="hidden sm:inline text-[11px] font-medium">Atajos</span>
        </button>
      </div>
    </header>
  );
};
