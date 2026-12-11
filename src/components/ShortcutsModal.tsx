import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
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

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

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
            <Keyboard className="w-5 h-5 text-purple-400" />
            <h3 id="shortcuts-modal-title" className="text-base font-bold text-white">
              Guía de teclas y atajos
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

        <div className="flex flex-col gap-3 max-h-[70vh] overflow-y-auto pr-1">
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
