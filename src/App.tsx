import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { useMgbaCore } from './hooks/useMgbaCore';
import { useDisplayAudio } from './hooks/useDisplayAudio';
import { useGamepad } from './hooks/useGamepad';
import { useKeyboardControls } from './hooks/useKeyboardControls';
import { Header } from './components/Header';
import { ConsoleViewport } from './components/ConsoleViewport';
import { ControlPanel } from './components/ControlPanel';
import { ShortcutsModal } from './components/ShortcutsModal';
import { CheatsModal } from './components/CheatsModal';
import { RecentGamesList, RecentGamesModal } from './components/RecentGamesList';
import type { DirectionKey } from './components/TouchDirectionPad';
import type { PointerButtonBindings } from './types/emulator';

function detectTouchOrMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 1024 ||
    window.matchMedia('(pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0
  );
}

function detectViewportMetrics() {
  if (typeof window === 'undefined') {
    return { isLandscape: false, height: 800, isSmallWidth: false };
  }
  return {
    isLandscape: window.innerWidth > window.innerHeight,
    height: window.innerHeight,
    isSmallWidth: window.innerWidth < 768,
  };
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savInputRef = useRef<HTMLInputElement>(null);
  const patchInputRef = useRef<HTMLInputElement>(null);
  const turboIntervalsRef = useRef<Record<string, ReturnType<typeof setInterval>>>({});

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isTouchOrMobile, setIsTouchOrMobile] = useState<boolean>(() =>
    detectTouchOrMobileViewport()
  );
  const [viewportMetrics, setViewportMetrics] = useState(() => detectViewportMetrics());
  const [forceShowTouchControls, setForceShowTouchControls] = useState(false);
  const [hideTouchControlsOnMobile, setHideTouchControlsOnMobile] = useState(false);
  const [touchOverrideWhileGamepad, setTouchOverrideWhileGamepad] = useState<boolean | null>(null);

  const [isCanvasFocused, setIsCanvasFocused] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [showControlsModal, setShowControlsModal] = useState(false);
  const [showCheatsModal, setShowCheatsModal] = useState(false);
  const [showMobileOptions, setShowMobileOptions] = useState(false);
  const [showRecentModal, setShowRecentModal] = useState(false);
  const [showPwaModal, setShowPwaModal] = useState(false);

  const isAnyModalOpen =
    showCheatsModal ||
    showControlsModal ||
    showMobileOptions ||
    showRecentModal ||
    showPwaModal;

  const handleCanvasFocusRequested = useCallback(() => {
    canvasRef.current?.focus();
    setIsCanvasFocused(true);
  }, []);

  const core = useMgbaCore({
    canvasRef,
    initialVolume: 100,
    onCanvasFocusRequested: handleCanvasFocusRequested,
  });

  const display = useDisplayAudio({
    emulator: core.emulator,
    romLoaded: core.romLoaded,
    showStatus: core.showStatus,
  });

  const { gamepadConnected, gamepadShortName } = useGamepad({
    emulator: core.emulator,
    romLoaded: core.romLoaded,
    isPaused: core.isPaused,
    isAnyModalOpen,
    showStatus: core.showStatus,
  });

  // Reset temporary touch override when physical gamepad connects/disconnects
  useEffect(() => {
    setTouchOverrideWhileGamepad(null);
  }, [gamepadConnected]);

  // Track viewport size, orientation & fullscreen state
  useEffect(() => {
    const updateViewport = () => {
      setIsTouchOrMobile(detectTouchOrMobileViewport());
      setViewportMetrics(detectViewportMetrics());
    };

    const handleFullscreenChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
      updateViewport();
    };

    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Close options drawer on Escape
  useEffect(() => {
    if (!showMobileOptions) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowMobileOptions(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showMobileOptions]);

  // Clear active turbo intervals and holds when modals open, game pauses, or unmounts
  const clearAllTurboIntervals = useCallback(() => {
    const intervals = turboIntervalsRef.current;
    for (const key of Object.keys(intervals)) {
      clearInterval(intervals[key]);
      delete intervals[key];
      core.emulator?.buttonUnpress(key);
    }
  }, [core.emulator]);

  useEffect(() => {
    if (isAnyModalOpen || core.isPaused) {
      clearAllTurboIntervals();
      display.cancelActiveHolds();
    }
  }, [isAnyModalOpen, core.isPaused, clearAllTurboIntervals, display]);

  useEffect(() => {
    return () => {
      clearAllTurboIntervals();
    };
  }, [clearAllTurboIntervals]);

  // Fullscreen toggle
  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    if (!el) return;

    if (!document.fullscreenElement && !doc.webkitFullscreenElement) {
      if (el.requestFullscreen) {
        el.requestFullscreen().catch((err) => {
          console.warn('Error entrando en pantalla completa:', err);
        });
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    } else if (doc.webkitExitFullscreen) {
      doc.webkitExitFullscreen();
    }
  }, []);

  // Keyboard shortcuts + SDL2 input isolation
  useKeyboardControls({
    emulator: core.emulator,
    romLoaded: core.romLoaded,
    isAnyModalOpen,
    canvasRef,
    onCanvasFocused: () => setIsCanvasFocused(true),
    onStartFastForward: display.startFastForward,
    onStopFastForward: display.stopFastForward,
    onStartRewind: display.startRewind,
    onStopRewind: display.stopRewind,
    onTogglePause: core.togglePause,
    onToggleFullscreen: toggleFullscreen,
    onToggleMute: display.toggleMute,
    onSaveState: (slot) => void core.handleSaveState(slot),
    onLoadState: core.handleLoadState,
  });

  // Visibilidad de controles táctiles (auto-oculta cuando hay mando físico si está activado)
  const isGamepadAutoHidingTouch = Boolean(gamepadConnected) && display.autoHideTouchOnGamepad;
  const shouldShowTouchControls = isGamepadAutoHidingTouch
    ? (touchOverrideWhileGamepad ?? false)
    : isTouchOrMobile
      ? !hideTouchControlsOnMobile
      : forceShowTouchControls;

  // Modo portátil horizontal en móvil ((orientation: landscape) and (max-height: 560px)) o fullscreen horizontal táctil
  const isCompactMobileLandscape =
    isTouchOrMobile && viewportMetrics.isLandscape && viewportMetrics.height <= 560;
  const isLandscapeHandheld =
    isCompactMobileLandscape ||
    (isFullscreen && viewportMetrics.isLandscape && shouldShowTouchControls);

  const handleToggleTouchControls = useCallback(() => {
    if (isGamepadAutoHidingTouch) {
      setTouchOverrideWhileGamepad((prev) => !(prev ?? false));
    } else if (isTouchOrMobile) {
      setHideTouchControlsOnMobile((prev) => !prev);
    } else {
      setForceShowTouchControls((prev) => !prev);
    }
  }, [isGamepadAutoHidingTouch, isTouchOrMobile]);

  // Abrir selector o biblioteca al pulsar "Cambiar ROM" / "Cargar ROM"
  const handleHeaderRomAction = useCallback(() => {
    if (core.romLoaded && core.recentRoms.length > 0) {
      setShowRecentModal(true);
    } else {
      fileInputRef.current?.click();
    }
  }, [core.romLoaded, core.recentRoms.length]);

  // Touch & pointer button bindings with optional haptic feedback
  const handleDirectionPress = useCallback(
    (dir: DirectionKey) => {
      core.emulator?.buttonPress(dir);
    },
    [core.emulator]
  );

  const handleDirectionUnpress = useCallback(
    (dir: DirectionKey) => {
      core.emulator?.buttonUnpress(dir);
    },
    [core.emulator]
  );

  const handleHapticPulse = useCallback(() => {
    display.triggerHaptic(10);
  }, [display]);

  const bindTouch = useCallback(
    (buttonName: string): PointerButtonBindings => ({
      onPointerDown: (e) => {
        e.preventDefault();
        display.triggerHaptic(12);
        core.emulator?.buttonPress(buttonName);
      },
      onPointerUp: (e) => {
        e.preventDefault();
        core.emulator?.buttonUnpress(buttonName);
      },
      onPointerLeave: () => {
        core.emulator?.buttonUnpress(buttonName);
      },
      onPointerCancel: () => {
        core.emulator?.buttonUnpress(buttonName);
      },
      onContextMenu: (e) => e.preventDefault(),
    }),
    [core.emulator, display]
  );

  const bindTurboTouch = useCallback(
    (buttonName: string): PointerButtonBindings => {
      const stopTurbo = () => {
        const existing = turboIntervalsRef.current[buttonName];
        if (existing) {
          clearInterval(existing);
          delete turboIntervalsRef.current[buttonName];
        }
        core.emulator?.buttonUnpress(buttonName);
      };

      return {
        onPointerDown: (e) => {
          e.preventDefault();
          display.triggerHaptic(12);
          stopTurbo();
          let pressed = true;
          core.emulator?.buttonPress(buttonName);
          turboIntervalsRef.current[buttonName] = setInterval(() => {
            pressed = !pressed;
            if (pressed) {
              core.emulator?.buttonPress(buttonName);
            } else {
              core.emulator?.buttonUnpress(buttonName);
            }
          }, 55);
        },
        onPointerUp: (e) => {
          e.preventDefault();
          stopTurbo();
        },
        onPointerLeave: stopTurbo,
        onPointerCancel: stopTurbo,
        onContextMenu: (e) => e.preventDefault(),
      };
    },
    [core.emulator, display]
  );

  const bindRewindPointer = useMemo<PointerButtonBindings>(
    () => ({
      onPointerDown: (e) => {
        e.preventDefault();
        display.triggerHaptic(12);
        display.startRewind();
      },
      onPointerUp: (e) => {
        e.preventDefault();
        display.stopRewind();
      },
      onPointerLeave: () => {
        if (display.isRewinding) display.stopRewind();
      },
      onPointerCancel: () => {
        if (display.isRewinding) display.stopRewind();
      },
      onContextMenu: (e) => e.preventDefault(),
    }),
    [display]
  );

  const bindFastForwardPointer = useMemo<PointerButtonBindings>(
    () => ({
      onPointerDown: (e) => {
        e.preventDefault();
        display.triggerHaptic(12);
        display.startFastForward();
      },
      onPointerUp: (e) => {
        e.preventDefault();
        display.stopFastForward();
      },
      onPointerLeave: () => {
        if (display.isTurboActive) display.stopFastForward();
      },
      onPointerCancel: () => {
        if (display.isTurboActive) display.stopFastForward();
      },
      onContextMenu: (e) => e.preventDefault(),
    }),
    [display]
  );

  // File input handlers
  const handleRomFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void core.processRomFile(file);
    }
    e.target.value = '';
  };

  const handleSavFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      core.importSavFile(file);
    }
    e.target.value = '';
  };

  const handlePatchFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void core.importPatchFile(file);
    }
    e.target.value = '';
  };

  // Drag & Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (lower.endsWith('.sav')) {
      core.importSavFile(file);
    } else if (lower.endsWith('.ips') || lower.endsWith('.bps') || lower.endsWith('.ups')) {
      void core.importPatchFile(file);
    } else if (lower.endsWith('.cheats')) {
      if (!core.romLoaded) {
        core.showStatus('Carga una ROM antes de importar un archivo .cheats.', 3500);
      } else {
        void core.handleImportCheatsFile(file);
      }
    } else {
      void core.processRomFile(file);
    }
  };

  const renderControlPanel = (hideKeyboardHints: boolean) => (
    <ControlPanel
      hideKeyboardHints={hideKeyboardHints}
      isPaused={core.isPaused}
      speed={display.speed}
      isRewinding={display.isRewinding}
      volume={display.volume}
      isMuted={display.isMuted}
      useCrt={display.useCrt}
      useLcdGrid={display.useLcdGrid}
      colorFilter={display.colorFilter}
      fpsCounter={display.fpsCounter}
      hapticEnabled={display.hapticEnabled}
      isHapticSupported={display.isHapticSupported}
      directionPadMode={display.directionPadMode}
      touchControlsOpacity={display.touchControlsOpacity}
      autoHideTouchOnGamepad={display.autoHideTouchOnGamepad}
      gamepadShortName={gamepadShortName}
      shouldShowTouchControls={shouldShowTouchControls}
      activeCheatsCount={core.activeCheatsCount}
      availableSlots={core.availableSlots}
      slotMetadata={core.slotMetadata}
      slotThumbnails={core.slotThumbnails}
      onTogglePause={core.togglePause}
      onResetGame={() => void core.resetGame()}
      onChangeSpeed={display.changeSpeed}
      bindRewindPointer={bindRewindPointer}
      onOpenCheats={() => {
        setShowMobileOptions(false);
        setShowCheatsModal(true);
      }}
      onChangeVolume={display.changeVolume}
      onToggleMute={display.toggleMute}
      onToggleCrt={() => display.setUseCrt((prev) => !prev)}
      onToggleLcdGrid={() => display.setUseLcdGrid((prev) => !prev)}
      onChangeColorFilter={display.setColorFilter}
      onToggleFps={display.toggleFps}
      onToggleHaptic={display.toggleHaptic}
      onToggleDirectionPadMode={display.toggleDirectionPadMode}
      onChangeTouchControlsOpacity={display.changeTouchControlsOpacity}
      onToggleAutoHideTouchOnGamepad={display.toggleAutoHideTouchOnGamepad}
      onToggleTouchControls={handleToggleTouchControls}
      onSaveState={(slot) => void core.handleSaveState(slot)}
      onLoadState={core.handleLoadState}
      onDownloadSaveFile={core.downloadSaveFile}
      onOpenSavPicker={() => savInputRef.current?.click()}
      onOpenPatchPicker={() => patchInputRef.current?.click()}
      onCaptureScreenshot={core.captureScreenshot}
    />
  );

  // Destino de portal para que el cajón de Opciones y el modal de Cheats funcionen
  // sobre el juego sin sacar al usuario del modo pantalla completa.
  const portalTarget: HTMLElement | null =
    typeof document !== 'undefined'
      ? (isFullscreen && containerRef.current ? containerRef.current : document.body)
      : null;

  const isHandheldActive = core.romLoaded && isLandscapeHandheld;
  const lockMobilePortraitViewport =
    core.romLoaded && shouldShowTouchControls && !isFullscreen && !isHandheldActive;

  return (
    <div
      className={`bg-[#0d0f12] text-gray-100 flex flex-col items-center selection:bg-purple-500/30 ${
        isHandheldActive
          ? 'h-[100dvh] w-screen p-0 overflow-hidden overscroll-none'
          : lockMobilePortraitViewport
            ? 'h-[100dvh] md:min-h-screen md:h-auto px-2.5 sm:px-6 pt-2 sm:pt-4 pb-2.5 sm:pb-6 overflow-hidden md:overflow-x-hidden overscroll-none'
            : 'min-h-[100dvh] px-2.5 sm:px-6 pt-2 sm:pt-4 pb-6 overflow-x-hidden'
      }`}
    >
      {/* Inputs ocultos de archivos */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".gba,.gbc,.gb,.zip,.7z"
        onChange={handleRomFileChange}
        className="hidden"
      />
      <input
        ref={savInputRef}
        type="file"
        accept=".sav"
        onChange={handleSavFileChange}
        className="hidden"
      />
      <input
        ref={patchInputRef}
        type="file"
        accept=".ips,.bps,.ups"
        onChange={handlePatchFileChange}
        className="hidden"
      />

      {/* BARRA SUPERIOR (oculta en modo móvil horizontal con juego activo para dar 100dvh al juego) */}
      {!isHandheldActive && (
        <Header
          isolationState={core.isolationState}
          emulatorReady={core.emulatorReady}
          romLoaded={core.romLoaded}
          romName={core.romName}
          statusMessage={core.statusMessage}
          activeCheatsCount={core.activeCheatsCount}
          gamepadConnected={gamepadConnected}
          gamepadShortName={gamepadShortName}
          onInitEmulator={() => void core.initEmulator()}
          onOpenRomPicker={handleHeaderRomAction}
          onOpenCheats={() => setShowCheatsModal(true)}
          onOpenShortcuts={() => setShowControlsModal(true)}
          onPwaModalChange={setShowPwaModal}
        />
      )}

      {/* ÁREA PRINCIPAL */}
      <main
        className={
          isHandheldActive
            ? 'w-screen h-[100dvh] flex items-center justify-center'
            : `w-full max-w-6xl mt-2 sm:mt-5 ${
                lockMobilePortraitViewport ? 'flex-1 min-h-0 flex flex-col md:block' : ''
              }`
        }
      >
        <div
          className={
            isHandheldActive
              ? 'w-full h-full'
              : core.romLoaded
                ? `w-full ${
                    lockMobilePortraitViewport
                      ? 'flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start'
                      : 'grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start'
                  }`
                : 'w-full max-w-3xl mx-auto flex flex-col gap-5'
          }
        >
          {/* Columna de la Consola y Controles Táctiles */}
          <div
            className={`${
              isHandheldActive ? 'w-full h-full' : core.romLoaded ? 'lg:col-span-8' : 'w-full'
            } flex flex-col gap-3 ${
              lockMobilePortraitViewport ? 'flex-1 min-h-0 md:flex-none' : ''
            }`}
          >
            <ConsoleViewport
              containerRef={containerRef}
              canvasRef={canvasRef}
              isolationState={core.isolationState}
              emulatorReady={core.emulatorReady}
              isInitializing={core.isInitializing}
              isRunning={core.isRunning}
              isPaused={core.isPaused}
              romLoaded={core.romLoaded}
              isFullscreen={isFullscreen}
              isLandscapeHandheld={isLandscapeHandheld}
              shouldShowTouchControls={shouldShowTouchControls}
              touchControlsOpacity={display.touchControlsOpacity}
              isTouchOrMobile={isTouchOrMobile}
              isAnyModalOpen={isAnyModalOpen}
              isCanvasFocused={isCanvasFocused}
              isDragging={isDragging}
              isMuted={display.isMuted}
              volume={display.volume}
              isRewinding={display.isRewinding}
              isTurboActive={display.isTurboActive}
              useCrt={display.useCrt}
              useLcdGrid={display.useLcdGrid}
              filterStyleClass={display.getFilterStyle()}
              directionPadMode={display.directionPadMode}
              gamepadConnected={gamepadConnected}
              gamepadShortName={gamepadShortName}
              activeCheatsCount={core.activeCheatsCount}
              onCanvasFocusChange={setIsCanvasFocused}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onInitEmulator={() => void core.initEmulator()}
              onOpenRomPicker={() => fileInputRef.current?.click()}
              onToggleMute={display.toggleMute}
              onToggleDirectionPadMode={display.toggleDirectionPadMode}
              onToggleTouchControls={handleToggleTouchControls}
              onToggleFullscreen={toggleFullscreen}
              onOpenMobileOptions={() => {
                void core.captureCoverThumbnail();
                setShowMobileOptions(true);
              }}
              onOpenCheats={() => setShowCheatsModal(true)}
              onDirectionPress={handleDirectionPress}
              onDirectionUnpress={handleDirectionUnpress}
              onHaptic={handleHapticPulse}
              bindTouch={bindTouch}
              bindTurboTouch={bindTurboTouch}
              bindRewindPointer={bindRewindPointer}
              bindFastForwardPointer={bindFastForwardPointer}
            />

            {/* Cinta discreta de atajos de teclado en escritorio */}
            {core.romLoaded && !isHandheldActive && (
              <div className="hidden lg:flex items-center justify-between gap-4 px-4 py-2 rounded-xl bg-[#14171e] border border-gray-800/70 text-[11px] font-mono text-gray-400">
                <div className="flex items-center gap-3 flex-wrap">
                  <span>
                    <strong className="text-gray-200">Flechas</strong> Mover
                  </span>
                  <span>
                    <strong className="text-purple-300">X</strong> A ·{' '}
                    <strong className="text-pink-300">Z</strong> B
                  </span>
                  <span>
                    <strong className="text-gray-200">A / S</strong> L / R
                  </span>
                  <span>
                    <strong className="text-amber-300">Enter</strong> Start
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span>
                    <strong className="text-purple-300">Espacio</strong> Turbo
                  </span>
                  <span>
                    <strong className="text-amber-300">R</strong> Rebobinar
                  </span>
                  <span>
                    <strong className="text-emerald-300">1–3 / F1–F3</strong> Estados
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Biblioteca de Juegos Recientes en pantalla inicial */}
          {!core.romLoaded && core.isIsolated && core.recentRoms.length > 0 && (
            <RecentGamesList
              roms={core.recentRoms}
              isLoading={core.isLoadingLibraryRom}
              onSelectRom={(id) => void core.launchRecentRom(id)}
              onDeleteRom={(id) => void core.removeRecentRom(id)}
            />
          )}

          {/* Panel Lateral de Opciones en Escritorio (lg+) con 3 pestañas */}
          {core.romLoaded && !isHandheldActive && (
            <aside className="hidden lg:block lg:col-span-4 w-full">
              {renderControlPanel(false)}
            </aside>
          )}
        </div>
      </main>

      {/* PORTAL PARA CAJÓN DE OPCIONES Y MODALES (funciona sobre pantalla completa sin salir de fullscreen) */}
      {portalTarget &&
        createPortal(
          <>
            {/* CAJÓN DESLIZABLE DE OPCIONES (móvil, tablet y pantalla completa) */}
            {showMobileOptions && core.romLoaded && (
              <div
                className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 [@media(orientation:landscape)_and_(max-height:560px)]:p-2"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setShowMobileOptions(false);
                }}
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Opciones del emulador"
                  className="w-full max-w-lg max-h-[86dvh] [@media(orientation:landscape)_and_(max-height:560px)]:max-h-[94dvh] bg-[#12151c] border-t sm:border border-gray-800 rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]"
                >
                  <div className="flex flex-col items-center pt-2.5 pb-2 px-4 [@media(orientation:landscape)_and_(max-height:560px)]:py-1.5 [@media(orientation:landscape)_and_(max-height:560px)]:px-3 border-b border-gray-800/80 shrink-0">
                    <div className="w-10 h-1 rounded-full bg-gray-700 mb-2.5 sm:hidden" />
                    <div className="w-full flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <SlidersHorizontal size={16} className="text-purple-400" />
                        <h2 className="text-sm font-bold text-white">Opciones de consola</h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowMobileOptions(false)}
                        className="p-1.5 [@media(orientation:landscape)_and_(max-height:560px)]:p-1 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer"
                        aria-label="Cerrar opciones"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>
                  <div className="overflow-y-auto p-3.5 [@media(orientation:landscape)_and_(max-height:560px)]:p-2">
                    {renderControlPanel(viewportMetrics.isSmallWidth || isTouchOrMobile)}
                  </div>
                </div>
              </div>
            )}

            {/* MODAL DE BIBLIOTECA / CAMBIAR ROM */}
            <RecentGamesModal
              isOpen={showRecentModal}
              roms={core.recentRoms}
              isLoading={core.isLoadingLibraryRom}
              onClose={() => setShowRecentModal(false)}
              onSelectRom={(id) => void core.launchRecentRom(id)}
              onDeleteRom={(id) => void core.removeRecentRom(id)}
              onPickLocalFile={() => fileInputRef.current?.click()}
            />

            {/* MODAL DE ATAJOS Y MANDO FÍSICO */}
            <ShortcutsModal
              isOpen={showControlsModal}
              gamepadConnected={gamepadConnected}
              gamepadShortName={gamepadShortName}
              onClose={() => setShowControlsModal(false)}
            />

            {/* MODAL GESTOR DE CHEATS */}
            <CheatsModal
              isOpen={showCheatsModal}
              onClose={() => setShowCheatsModal(false)}
              romLoaded={core.romLoaded}
              romName={core.romName}
              cheats={core.cheats}
              onAddCheat={core.handleAddCheat}
              onUpdateCheat={core.handleUpdateCheat}
              onToggleCheat={core.handleToggleCheat}
              onDeleteCheat={core.handleDeleteCheat}
              onImportCheatsFile={core.handleImportCheatsFile}
              onExportCheatsFile={core.handleExportCheatsFile}
              onRequestLoadRom={() => fileInputRef.current?.click()}
            />
          </>,
          portalTarget
        )}
    </div>
  );
}

export default App;
