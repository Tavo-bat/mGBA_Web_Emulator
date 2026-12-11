import React, { useEffect } from 'react';
import { Clock, FolderOpen, Gamepad2, Play, Trash2, X } from 'lucide-react';
import type { RecentRomSummary, RomPlatform } from '../types/emulator';

function formatLastPlayed(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return `Hoy, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  if (isYesterday) {
    return `Ayer, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }

  return date.toLocaleDateString([], { day: '2-digit', month: 'short' });
}

function getPlatformBadgeClass(platform: RomPlatform): string {
  switch (platform) {
    case 'GBA':
      return 'bg-purple-950/80 text-purple-300 border-purple-500/40';
    case 'GBC':
      return 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40';
    case 'GB':
      return 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40';
    default:
      return 'bg-amber-950/80 text-amber-300 border-amber-500/40';
  }
}

interface RecentGamesListProps {
  roms: RecentRomSummary[];
  isLoading: boolean;
  onSelectRom: (id: string) => void;
  onDeleteRom: (id: string) => void;
  compact?: boolean;
}

export const RecentGamesList: React.FC<RecentGamesListProps> = ({
  roms,
  isLoading,
  onSelectRom,
  onDeleteRom,
  compact = false,
}) => {
  if (roms.length === 0) return null;

  return (
    <section className="w-full flex flex-col gap-2.5">
      {!compact && (
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-purple-400" />
            <h2 className="text-xs sm:text-sm font-bold text-gray-200 tracking-tight">
              Juegos recientes
            </h2>
          </div>
          <span className="text-[11px] font-mono text-gray-500 tabular-nums">
            {roms.length} / 8 guardados en este dispositivo
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {roms.map((rom) => (
          <div
            key={rom.id}
            role="button"
            tabIndex={0}
            aria-disabled={isLoading}
            onClick={() => {
              if (!isLoading) onSelectRom(rom.id);
            }}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isLoading) {
                e.preventDefault();
                onSelectRom(rom.id);
              }
            }}
            className="group relative flex items-center gap-3 p-2.5 rounded-xl bg-[#161920] hover:bg-[#1c202a] border border-gray-800/90 hover:border-purple-500/45 transition-all cursor-pointer select-none shadow-sm"
          >
            {/* Portada / miniatura de última sesión */}
            <div className="relative w-16 h-11 rounded-lg overflow-hidden bg-gray-950 border border-gray-800 shrink-0 flex items-center justify-center">
              {rom.thumbnail ? (
                <img
                  src={rom.thumbnail}
                  alt={`Portada de ${rom.title}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-purple-950/60 via-gray-950 to-pink-950/40 flex items-center justify-center">
                  <Gamepad2 size={18} className="text-purple-400/75" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Play size={14} className="text-white fill-white" />
              </div>
            </div>

            {/* Datos de la ROM */}
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-[13px] font-bold text-gray-100 group-hover:text-white truncate">
                {rom.title}
              </p>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${getPlatformBadgeClass(
                    rom.platform
                  )}`}
                >
                  {rom.platform}
                </span>
                <span className="text-[10px] font-mono text-gray-500 tabular-nums">
                  {rom.sizeFormatted}
                </span>
                <span className="text-[10px] text-gray-600">·</span>
                <span className="text-[10px] text-gray-400 truncate">
                  {formatLastPlayed(rom.lastPlayedAt)}
                </span>
              </div>
            </div>

            {/* Eliminar de la biblioteca */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteRom(rom.id);
              }}
              className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-gray-800/90 transition-colors cursor-pointer shrink-0"
              title={`Eliminar "${rom.title}" de Recientes`}
              aria-label={`Eliminar ${rom.title} de Juegos Recientes`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};

interface RecentGamesModalProps {
  isOpen: boolean;
  roms: RecentRomSummary[];
  isLoading: boolean;
  onClose: () => void;
  onSelectRom: (id: string) => void;
  onDeleteRom: (id: string) => void;
  onPickLocalFile: () => void;
}

export const RecentGamesModal: React.FC<RecentGamesModalProps> = ({
  isOpen,
  roms,
  isLoading,
  onClose,
  onSelectRom,
  onDeleteRom,
  onPickLocalFile,
}) => {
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
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recent-games-modal-title"
        className="bg-[#14171f] border border-gray-800 rounded-2xl max-w-2xl w-full max-h-[88dvh] shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-gray-800 bg-[#161920]">
          <div className="flex items-center gap-2">
            <Clock size={17} className="text-purple-400" />
            <h3 id="recent-games-modal-title" className="text-sm sm:text-base font-bold text-white">
              Cambiar juego · Biblioteca reciente
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer"
            aria-label="Cerrar biblioteca"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPickLocalFile();
            }}
            className="w-full py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md shadow-purple-950/40 active:scale-[0.99]"
          >
            <FolderOpen size={16} />
            <span>Cargar nuevo archivo ROM desde el dispositivo</span>
          </button>

          {roms.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-mono text-gray-400">
                Toca cualquier juego guardado en tu navegador para abrirlo al instante:
              </p>
              <RecentGamesList
                roms={roms}
                isLoading={isLoading}
                compact
                onSelectRom={(id) => {
                  onClose();
                  onSelectRom(id);
                }}
                onDeleteRom={onDeleteRom}
              />
            </div>
          ) : (
            <p className="text-xs text-gray-400 text-center py-6">
              Aún no hay juegos en tu biblioteca reciente.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
