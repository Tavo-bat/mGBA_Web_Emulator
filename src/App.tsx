import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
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

function detectLandscapeViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth > window.innerHeight;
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
  const [isLandscapeViewport, setIsLandscapeViewport] = useState<boolean>(() =>
    detectLandscapeViewport()
  );
  const [forceShowTouchControls, setForceShowTouchControls] = useState(false);
  const [hideTouchControlsOnMobile, setHideTouchControlsOnMobile] = useState(false);

  const [isCanvasFocused, setIsCanvasFocused] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [showControlsModal, setShowControlsModal] = useState(false);
  const [showCheatsModal, setShowCheatsModal] = useState(false);
  const [showMobileOptions, setShowMobileOptions] = useState(false);
  const [showPwaModal, setShowPwaModal] = useState(false);

  const isAnyModalOpen =
    showCheatsModal || showControlsModal || showMobileOptions || showPwaModal;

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

  const { gamepadConnected } = useGamepad({
    emulator: core.emulator,
    romLoaded: core.romLoaded,
    isPaused: core.isPaused,
    isAnyModalOpen,
    showStatus: core.showStatus,
  });

  // Track viewport size, orientation & fullscreen state
  useEffect(() => {
    const updateViewport = () => {
      setIsTouchOrMobile(detectTouchOrMobileViewport());
      setIsLandscapeViewport(detectLandscapeViewport());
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

  // Close mobile options drawer on Escape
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

  const shouldShowTouchControls = isTouchOrMobile
    ? !hideTouchControlsOnMobile
    : forceShowTouchControls;

  const isLandscapeTouchFullscreen =
    isFullscreen && shouldShowTouchControls && isLandscapeViewport;

  const handleToggleTouchControls = useCallback(() => {
    if (isTouchOrMobile) {
      setHideTouchControlsOnMobile((prev) => !prev);
    } else {
      setForceShowTouchControls((prev) => !prev);
    }
  }, [isTouchOrMobile]);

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

  const controlPanelNode = (
    <ControlPanel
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
      shouldShowTouchControls={shouldShowTouchControls}
      availableSlots={core.availableSlots}
      slotMetadata={core.slotMetadata}
      onTogglePause={core.togglePause}
      onResetGame={() => void core.resetGame()}
      onChangeSpeed={display.changeSpeed}
      bindRewindPointer={bindRewindPointer}
      onChangeVolume={display.changeVolume}
      onToggleMute={display.toggleMute}
      onToggleCrt={() => display.setUseCrt((prev) => !prev)}
      onToggleLcdGrid={() => display.setUseLcdGrid((prev) => !prev)}
      onChangeColorFilter={display.setColorFilter}
      onToggleFps={display.toggleFps}
      onToggleHaptic={display.toggleHaptic}
      onToggleDirectionPadMode={display.toggleDirectionPadMode}
      onToggleTouchControls={handleToggleTouchControls}
      onSaveState={(slot) => void core.handleSaveState(slot)}
      onLoadState={core.handleLoadState}
      onDownloadSaveFile={core.downloadSaveFile}
      onOpenSavPicker={() => savInputRef.current?.click()}
      onOpenPatchPicker={() => patchInputRef.current?.click()}
      onCaptureScreenshot={core.captureScreenshot}
    />
  );

  const lockMobilePortraitViewport = core.romLoaded && shouldShowTouchControls && !isFullscreen;

  return (
    <div
      className={`bg-[#0d0f12] text-gray-100 flex flex-col items-center px-2.5 sm:px-6 pt-2 sm:pt-4 pb-2.5 sm:pb-6 selection:bg-purple-500/30 ${
        lockMobilePortraitViewport
          ? 'h-[100dvh] md:min-h-screen md:h-auto overflow-hidden md:overflow-x-hidden overscroll-none'
          : 'min-h-[100dvh] overflow-x-hidden'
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

      {/* BARRA SUPERIOR */}
      <Header
        isolationState={core.isolationState}
        emulatorReady={core.emulatorReady}
        romLoaded={core.romLoaded}
        romName={core.romName}
        statusMessage={core.statusMessage}
        activeCheatsCount={core.activeCheatsCount}
        gamepadConnected={gamepadConnected}
        onInitEmulator={() => void core.initEmulator()}
        onOpenRomPicker={() => fileInputRef.current?.click()}
        onOpenCheats={() => setShowCheatsModal(true)}
        onOpenShortcuts={() => setShowControlsModal(true)}
        onPwaModalChange={setShowPwaModal}
      />

      {/* ÁREA PRINCIPAL */}
      <main
        className={`w-full max-w-6xl mt-2 sm:mt-5 ${
          lockMobilePortraitViewport
            ? 'flex-1 min-h-0 flex flex-col md:block'
            : ''
        }`}
      >
        <div
          className={
            core.romLoaded
              ? `w-full ${
                  lockMobilePortraitViewport
                    ? 'flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start'
                    : 'grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start'
                }`
              : 'w-full max-w-3xl mx-auto'
          }
        >
          {/* Columna de la Consola y Controles Táctiles */}
          <div
            className={`${
              core.romLoaded ? 'lg:col-span-8' : 'w-full'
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
              isLandscapeTouchFullscreen={isLandscapeTouchFullscreen}
              shouldShowTouchControls={shouldShowTouchControls}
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
              onCanvasFocusChange={setIsCanvasFocused}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onInitEmulator={() => void core.initEmulator()}
              onOpenRomPicker={() => fileInputRef.current?.click()}
              onLoadDemoRom={() => void core.loadDemoRom()}
              onToggleMute={display.toggleMute}
              onToggleDirectionPadMode={display.toggleDirectionPadMode}
              onToggleTouchControls={handleToggleTouchControls}
              onToggleFullscreen={toggleFullscreen}
              onOpenMobileOptions={() => setShowMobileOptions(true)}
              onDirectionPress={handleDirectionPress}
              onDirectionUnpress={handleDirectionUnpress}
              onHaptic={handleHapticPulse}
              bindTouch={bindTouch}
              bindTurboTouch={bindTurboTouch}
              bindRewindPointer={bindRewindPointer}
              bindFastForwardPointer={bindFastForwardPointer}
            />

            {/* Cinta discreta de atajos de teclado en escritorio */}
            {core.romLoaded && (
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

          {/* Panel Lateral de Opciones en Escritorio (lg+) con 3 pestañas */}
          {core.romLoaded && (
            <aside className="hidden lg:block lg:col-span-4 w-full">
              {controlPanelNode}
            </aside>
          )}
        </div>
      </main>

      {/* DRAWER DESLIZABLE DE OPCIONES PARA MÓVIL / TABLET (< lg) */}
      {showMobileOptions && core.romLoaded && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowMobileOptions(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Opciones del emulador"
            className="w-full max-w-lg max-h-[85dvh] bg-[#12151c] border-t border-x border-gray-800 rounded-t-3xl shadow-2xl flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]"
          >
            <div className="flex flex-col items-center pt-2.5 pb-2 px-4 border-b border-gray-800/80 shrink-0">
              <div className="w-10 h-1 rounded-full bg-gray-700 mb-2.5" />
              <div className="w-full flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={16} className="text-purple-400" />
                  <h2 className="text-sm font-bold text-white">Opciones de consola</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMobileOptions(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer"
                  aria-label="Cerrar opciones"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto p-3.5">{controlPanelNode}</div>
          </div>
        </div>
      )}

      {/* MODAL DE ATAJOS Y CONTROLES */}
      <ShortcutsModal
        isOpen={showControlsModal}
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
    </div>
  );
}

export default App;
