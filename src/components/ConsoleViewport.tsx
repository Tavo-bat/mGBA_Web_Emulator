import React, { useState, useEffect, useRef, useCallback, type RefObject } from 'react';
import {
  Power,
  Upload,
  Volume2,
  VolumeX,
  Rewind,
  FastForward,
  Compass,
  Gamepad2,
  Maximize,
  Minimize,
  FileUp,
  Keyboard,
  ExternalLink,
  SlidersHorizontal,
  Copy,
  Check,
  ShieldAlert,
  Wand2,
  ChevronDown,
} from 'lucide-react';
import type { IsolationState, PointerButtonBindings } from '../types/emulator';
import type { DirectionKey, DirectionPadMode } from './TouchDirectionPad';
import { MobileControls } from './MobileControls';

interface ConsoleViewportProps {
  containerRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  isolationState: IsolationState;
  emulatorReady: boolean;
  isInitializing: boolean;
  isRunning: boolean;
  isPaused: boolean;
  romLoaded: boolean;
  isFullscreen: boolean;
  isLandscapeHandheld: boolean;
  shouldShowTouchControls: boolean;
  touchControlsOpacity: number;
  isTouchOrMobile: boolean;
  isAnyModalOpen: boolean;
  isCanvasFocused: boolean;
  isDragging: boolean;
  isMuted: boolean;
  volume: number;
  isRewinding: boolean;
  isTurboActive: boolean;
  useCrt: boolean;
  useLcdGrid: boolean;
  filterStyleClass: string;
  directionPadMode: DirectionPadMode;
  gamepadConnected: string | null;
  gamepadShortName: string | null;
  activeCheatsCount: number;
  onCanvasFocusChange: (focused: boolean) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onInitEmulator: () => void;
  onOpenRomPicker: () => void;
  onToggleMute: () => void;
  onToggleDirectionPadMode: () => void;
  onToggleTouchControls: () => void;
  onToggleFullscreen: () => void;
  onOpenMobileOptions: () => void;
  onOpenCheats: () => void;
  onDirectionPress: (dir: DirectionKey) => void;
  onDirectionUnpress: (dir: DirectionKey) => void;
  onHaptic: () => void;
  bindTouch: (name: string) => PointerButtonBindings;
  bindTurboTouch: (name: string) => PointerButtonBindings;
  bindRewindPointer: PointerButtonBindings;
  bindFastForwardPointer: PointerButtonBindings;
}

export const ConsoleViewport: React.FC<ConsoleViewportProps> = ({
  containerRef,
  canvasRef,
  isolationState,
  emulatorReady,
  isInitializing,
  isRunning,
  isPaused,
  romLoaded,
  isFullscreen,
  isLandscapeHandheld,
  shouldShowTouchControls,
  touchControlsOpacity,
  isTouchOrMobile,
  isAnyModalOpen,
  isCanvasFocused,
  isDragging,
  isMuted,
  volume,
  isRewinding,
  isTurboActive,
  useCrt,
  useLcdGrid,
  filterStyleClass,
  directionPadMode,
  gamepadConnected,
  gamepadShortName,
  activeCheatsCount,
  onCanvasFocusChange,
  onDragOver,
  onDragLeave,
  onDrop,
  onInitEmulator,
  onOpenRomPicker,
  onToggleMute,
  onToggleDirectionPadMode,
  onToggleTouchControls,
  onToggleFullscreen,
  onOpenMobileOptions,
  onOpenCheats,
  onDirectionPress,
  onDirectionUnpress,
  onHaptic,
  bindTouch,
  bindTurboTouch,
  bindRewindPointer,
  bindFastForwardPointer,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [isFloatingBarVisible, setIsFloatingBarVisible] = useState(true);
  const floatingBarTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isIsolated = isolationState === 'isolated';
  const useHandheldOverlayLayout = romLoaded && isLandscapeHandheld;

  const scheduleFloatingBarHide = useCallback(() => {
    if (floatingBarTimerRef.current) {
      clearTimeout(floatingBarTimerRef.current);
      floatingBarTimerRef.current = null;
    }
    if (!useHandheldOverlayLayout || isAnyModalOpen || isPaused) return;
    floatingBarTimerRef.current = setTimeout(() => {
      setIsFloatingBarVisible(false);
      floatingBarTimerRef.current = null;
    }, 3000);
  }, [useHandheldOverlayLayout, isAnyModalOpen, isPaused]);

  const revealFloatingBar = useCallback(() => {
    setIsFloatingBarVisible(true);
    scheduleFloatingBarHide();
  }, [scheduleFloatingBarHide]);

  useEffect(() => {
    if (!useHandheldOverlayLayout) {
      setIsFloatingBarVisible(true);
      if (floatingBarTimerRef.current) {
        clearTimeout(floatingBarTimerRef.current);
        floatingBarTimerRef.current = null;
      }
      return;
    }

    if (isAnyModalOpen || isPaused) {
      if (floatingBarTimerRef.current) {
        clearTimeout(floatingBarTimerRef.current);
        floatingBarTimerRef.current = null;
      }
      return;
    }

    if (isFloatingBarVisible) {
      scheduleFloatingBarHide();
    }

    return () => {
      if (floatingBarTimerRef.current) {
        clearTimeout(floatingBarTimerRef.current);
        floatingBarTimerRef.current = null;
      }
    };
  }, [useHandheldOverlayLayout, isAnyModalOpen, isPaused, isFloatingBarVisible, scheduleFloatingBarHide]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked in restricted webview
    }
  };

  // En móvil (< 768px) cuando los controles táctiles ya muestran Rebobinar/Acelerar,
  // ocultamos los duplicados en la barra del visor.
  const duplicateTransportClass = shouldShowTouchControls ? 'hidden md:flex' : 'flex';

  return (
    <div
      ref={containerRef}
      onDragOver={isIsolated ? onDragOver : undefined}
      onDragLeave={isIsolated ? onDragLeave : undefined}
      onDrop={isIsolated ? onDrop : undefined}
      className={
        useHandheldOverlayLayout
          ? 'relative w-screen h-[100dvh] bg-[#07090d] flex items-center justify-center overflow-hidden select-none touch-none'
          : isFullscreen
            ? 'relative w-screen h-[100dvh] bg-[#0a0c10] flex flex-col items-center justify-between px-2.5 pt-2 pb-3 sm:p-4 overflow-hidden select-none touch-none'
            : `w-full flex flex-col items-center gap-2.5 sm:gap-4 ${
                romLoaded && shouldShowTouchControls
                  ? 'flex-1 min-h-0 justify-between md:flex-none md:justify-start'
                  : ''
              }`
      }
    >
      <div
        className={
          useHandheldOverlayLayout
            ? 'relative w-full h-full flex items-center justify-center'
            : isFullscreen
              ? 'w-full flex-1 min-h-0 flex flex-col items-center justify-between gap-2'
              : `w-full flex flex-col items-center gap-2.5 sm:gap-4 ${
                  romLoaded && shouldShowTouchControls
                    ? 'flex-1 min-h-0 justify-between md:flex-none'
                    : ''
                }`
        }
      >
        {/* Gabinete de pantalla (siempre primer hijo para nunca desmontar el <canvas>) */}
        <div
          className={
            useHandheldOverlayLayout
              ? 'relative w-full h-full flex items-center justify-center'
              : isFullscreen
                ? `w-full flex flex-col items-center justify-center ${
                    shouldShowTouchControls ? 'shrink-0' : 'flex-1 min-h-0'
                  }`
                : 'w-full relative flex flex-col items-center rounded-2xl bg-[#161920] border border-gray-800/90 p-2 sm:p-4 shadow-2xl shadow-purple-950/15 focus-within:ring-2 focus-within:ring-purple-500/40 shrink-0'
          }
        >
          {/* Pestaña discreta en modo horizontal cuando la barra flotante se oculta automáticamente */}
          {useHandheldOverlayLayout && !isFloatingBarVisible && (
            <button
              type="button"
              onClick={revealFloatingBar}
              onPointerDown={revealFloatingBar}
              aria-label="Mostrar barra de controles"
              title="Mostrar barra superior"
              className="absolute top-0 left-1/2 -translate-x-1/2 z-40 px-4 py-1 rounded-b-xl bg-gray-950/55 hover:bg-gray-900/80 border-x border-b border-white/15 backdrop-blur-sm text-gray-300/90 hover:text-white flex items-center justify-center gap-1 transition-all cursor-pointer shadow-md"
            >
              <span className="w-6 h-1 rounded-full bg-white/40" />
              <ChevronDown size={11} className="opacity-75" />
            </button>
          )}

          {/* Barra superior de la pantalla (píldora flotante ultracompacta con auto-ocultado en horizontal) */}
          {(!useHandheldOverlayLayout || isFloatingBarVisible) && (
            <div
              onPointerDown={useHandheldOverlayLayout ? scheduleFloatingBarHide : undefined}
              className={
                useHandheldOverlayLayout
                  ? 'absolute top-1.5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-950/75 border border-white/15 backdrop-blur-md shadow-xl font-mono text-[10px] text-gray-300 max-w-[92vw] transition-opacity duration-200'
                  : `w-full flex items-center justify-between gap-2 border-b border-gray-800/60 font-mono text-xs text-gray-500 ${
                      isFullscreen ? 'pb-1.5 mb-1.5 max-w-5xl' : 'pb-2 mb-2'
                    }`
              }
            >
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`block w-2 h-2 rounded-full shrink-0 ${
                  !isIsolated
                    ? 'bg-red-500'
                    : isRunning && !isPaused
                      ? 'bg-blue-400'
                      : isPaused
                        ? 'bg-amber-400'
                        : emulatorReady
                          ? 'bg-emerald-400'
                          : 'bg-gray-500'
                }`}
              />
              {!useHandheldOverlayLayout && (
                <span className="text-[10px] tracking-wider text-gray-400 truncate">
                  {!isIsolated
                    ? 'AISLAMIENTO REQUERIDO'
                    : isRunning && !isPaused
                      ? isRewinding
                        ? 'REBOBINANDO'
                        : isTurboActive
                          ? 'TURBO'
                          : 'EN JUEGO'
                      : isPaused
                        ? 'PAUSA'
                        : emulatorReady
                          ? 'LISTO'
                          : 'INICIANDO'}
                </span>
              )}

              {/* Insignia discreta de mando físico conectado */}
              {gamepadShortName && isIsolated && (
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-950/70 border border-emerald-500/35 text-emerald-300 text-[10px] font-medium shrink-0"
                  title={`Mando físico conectado: ${gamepadConnected ?? gamepadShortName}`}
                >
                  <Gamepad2 size={11} className="text-emerald-400 shrink-0" />
                  <span className="hidden xs:inline max-w-[90px] truncate">{gamepadShortName}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {romLoaded && (
                <>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800/80 transition-colors cursor-pointer"
                    title={isMuted ? 'Activar sonido' : 'Silenciar'}
                    aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX size={14} className="text-red-400" />
                    ) : (
                      <Volume2 size={14} />
                    )}
                  </button>

                  {!useHandheldOverlayLayout && (
                    <>
                      <button
                        type="button"
                        {...bindRewindPointer}
                        className={`${duplicateTransportClass} px-2 py-1 rounded-lg text-[10px] font-mono items-center gap-1 transition-colors cursor-pointer touch-none select-none ${
                          isRewinding
                            ? 'bg-amber-600 text-white'
                            : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                        }`}
                        title="Mantén presionado para rebobinar (Tecla R)"
                      >
                        <Rewind size={11} />
                        <span className="hidden sm:inline">Rebobinar</span>
                      </button>

                      <button
                        type="button"
                        {...bindFastForwardPointer}
                        className={`${duplicateTransportClass} px-2 py-1 rounded-lg text-[10px] font-mono items-center gap-1 transition-colors cursor-pointer touch-none select-none ${
                          isTurboActive
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-800 hover:bg-gray-700 text-purple-300'
                        }`}
                        title="Mantén presionado para acelerar (Tecla Espacio)"
                      >
                        <FastForward size={11} />
                        <span className="hidden sm:inline">Acelerar</span>
                      </button>
                    </>
                  )}

                  {shouldShowTouchControls && (
                    <button
                      type="button"
                      onClick={onToggleDirectionPadMode}
                      className={`px-2 py-1 rounded-lg text-[10px] font-mono flex items-center gap-1 transition-colors cursor-pointer border ${
                        directionPadMode === 'joystick'
                          ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300 hover:bg-cyan-900/60'
                          : 'bg-gray-800 border-gray-700 text-purple-300 hover:bg-gray-700'
                      }`}
                      title={
                        directionPadMode === 'joystick'
                          ? 'Cambiar a Cruceta'
                          : 'Cambiar a Joystick'
                      }
                    >
                      <Compass size={11} />
                      {!useHandheldOverlayLayout && (
                        <span className="hidden xs:inline">
                          {directionPadMode === 'joystick' ? 'Joystick' : 'Cruceta'}
                        </span>
                      )}
                    </button>
                  )}

                  {(isTouchOrMobile || Boolean(gamepadConnected)) && (
                    <button
                      type="button"
                      onClick={onToggleTouchControls}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        shouldShowTouchControls
                          ? 'text-purple-400 hover:text-purple-300 hover:bg-gray-800/80'
                          : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/80'
                      }`}
                      title={
                        shouldShowTouchControls
                          ? 'Ocultar controles táctiles'
                          : 'Mostrar controles táctiles'
                      }
                      aria-label="Alternar controles táctiles"
                    >
                      <Gamepad2 size={14} />
                    </button>
                  )}

                  {/* Acceso rápido a Cheats en pantalla completa o modo portátil horizontal */}
                  {(isFullscreen || useHandheldOverlayLayout) && (
                    <button
                      type="button"
                      onClick={onOpenCheats}
                      className={`px-2 py-1 rounded-lg border text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        activeCheatsCount > 0
                          ? 'bg-purple-950/75 border-purple-500/50 text-purple-200'
                          : 'bg-gray-800/90 hover:bg-gray-700 border-gray-700/80 text-purple-300'
                      }`}
                      title="Abrir gestor de Cheats"
                    >
                      <Wand2 size={11} className="text-purple-400" />
                      <span className="hidden xs:inline">Cheats</span>
                      {activeCheatsCount > 0 && (
                        <span className="font-mono text-[9px] tabular-nums">
                          ({activeCheatsCount})
                        </span>
                      )}
                    </button>
                  )}

                  {/* Botón de Opciones visible en móvil/tablet SIEMPRE y también en fullscreen */}
                  <button
                    type="button"
                    onClick={onOpenMobileOptions}
                    className={`${
                      isFullscreen || useHandheldOverlayLayout ? 'flex' : 'flex lg:hidden'
                    } px-2 py-1 rounded-lg bg-gray-800/90 hover:bg-gray-700 border border-gray-700/80 text-gray-100 text-[10px] font-semibold items-center gap-1 cursor-pointer transition-colors`}
                    title="Abrir opciones de emulación, guardados y video"
                  >
                    <SlidersHorizontal size={11} className="text-purple-400" />
                    <span>Opciones</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleFullscreen}
                    className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800/80 transition-colors cursor-pointer"
                    title="Pantalla completa (F)"
                    aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                  >
                    {isFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
                  </button>
                </>
              )}
            </div>
          </div>
          )}

          {/* Contenedor del Canvas 3:2 */}
          <div
            className={`relative aspect-[3/2] overflow-hidden bg-black shadow-[inset_0_0_15px_rgba(0,0,0,0.9)] border border-gray-900 group ${
              useHandheldOverlayLayout
                ? 'h-[100dvh] max-h-[100dvh] w-auto max-w-[min(100vw,calc(100dvh*1.5))] rounded-none sm:rounded-lg border-y-0'
                : isFullscreen
                  ? shouldShowTouchControls
                    ? 'w-full rounded-lg max-w-[min(100%,calc(45dvh*1.5))] max-h-[45dvh]'
                    : 'w-full rounded-lg max-w-[min(100%,calc((100dvh-64px)*1.5))] max-h-[calc(100dvh-64px)]'
                  : romLoaded && shouldShowTouchControls
                    ? 'w-full rounded-lg max-h-[40dvh] sm:max-h-[460px]'
                    : 'w-full rounded-lg min-h-[240px] sm:min-h-[300px] max-h-[480px]'
            }`}
          >
            {/* Canvas Principal mGBA */}
            <canvas
              ref={canvasRef}
              id="emulator-canvas"
              tabIndex={0}
              onFocus={() => onCanvasFocusChange(true)}
              onBlur={() => onCanvasFocusChange(false)}
              onClick={() => canvasRef.current?.focus()}
              className={`w-full h-full z-10 transition-opacity duration-200 cursor-pointer focus:outline-none ${
                romLoaded ? 'opacity-100' : 'opacity-0 pointer-events-none absolute'
              } ${filterStyleClass}`}
            />

            {/* Rejilla LCD */}
            {romLoaded && useLcdGrid && (
              <div
                className="absolute inset-0 pointer-events-none z-20 opacity-30 mix-blend-overlay"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(0,0,0,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.4) 1px, transparent 1px)',
                  backgroundSize: '3px 3px',
                }}
              />
            )}

            {/* Scanlines CRT */}
            {romLoaded && useCrt && (
              <div
                className="absolute inset-0 pointer-events-none z-20 opacity-45 mix-blend-multiply"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.45) 50%)',
                  backgroundSize: '100% 4px',
                }}
              />
            )}

            {/* Viñeta sutil cuando hay filtro activo */}
            {romLoaded && (useCrt || useLcdGrid) && (
              <div className="absolute inset-0 pointer-events-none z-20 shadow-[inset_0_0_40px_rgba(0,0,0,0.65)] border border-white/5 opacity-80" />
            )}

            {/* Indicador HUD Rebobinando */}
            {isRewinding && (
              <div className="absolute top-3 left-3 z-30 flex items-center gap-1.5 bg-amber-950/85 border border-amber-500/80 px-2.5 py-1 rounded-lg text-amber-200 font-mono text-[11px] font-bold shadow-lg backdrop-blur-sm">
                <Rewind size={13} />
                <span>REBOBINANDO</span>
              </div>
            )}

            {/* Indicador HUD Turbo */}
            {isTurboActive && (
              <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 bg-purple-950/85 border border-purple-500/80 px-2.5 py-1 rounded-lg text-purple-200 font-mono text-[11px] font-bold shadow-lg backdrop-blur-sm">
                <FastForward size={13} />
                <span>TURBO</span>
              </div>
            )}

            {/* Overlay Drag & Drop */}
            {isDragging && isIsolated && (
              <div className="absolute inset-0 z-40 bg-purple-950/90 flex flex-col items-center justify-center p-4 text-center border-2 border-dashed border-purple-400 rounded-lg backdrop-blur-sm">
                <FileUp className="w-10 h-10 text-purple-300 mb-2" />
                <h3 className="text-sm sm:text-base font-bold text-white mb-1">
                  Suelta tu archivo aquí
                </h3>
                <p className="text-xs text-purple-200">
                  ROM (.gba, .gbc, .gb, .zip), partida (.sav), parche (.ips/.bps/.ups) o trucos (.cheats)
                </p>
              </div>
            )}

            {/* Guardián de Enfoque en escritorio */}
            {romLoaded &&
              !isCanvasFocused &&
              !isTouchOrMobile &&
              !isFullscreen &&
              !isAnyModalOpen && (
                <div
                  onClick={() => {
                    canvasRef.current?.focus();
                    onCanvasFocusChange(true);
                  }}
                  className="absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-[2px] z-30 cursor-pointer transition-colors"
                >
                  <div className="bg-gray-900/95 border border-purple-500/40 p-4 rounded-2xl max-w-xs flex flex-col items-center text-center shadow-2xl">
                    <Keyboard className="w-7 h-7 text-purple-400 mb-2" />
                    <h3 className="text-sm font-bold text-white mb-1">Teclado en pausa</h3>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      Haz clic en la pantalla para volver a controlar el juego con tu teclado.
                    </p>
                  </div>
                </div>
              )}

            {/* ESTADO: ENTORNO NO AISLADO (INTELIGENTE: IFRAME vs NAVEGADOR RESTRINGIDO) */}
            {!isIsolated && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 sm:p-6 text-center bg-[#0c0e13] z-30 overflow-y-auto">
                <div className="p-5 sm:p-6 rounded-2xl border border-amber-500/35 bg-amber-950/15 flex flex-col items-center max-w-md shadow-xl">
                  <ShieldAlert className="w-9 h-9 sm:w-10 sm:h-10 text-amber-400 mb-2.5" />

                  {isolationState === 'iframe-blocked' ? (
                    <>
                      <h2 className="text-sm sm:text-base font-bold text-white mb-1.5">
                        Abre el emulador en una pestaña propia
                      </h2>
                      <p className="text-xs text-gray-300 mb-4 leading-relaxed">
                        Esta vista previa está incrustada dentro de otra ventana y el navegador bloquea la memoria multihilo que necesita mGBA para ejecutar juegos con fluidez.
                      </p>
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold text-xs transition-colors shadow-lg flex items-center gap-2 cursor-pointer"
                      >
                        <ExternalLink size={14} />
                        <span>Abrir en Nueva Pestaña</span>
                      </a>
                    </>
                  ) : (
                    <>
                      <h2 className="text-sm sm:text-base font-bold text-white mb-1.5">
                        Navegador sin soporte de aislamiento
                      </h2>
                      <p className="text-xs text-gray-300 mb-4 leading-relaxed">
                        El navegador integrado (como el de WhatsApp, Instagram o una vista web limitada) bloqueó el modo de alto rendimiento necesario para mGBA. Abre este enlace directamente en <strong>Chrome</strong> o <strong>Safari</strong>.
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl()}
                        className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white rounded-xl font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        {copiedLink ? (
                          <>
                            <Check size={14} className="text-emerald-400" />
                            <span>Enlace copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy size={14} className="text-purple-400" />
                            <span>Copiar enlace para abrir en Chrome / Safari</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ESTADO: INICIALIZANDO CORE */}
            {isIsolated && !emulatorReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 sm:p-6 text-center bg-[#090b0f] z-20 overflow-y-auto">
                <div className="flex flex-col items-center max-w-sm">
                  <Power className="w-10 h-10 text-emerald-400 mb-3" />
                  <h2 className="text-base sm:text-lg font-bold text-gray-100 mb-1">
                    {isInitializing ? 'Iniciando núcleo mGBA...' : 'Encender consola'}
                  </h2>
                  <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                    Preparando el motor WebAssembly y tu almacenamiento local de partidas.
                  </p>
                  {!isInitializing && (
                    <button
                      type="button"
                      onClick={onInitEmulator}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <Power size={14} />
                      <span>Reintentar encendido</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ESTADO INICIAL ÚNICO Y LIMPIO: CARGAR ROM */}
            {isIsolated && emulatorReady && !romLoaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-3 sm:p-6 text-center bg-[#101218] z-10 overflow-hidden">
                <div className="p-4 sm:p-6 border border-dashed border-gray-700/90 rounded-2xl bg-gray-900/40 flex flex-col items-center max-w-md w-full gap-2.5 sm:gap-3">
                  <Upload className="w-8 h-8 sm:w-9 sm:h-9 text-purple-400 shrink-0" />
                  <div>
                    <h2 className="text-sm sm:text-lg font-bold text-white leading-tight">
                      Carga un juego para empezar
                    </h2>
                    <p className="text-[11px] sm:text-xs text-gray-400 mt-1 leading-snug">
                      Arrastra tu archivo aquí o selecciónalo desde tu dispositivo.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenRomPicker}
                    className="w-full sm:w-auto px-5 sm:px-6 py-2 sm:py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold text-xs sm:text-sm transition-colors shadow-md shadow-purple-950/40 cursor-pointer flex items-center justify-center gap-2 active:scale-95"
                  >
                    <Upload size={15} />
                    <span>Cargar ROM Local</span>
                  </button>

                  <p className="text-[10px] sm:text-[11px] font-mono text-gray-500 leading-tight">
                    ROMs: .gba · .gbc · .gb · .zip &nbsp;|&nbsp; Parches: .ips · .bps · .ups
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Controles táctiles integrados dentro de containerRef para mantenerse en pantalla completa y modo portátil */}
        {romLoaded && shouldShowTouchControls && (
          <MobileControls
            layout={useHandheldOverlayLayout ? 'landscape-handheld' : 'portrait'}
            isFullscreen={isFullscreen}
            opacity={touchControlsOpacity}
            directionPadMode={directionPadMode}
            isRewinding={isRewinding}
            isTurboActive={isTurboActive}
            onDirectionPress={onDirectionPress}
            onDirectionUnpress={onDirectionUnpress}
            onHaptic={onHaptic}
            bindTouch={bindTouch}
            bindTurboTouch={bindTurboTouch}
            bindRewindPointer={bindRewindPointer}
            bindFastForwardPointer={bindFastForwardPointer}
          />
        )}
      </div>
    </div>
  );
};
