import React, { useState } from 'react';
import {
  Sliders,
  Save,
  Monitor,
  Play,
  Pause,
  RotateCcw,
  Rewind,
  CheckCircle,
  Circle,
  Download,
  Upload,
  Camera,
  Volume2,
  Volume1,
  VolumeX,
  Vibrate,
  Compass,
  Smartphone,
  FileCode2,
  Wand2,
  Gamepad2,
  ImageIcon,
} from 'lucide-react';
import type {
  ColorFilter,
  ControlPanelTab,
  PointerButtonBindings,
} from '../types/emulator';
import type { DirectionPadMode } from './TouchDirectionPad';

interface ControlPanelProps {
  hideKeyboardHints?: boolean;
  isPaused: boolean;
  speed: number;
  isRewinding: boolean;
  volume: number;
  isMuted: boolean;
  useCrt: boolean;
  useLcdGrid: boolean;
  colorFilter: ColorFilter;
  fpsCounter: boolean;
  hapticEnabled: boolean;
  isHapticSupported: boolean;
  directionPadMode: DirectionPadMode;
  touchControlsOpacity: number;
  autoHideTouchOnGamepad: boolean;
  gamepadShortName: string | null;
  shouldShowTouchControls: boolean;
  activeCheatsCount: number;
  availableSlots: Record<number, boolean>;
  slotMetadata: Record<number, string>;
  slotThumbnails: Record<number, string>;
  onTogglePause: () => void;
  onResetGame: () => void;
  onChangeSpeed: (speed: number) => void;
  bindRewindPointer: PointerButtonBindings;
  onOpenCheats: () => void;
  onChangeVolume: (volume: number) => void;
  onToggleMute: () => void;
  onToggleCrt: () => void;
  onToggleLcdGrid: () => void;
  onChangeColorFilter: (filter: ColorFilter) => void;
  onToggleFps: () => void;
  onToggleHaptic: () => void;
  onToggleDirectionPadMode: () => void;
  onChangeTouchControlsOpacity: (opacity: number) => void;
  onToggleAutoHideTouchOnGamepad: () => void;
  onToggleTouchControls: () => void;
  onSaveState: (slot: number) => void;
  onLoadState: (slot: number) => void;
  onDownloadSaveFile: () => void;
  onOpenSavPicker: () => void;
  onOpenPatchPicker: () => void;
  onCaptureScreenshot: () => void;
}

const TABS: { id: ControlPanelTab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'emulation', label: 'Emulación', icon: Sliders },
  { id: 'saves', label: 'Guardados', icon: Save },
  { id: 'display', label: 'Video y Audio', icon: Monitor },
];

const COLOR_FILTERS: { id: ColorFilter; name: string }[] = [
  { id: 'none', name: 'Color original' },
  { id: 'gb-green', name: 'Game Boy verde' },
  { id: 'grayscale', name: 'Monocromo' },
  { id: 'warm', name: 'Tono cálido' },
];

export const ControlPanel: React.FC<ControlPanelProps> = ({
  hideKeyboardHints = false,
  isPaused,
  speed,
  isRewinding,
  volume,
  isMuted,
  useCrt,
  useLcdGrid,
  colorFilter,
  fpsCounter,
  hapticEnabled,
  isHapticSupported,
  directionPadMode,
  touchControlsOpacity,
  autoHideTouchOnGamepad,
  gamepadShortName,
  shouldShowTouchControls,
  activeCheatsCount,
  availableSlots,
  slotMetadata,
  slotThumbnails,
  onTogglePause,
  onResetGame,
  onChangeSpeed,
  bindRewindPointer,
  onOpenCheats,
  onChangeVolume,
  onToggleMute,
  onToggleCrt,
  onToggleLcdGrid,
  onChangeColorFilter,
  onToggleFps,
  onToggleHaptic,
  onToggleDirectionPadMode,
  onChangeTouchControlsOpacity,
  onToggleAutoHideTouchOnGamepad,
  onToggleTouchControls,
  onSaveState,
  onLoadState,
  onDownloadSaveFile,
  onOpenSavPicker,
  onOpenPatchPicker,
  onCaptureScreenshot,
}) => {
  const [activeTab, setActiveTab] = useState<ControlPanelTab>('emulation');

  return (
    <div className="w-full rounded-2xl bg-[#161920] border border-gray-800/80 shadow-lg flex flex-col overflow-hidden">
      {/* Navegación por pestañas */}
      <div
        role="tablist"
        aria-label="Opciones del emulador"
        className="grid grid-cols-3 gap-1 p-1.5 [@media(orientation:landscape)_and_(max-height:560px)]:p-1 bg-[#101319] border-b border-gray-800/80"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 [@media(orientation:landscape)_and_(max-height:560px)]:py-1.5 px-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-purple-600 text-white shadow-sm shadow-purple-950/50'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'
              }`}
            >
              <Icon size={13} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Contenido de la pestaña activa */}
      <div className="p-4 [@media(orientation:landscape)_and_(max-height:560px)]:p-2.5 flex flex-col gap-4 [@media(orientation:landscape)_and_(max-height:560px)]:gap-2.5">
        {activeTab === 'emulation' && (
          <>
            {/* Pausar y Reiniciar */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="min-h-[42px] py-2.5 px-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2 border border-gray-700/60 cursor-pointer"
              >
                {isPaused ? (
                  <Play size={14} className="text-emerald-400" />
                ) : (
                  <Pause size={14} className="text-amber-400" />
                )}
                <span>{isPaused ? 'Reanudar' : 'Pausar'}</span>
              </button>
              <button
                type="button"
                onClick={onResetGame}
                className="min-h-[42px] py-2.5 px-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2 border border-gray-700/60 cursor-pointer"
              >
                <RotateCcw size={14} className="text-pink-400" />
                <span>Reiniciar</span>
              </button>
            </div>

            {/* Acceso rápido a Cheats (siempre disponible incluso en Fullscreen / móvil) */}
            <button
              type="button"
              onClick={onOpenCheats}
              className={`w-full min-h-[40px] py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-between transition-colors cursor-pointer border ${
                activeCheatsCount > 0
                  ? 'bg-purple-950/55 hover:bg-purple-900/55 border-purple-500/50 text-purple-100'
                  : 'bg-gray-900 hover:bg-gray-800 border-gray-800 text-purple-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <Wand2 size={14} className="text-purple-400" />
                <span>Gestor de Cheats</span>
              </span>
              <span className="text-[11px] font-mono text-purple-300 tabular-nums">
                {activeCheatsCount > 0 ? `${activeCheatsCount} activos` : 'Abrir'}
              </span>
            </button>

            {/* Velocidad del juego */}
            <div className="flex flex-col gap-2 pt-2 border-t border-gray-800/60">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-gray-300">Velocidad</span>
                {!hideKeyboardHints && (
                  <span className="text-[11px] font-mono text-gray-500">Espacio = Turbo</span>
                )}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[0.5, 1, 1.5, 2, 3].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onChangeSpeed(s)}
                    className={`min-h-[36px] py-1.5 rounded-lg font-bold text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      speed === s
                        ? 'bg-gradient-to-tr from-purple-600 to-pink-600 text-white shadow-sm'
                        : 'bg-gray-900 border border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            {/* Rebobinar */}
            <button
              type="button"
              {...bindRewindPointer}
              className={`w-full min-h-[42px] py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer select-none touch-none ${
                isRewinding
                  ? 'bg-amber-600 text-white ring-2 ring-amber-400'
                  : 'bg-gray-900 hover:bg-gray-800 text-amber-300 border border-amber-900/50'
              }`}
            >
              <Rewind size={14} />
              <span>{hideKeyboardHints ? 'Mantener para rebobinar' : 'Mantener para rebobinar (R)'}</span>
            </button>

            {/* Controles táctiles, opacidad, vibración háptica y mando físico */}
            <div className="flex flex-col gap-3 pt-3 border-t border-gray-800/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-300">Controles táctiles y mando</span>
                {gamepadShortName && (
                  <span className="text-[10px] font-mono text-emerald-400 inline-flex items-center gap-1">
                    <Gamepad2 size={11} />
                    {gamepadShortName}
                  </span>
                )}
              </div>

              {/* Opacidad de controles táctiles */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-300">Opacidad controles táctiles</span>
                  <span className="font-mono text-[11px] font-bold text-gray-200 tabular-nums">
                    {Math.round(touchControlsOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={100}
                  step={5}
                  value={Math.round(touchControlsOpacity * 100)}
                  onChange={(e) => onChangeTouchControlsOpacity(Number(e.target.value) / 100)}
                  aria-label="Opacidad de controles táctiles"
                  className="w-full accent-purple-500 h-1.5 rounded-lg cursor-pointer"
                />
              </div>

              {/* Vibración háptica */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Vibrate size={15} className="text-purple-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-200">Vibración háptica</p>
                    <p className="text-[10px] text-gray-500">
                      {isHapticSupported
                        ? 'Pulso suave al presionar botones táctiles'
                        : 'No disponible en este navegador'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hapticEnabled && isHapticSupported}
                  disabled={!isHapticSupported}
                  onClick={onToggleHaptic}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                    hapticEnabled && isHapticSupported
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-900 border border-gray-800 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {hapticEnabled && isHapticSupported ? 'Activada' : 'Apagada'}
                </button>
              </div>

              {/* Auto-ocultar controles táctiles al conectar mando físico */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Gamepad2 size={15} className="text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-200">Ocultar táctil con mando</p>
                    <p className="text-[10px] text-gray-500">
                      Despeja la pantalla si hay un mando Bluetooth/USB activo
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoHideTouchOnGamepad}
                  onClick={onToggleAutoHideTouchOnGamepad}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                    autoHideTouchOnGamepad
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-900 border border-gray-800 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {autoHideTouchOnGamepad ? 'Auto' : 'Manual'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={onToggleDirectionPadMode}
                  className="min-h-[38px] px-2.5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-xs font-medium text-gray-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Compass size={13} className="text-cyan-400 shrink-0" />
                  <span>{directionPadMode === 'joystick' ? 'Modo: Joystick' : 'Modo: Cruceta'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleTouchControls}
                  className="min-h-[38px] px-2.5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-xs font-medium text-gray-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Smartphone size={13} className="text-purple-400 shrink-0" />
                  <span>{shouldShowTouchControls ? 'Táctil: Visible' : 'Táctil: Oculto'}</span>
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'saves' && (
          <>
            {/* Ranuras de guardado instantáneo con miniaturas visuales */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-300">Estados instantáneos</span>
                {!hideKeyboardHints && (
                  <span className="text-[11px] font-mono text-gray-500">1–3 / F1–F3</span>
                )}
              </div>

              {[1, 2, 3].map((slot) => {
                const hasSave = Boolean(availableSlots[slot]);
                const thumb = slotThumbnails[slot];

                return (
                  <div
                    key={slot}
                    className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-gray-900/60 border border-gray-800/80"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Miniatura 3:2 del punto exacto guardado */}
                      <div className="relative w-16 h-11 rounded-lg overflow-hidden bg-gray-950 border border-gray-800 shrink-0 flex items-center justify-center">
                        {hasSave && thumb ? (
                          <img
                            src={thumb}
                            alt={`Vista previa Ranura ${slot}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon
                            size={15}
                            className={hasSave ? 'text-emerald-400/70' : 'text-gray-700'}
                          />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {hasSave ? (
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-gray-600 shrink-0" />
                          )}
                          <p className="text-xs font-bold text-gray-200">Ranura {slot}</p>
                        </div>
                        <p className="text-[10px] font-mono text-gray-400 truncate tabular-nums mt-0.5">
                          {hasSave ? slotMetadata[slot] || 'Disponible' : 'Vacía'}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadState(slot)}
                        disabled={!hasSave}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                          hasSave
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                            : 'bg-gray-900 text-gray-600 border border-gray-800 cursor-not-allowed'
                        }`}
                      >
                        Cargar
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveState(slot)}
                        className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Partidas .sav + Parches */}
            <div className="flex flex-col gap-2.5 pt-3 border-t border-gray-800/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-300">Partida de batería (.sav)</span>
                <span className="text-[10px] text-emerald-400/90 font-mono">Auto-guardado activo</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onDownloadSaveFile}
                  className="min-h-[40px] py-2 px-3 bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 border border-gray-800 transition-colors cursor-pointer"
                >
                  <Download size={13} className="text-emerald-400" /> Exportar .sav
                </button>
                <button
                  type="button"
                  onClick={onOpenSavPicker}
                  className="min-h-[40px] py-2 px-3 bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 border border-gray-800 transition-colors cursor-pointer"
                >
                  <Upload size={13} className="text-purple-400" /> Importar .sav
                </button>
              </div>
            </div>

            {/* Parches y Captura de pantalla */}
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-800/60">
              <button
                type="button"
                onClick={onOpenPatchPicker}
                className="min-h-[40px] py-2 px-3 bg-gray-900 hover:bg-gray-800 text-gray-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 border border-gray-800 transition-colors cursor-pointer"
                title="Aplicar parche .ips, .bps o .ups"
              >
                <FileCode2 size={13} className="text-amber-400" /> Parche ROM
              </button>
              <button
                type="button"
                onClick={onCaptureScreenshot}
                className="min-h-[40px] py-2 px-3 bg-gray-900 hover:bg-gray-800 text-gray-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 border border-gray-800 transition-colors cursor-pointer"
              >
                <Camera size={13} className="text-purple-400" /> Captura PNG
              </button>
            </div>
          </>
        )}

        {activeTab === 'display' && (
          <>
            {/* Volumen */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-gray-300">Volumen</span>
                <span className="font-mono font-bold text-gray-200 tabular-nums">
                  {isMuted ? 'Silenciado' : `${volume}%`}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="p-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 cursor-pointer"
                  aria-label={isMuted ? 'Activar audio' : 'Silenciar audio'}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX size={16} className="text-red-400" />
                  ) : volume < 50 ? (
                    <Volume1 size={16} className="text-purple-400" />
                  ) : (
                    <Volume2 size={16} className="text-purple-400" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="150"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => onChangeVolume(Number(e.target.value))}
                  aria-label="Nivel de volumen"
                  className="flex-1 accent-purple-500 h-1.5 rounded-lg cursor-pointer"
                />
              </div>
            </div>

            {/* Filtros CRT y LCD */}
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-800/60">
              <button
                type="button"
                onClick={onToggleCrt}
                className={`min-h-[40px] py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                  useCrt
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-900 border border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                <span>Scanlines CRT</span>
                <span className="font-mono text-[10px]">{useCrt ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleLcdGrid}
                className={`min-h-[40px] py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                  useLcdGrid
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-900 border border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                <span>Rejilla LCD</span>
                <span className="font-mono text-[10px]">{useLcdGrid ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {/* Paletas de color */}
            <div className="flex flex-col gap-2 pt-3 border-t border-gray-800/60">
              <span className="text-xs font-semibold text-gray-300">Paleta de color</span>
              <div className="grid grid-cols-2 gap-1.5">
                {COLOR_FILTERS.map((filt) => (
                  <button
                    key={filt.id}
                    type="button"
                    onClick={() => onChangeColorFilter(filt.id)}
                    className={`min-h-[36px] py-1.5 px-2.5 rounded-lg font-semibold text-xs transition-colors cursor-pointer ${
                      colorFilter === filt.id
                        ? 'bg-gradient-to-tr from-purple-600 to-pink-600 text-white shadow-sm'
                        : 'bg-gray-900 border border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                    }`}
                  >
                    {filt.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Contador FPS */}
            <div className="flex items-center justify-between pt-3 border-t border-gray-800/60">
              <div>
                <p className="text-xs font-semibold text-gray-200">Contador FPS nativo</p>
                <p className="text-[10px] text-gray-500">Muestra fotogramas reales del núcleo</p>
              </div>
              <button
                type="button"
                onClick={onToggleFps}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  fpsCounter
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-900 border border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                {fpsCounter ? 'Visible' : 'Oculto'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
