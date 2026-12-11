import React, { useEffect, useState } from 'react';
import { Gamepad2, Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  gamepadConnected: string | null;
  gamepadShortName: string | null;
  onClose: () => void;
}

const CONSOLE_KEYS = [
  { label: 'Botón A', key: 'X', accent: 'text-purple-300' },
  { label: 'Botón B', key: 'Z', accent: 'text-pink-300' },
  { label: 'Start', key: 'Enter', accent: 'text-amber-300' },
  { label: 'Select', key: 'Backspace', accent: 'text-amber-300' },
  { label: 'Gatillo L', key: 'A', accent: 'text-purple-300' },
  { label: 'Gatillo R', key: 'S', accent: 'text-purple-300' },
];

const EMULATOR_KEYS = [
  { label: 'Rebobinar', key: 'Mantener R', accent: 'text-amber-300' },
  { label: 'Turbo rápido', key: 'Mantener Espacio', accent: 'text-purple-300' },
  { label: 'Pausar / Reanudar', key: 'P', accent: 'text-white' },
  { label: 'Pantalla completa', key: 'F', accent: 'text-white' },
  { label: 'Silenciar audio', key: 'M', accent: 'text-white' },
  { label: 'Guardar ranura 1–3', key: '1, 2, 3', accent: 'text-emerald-300' },
];

const GAMEPAD_MAPPINGS = [
  {
    gba: 'Movimiento',
    xbox: 'Cruceta / Stick Izq.',
    ps: 'Cruceta / Stick Izq.',
    accent: 'text-white',
  },
  {
    gba: 'Botón A (Acción)',
    xbox: 'B o Y',
    ps: '○ o △',
    accent: 'text-purple-300',
  },
  {
    gba: 'Botón B (Atrás)',
    xbox: 'A o X',
    ps: '✕ o □',
    accent: 'text-pink-300',
  },
  {
    gba: 'Gatillo L',
    xbox: 'LB',
    ps: 'L1',
    accent: 'text-cyan-300',
  },
  {
    gba: 'Gatillo R',
    xbox: 'RB',
    ps: 'R1',
    accent: 'text-cyan-300',
  },
  {
    gba: 'Start',
    xbox: 'Menu (☰)',
    ps: 'Options',
    accent: 'text-amber-300',
  },
  {
    gba: 'Select',
    xbox: 'View (⧉)',
    ps: 'Share / Create',
    accent: 'text-amber-300',
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  isOpen,
  gamepadConnected,
  gamepadShortName,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'keyboard' | 'gamepad'>('keyboard');

  useEffect(() => {
    if (!isOpen) return;
    if (gamepadConnected) {
      setActiveTab('gamepad');
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, gamepadConnected, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        className="bg-[#14171f] border border-gray-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl flex flex-col gap-4"
      >
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div className="flex items-center gap-2">
            {activeTab === 'gamepad' ? (
              <Gamepad2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Keyboard className="w-5 h-5 text-purple-400" />
            )}
            <h3 id="shortcuts-modal-title" className="text-base font-bold text-white">
              Controles y atajos
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer"
            aria-label="Cerrar guía"
          >
            <X size={18} />
          </button>
        </div>

        {/* Pestañas Teclado / Mando Físico */}
        <div
          role="tablist"
          aria-label="Tipo de control"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0e1016] border border-gray-800/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'keyboard'}
            onClick={() => setActiveTab('keyboard')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'keyboard'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Keyboard size={14} />
            <span>Teclado</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'gamepad'}
            onClick={() => setActiveTab('gamepad')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'gamepad'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Gamepad2 size={14} />
            <span>Mando físico</span>
          </button>
        </div>

        <div className="flex flex-col gap-3 max-h-[65dvh] overflow-y-auto pr-1">
          {activeTab === 'keyboard' ? (
            <>
              <div>
                <h4 className="text-xs font-mono font-bold text-purple-400 mb-2">
                  Controles de consola
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {CONSOLE_KEYS.map((item) => (
                    <div
                      key={item.label}
                      className="flex justify-between p-2 rounded-lg bg-gray-900/60 border border-gray-800"
                    >
                      <span className="text-gray-400">{item.label}</span>
                      <span className={`font-mono font-bold ${item.accent}`}>{item.key}</span>
                    </div>
                  ))}
                  <div className="flex justify-between p-2 rounded-lg bg-gray-900/60 border border-gray-800 col-span-2">
                    <span className="text-gray-400">Cruceta direccional</span>
                    <span className="font-mono font-bold text-white">Flechas ↑ ↓ ← →</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-800 pt-3">
                <h4 className="text-xs font-mono font-bold text-amber-400 mb-2">
                  Atajos del emulador
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {EMULATOR_KEYS.map((item) => (
                    <div
                      key={item.label}
                      className="flex justify-between p-2 rounded-lg bg-gray-900/60 border border-gray-800"
                    >
                      <span className="text-gray-400">{item.label}</span>
                      <span className={`font-mono font-bold ${item.accent}`}>{item.key}</span>
                    </div>
                  ))}
                  <div className="flex justify-between p-2 rounded-lg bg-gray-900/60 border border-gray-800 col-span-2">
                    <span className="text-gray-400">Cargar ranura 1–3</span>
                    <span className="font-mono font-bold text-emerald-300">F1, F2, F3</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              {gamepadShortName ? (
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200">
                  <Gamepad2 size={16} className="text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold">Mando detectado: {gamepadShortName}</p>
                    <p className="text-[10px] text-emerald-300/75 truncate">
                      {gamepadConnected}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-400 leading-relaxed bg-gray-900/50 border border-gray-800 rounded-xl p-3">
                  Conecta cualquier mando Bluetooth o USB (Xbox, PlayStation, GameSir, 8BitDo o genérico) y presiona un botón para activarlo automáticamente.
                </p>
              )}

              <div className="rounded-xl border border-gray-800 overflow-hidden">
                <div className="grid grid-cols-3 gap-2 px-3 py-2 bg-gray-900/90 text-[10px] font-mono font-bold uppercase text-gray-400 border-b border-gray-800">
                  <span>GBA / GB</span>
                  <span>Xbox / Genérico</span>
                  <span>PlayStation</span>
                </div>
                <div className="divide-y divide-gray-800/70">
                  {GAMEPAD_MAPPINGS.map((row) => (
                    <div
                      key={row.gba}
                      className="grid grid-cols-3 gap-2 px-3 py-2 text-xs bg-gray-900/35"
                    >
                      <span className="text-gray-300 font-medium">{row.gba}</span>
                      <span className={`font-mono font-bold ${row.accent}`}>{row.xbox}</span>
                      <span className={`font-mono font-bold ${row.accent}`}>{row.ps}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold text-xs cursor-pointer transition-colors"
        >
          Entendido
        </button>
      </div>
    </div>
  );
};
