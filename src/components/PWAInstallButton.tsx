import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onModalVisibilityChange?: (open: boolean) => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onModalVisibilityChange,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const openGuide = () => {
    setShowIOSGuide(true);
    onModalVisibilityChange?.(true);
  };

  const closeGuide = () => {
    setShowIOSGuide(false);
    onModalVisibilityChange?.(false);
  };

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-gray-900/80 hover:bg-gray-800 border border-purple-500/40 text-purple-200 hover:text-white transition-all text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
        title="Instalar mGBA Web como aplicación"
      >
        <Download size={14} className="text-purple-400" />
        <span className="hidden xs:inline">Instalar</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={openGuide}
          className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-gray-900/80 hover:bg-gray-800 border border-gray-700 text-gray-200 hover:text-white transition-all text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
          title="Instalar en iPhone o iPad"
        >
          <Share size={13} className="text-purple-400" />
          <span className="hidden xs:inline">Instalar</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeGuide();
            }}
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#14171f] border border-gray-800 p-5 shadow-2xl flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
                <h3 className="text-sm font-bold text-white">Instalar en iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={closeGuide}
                  className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer"
                  aria-label="Cerrar"
                >
                  <X size={16} />
                </button>
              </div>
              <ol className="text-xs text-gray-300 space-y-2 leading-relaxed list-decimal list-inside">
                <li>
                  Toca el botón <strong>Compartir</strong> en la barra de Safari.
                </li>
                <li>
                  Desliza hacia abajo y selecciona <strong>Añadir a pantalla de inicio</strong>.
                </li>
                <li>
                  Abre <strong>mGBA Web</strong> desde tu inicio para jugar a pantalla completa.
                </li>
              </ol>
              <button
                type="button"
                onClick={closeGuide}
                className="mt-1 w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
