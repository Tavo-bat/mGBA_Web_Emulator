import { useState, useRef, useEffect, useCallback, type RefObject } from 'react';
import mGBA, { type mGBAEmulator } from '@thenick775/mgba-wasm';
import {
  type CheatEntry,
  exportCheatsAsFile,
  generateCheatId,
  getRomBaseName,
  loadCheatsForRom,
  parseCheatsFile,
  saveStoredCheats,
  syncCheatsToCore,
} from '../utils/cheats';
import type { IsolationState, RecentRomSummary } from '../types/emulator';
import {
  captureEmulatorThumbnail,
  deleteRecentRom,
  getRecentRomFile,
  getStateThumbnailsForRom,
  listRecentRoms,
  saveRomToLibrary,
  saveStateThumbnail,
  updateRomLibraryThumbnail,
} from '../services/romLibrary';

function detectIsolationState(): IsolationState {
  if (typeof window === 'undefined') return 'isolated';
  if (window.crossOriginIsolated) return 'isolated';

  try {
    return window.self !== window.top ? 'iframe-blocked' : 'browser-blocked';
  } catch {
    // Accessing window.top across restricted origins throws — confirms iframe embedding.
    return 'iframe-blocked';
  }
}

interface UseMgbaCoreOptions {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  initialVolume: number;
  onCanvasFocusRequested: () => void;
}

export function useMgbaCore({
  canvasRef,
  initialVolume,
  onCanvasFocusRequested,
}: UseMgbaCoreOptions) {
  const initializingRef = useRef(false);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialVolumeRef = useRef(initialVolume);
  initialVolumeRef.current = initialVolume;
  const currentLibraryIdRef = useRef<string | null>(null);
  const currentFileNameRef = useRef<string>('');

  const [isolationState, setIsolationState] = useState<IsolationState>(() =>
    detectIsolationState()
  );
  const [emulator, setEmulator] = useState<mGBAEmulator | null>(null);
  const [emulatorReady, setEmulatorReady] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [romLoaded, setRomLoaded] = useState(false);
  const [romName, setRomName] = useState('');
  const [currentRomPath, setCurrentRomPath] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const [availableSlots, setAvailableSlots] = useState<Record<number, boolean>>({
    1: false,
    2: false,
    3: false,
  });
  const [slotMetadata, setSlotMetadata] = useState<Record<number, string>>({});
  const [slotThumbnails, setSlotThumbnails] = useState<Record<number, string>>({});
  const [recentRoms, setRecentRoms] = useState<RecentRomSummary[]>([]);
  const [isLoadingLibraryRom, setIsLoadingLibraryRom] = useState(false);
  const [cheats, setCheats] = useState<CheatEntry[]>([]);

  const isIsolated = isolationState === 'isolated';
  const currentRomId = romLoaded ? getRomBaseName(currentRomPath || romName) : '';
  const activeCheatsCount = cheats.filter((c) => c.enabled).length;

  const showStatus = useCallback((message: string, durationMs?: number) => {
    if (statusTimerRef.current) {
      clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
    setStatusMessage(message);
    if (durationMs && durationMs > 0) {
      statusTimerRef.current = setTimeout(() => {
        setStatusMessage('');
        statusTimerRef.current = null;
      }, durationMs);
    }
  }, []);

  const refreshRecentRoms = useCallback(async () => {
    const list = await listRecentRoms();
    setRecentRoms(list);
  }, []);

  // Load recent ROM library on mount
  useEffect(() => {
    void refreshRecentRoms();
  }, [refreshRecentRoms]);

  const updateCurrentRomCover = useCallback(
    async (providedDataUrl?: string | null) => {
      const targetId = currentLibraryIdRef.current || currentFileNameRef.current;
      if (!targetId) return;

      // Reject dark/black boot or credit screens when updating library cover art
      const dataUrl =
        providedDataUrl ??
        (await captureEmulatorThumbnail(canvasRef.current, emulator, 160, 106, true));
      if (!dataUrl) return;

      const updated = await updateRomLibraryThumbnail(targetId, dataUrl);
      if (updated) {
        await refreshRecentRoms();
      }
    },
    [canvasRef, emulator, refreshRecentRoms]
  );

  // Capture a real gameplay cover thumbnail after ~12s of active play
  useEffect(() => {
    if (!emulator || !romLoaded || !isRunning || isPaused) return;

    const timer = setTimeout(() => {
      void updateCurrentRomCover();
    }, 12000);

    return () => clearTimeout(timer);
  }, [emulator, romLoaded, isRunning, isPaused, currentRomPath, updateCurrentRomCover]);

  // Cleanup timer and WASM core on unmount
  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      if (emulator) {
        try {
          emulator.quitMgba();
        } catch (e) {
          console.warn('mGBA core shutdown inside cleanup:', e);
        }
      }
    };
  }, [emulator]);

  // Auto-sync SRAM (.sav) to IndexedDB when switching apps or closing tab on mobile/desktop
  useEffect(() => {
    if (!emulator || !romLoaded) return;

    const flushSaveData = () => {
      try {
        void emulator.FSSync().catch((err) => {
          console.warn('Aviso al sincronizar SRAM en segundo plano:', err);
        });
      } catch (err) {
        console.warn('Aviso al sincronizar SRAM:', err);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSaveData();
        void updateCurrentRomCover();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', flushSaveData);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', flushSaveData);
    };
  }, [emulator, romLoaded, updateCurrentRomCover]);

  // Initialize mGBA WebAssembly core
  const initEmulator = useCallback(async (): Promise<mGBAEmulator | null> => {
    if (emulator) return emulator;
    if (!canvasRef.current || initializingRef.current) return null;

    const currentIsolation = detectIsolationState();
    setIsolationState(currentIsolation);
    if (currentIsolation !== 'isolated') {
      return null;
    }

    try {
      initializingRef.current = true;
      setIsInitializing(true);
      showStatus('Encendiendo núcleo mGBA WebAssembly...');

      const module = await mGBA({ canvas: canvasRef.current });
      await module.FSInit();
      module.setVolume(initialVolumeRef.current / 100);

      setEmulator(module);
      setEmulatorReady(true);
      setIsInitializing(false);
      showStatus('');
      return module;
    } catch (error) {
      console.error('Error al inicializar mGBA:', error);
      setIsInitializing(false);
      initializingRef.current = false;
      showStatus('Error al inicializar. Pulsa Encender Consola para reintentar.');
      return null;
    }
  }, [emulator, canvasRef, showStatus]);

  // Auto-initialize core on mount if isolated
  useEffect(() => {
    const currentIsolation = detectIsolationState();
    setIsolationState(currentIsolation);
    if (currentIsolation !== 'isolated') return;

    if (canvasRef.current && !emulator && !initializingRef.current) {
      void initEmulator();
    }
  }, [emulator, canvasRef, initEmulator]);

  // Scan VFS save state slots
  const scanSaveSlots = useCallback(() => {
    if (!emulator || !romLoaded) return;
    try {
      const paths = emulator.filePaths();
      const saveStateDir = paths.saveStatePath;
      if (emulator.FS.analyzePath(saveStateDir).exists) {
        const files = emulator.FS.readdir(saveStateDir) as string[];
        const slots: Record<number, boolean> = { 1: false, 2: false, 3: false };
        const meta: Record<number, string> = {};

        for (let slot = 1; slot <= 3; slot++) {
          slots[slot] = files.some(
            (f) =>
              f.toLowerCase().includes(`ss${slot}`) ||
              f.toLowerCase().includes(`state${slot}`) ||
              f.toLowerCase().endsWith(`.ss${slot}`) ||
              f.toLowerCase().endsWith(`${slot}`)
          );

          if (slots[slot]) {
            const savedTime = localStorage.getItem(`mgba_slot_${romName}_${slot}`);
            meta[slot] = savedTime || 'Guardado disponible';
          }
        }
        setAvailableSlots(slots);
        setSlotMetadata(meta);
      }
    } catch (e) {
      console.warn('Error al escanear estados guardados:', e);
    }
  }, [emulator, romLoaded, romName]);

  useEffect(() => {
    if (romLoaded && emulator) {
      scanSaveSlots();
    }
  }, [romLoaded, emulator, scanSaveSlots]);

  // Load saved slot thumbnails for active ROM
  useEffect(() => {
    if (!romLoaded || !currentRomId) {
      setSlotThumbnails({});
      return;
    }
    let cancelled = false;
    void getStateThumbnailsForRom(currentRomId).then((thumbs) => {
      if (!cancelled) setSlotThumbnails(thumbs);
    });
    return () => {
      cancelled = true;
    };
  }, [romLoaded, currentRomId]);

  // Apply saved cheats for a ROM
  const applySavedCheatsForRom = useCallback(
    async (core: mGBAEmulator, romPath: string) => {
      const romId = getRomBaseName(romPath);
      const loadedCheats = loadCheatsForRom(core, romId);
      setCheats(loadedCheats);

      if (loadedCheats.length > 0) {
        const result = await syncCheatsToCore(core, romId, loadedCheats);
        if (result.ok && result.activeCount > 0) {
          showStatus(
            `${result.activeCount} ${result.activeCount === 1 ? 'truco activo aplicado' : 'trucos activos aplicados'}`,
            3000
          );
        }
      }
    },
    [showStatus]
  );

  // Persist & hot-sync cheats to mGBA VFS
  const persistAndSyncCheats = useCallback(
    async (nextCheats: CheatEntry[], feedbackMessage?: string) => {
      if (!emulator || !romLoaded || !currentRomId) return;

      setCheats(nextCheats);
      saveStoredCheats(currentRomId, nextCheats);

      const result = await syncCheatsToCore(emulator, currentRomId, nextCheats);
      if (result.ok) {
        if (feedbackMessage) showStatus(feedbackMessage, 3000);
      } else {
        showStatus('Error al sincronizar trucos con el núcleo mGBA.', 4000);
      }
    },
    [emulator, romLoaded, currentRomId, showStatus]
  );

  const handleAddCheat = useCallback(
    async (name: string, code: string) => {
      const now = Date.now();
      const newCheat: CheatEntry = {
        id: generateCheatId(),
        name,
        code,
        enabled: true,
        createdAt: now,
        updatedAt: now,
      };
      await persistAndSyncCheats([newCheat, ...cheats], `Truco "${name}" añadido y activado.`);
    },
    [cheats, persistAndSyncCheats]
  );

  const handleUpdateCheat = useCallback(
    async (id: string, name: string, code: string) => {
      const now = Date.now();
      const nextCheats = cheats.map((c) =>
        c.id === id ? { ...c, name, code, updatedAt: now } : c
      );
      await persistAndSyncCheats(nextCheats, `Truco "${name}" actualizado.`);
    },
    [cheats, persistAndSyncCheats]
  );

  const handleToggleCheat = useCallback(
    async (id: string) => {
      const target = cheats.find((c) => c.id === id);
      if (!target) return;
      const nextEnabled = !target.enabled;
      const nextCheats = cheats.map((c) =>
        c.id === id ? { ...c, enabled: nextEnabled, updatedAt: Date.now() } : c
      );
      await persistAndSyncCheats(
        nextCheats,
        nextEnabled ? `Truco "${target.name}" activado.` : `Truco "${target.name}" desactivado.`
      );
    },
    [cheats, persistAndSyncCheats]
  );

  const handleDeleteCheat = useCallback(
    async (id: string) => {
      const target = cheats.find((c) => c.id === id);
      const nextCheats = cheats.filter((c) => c.id !== id);
      await persistAndSyncCheats(
        nextCheats,
        target ? `Truco "${target.name}" eliminado.` : 'Truco eliminado.'
      );
    },
    [cheats, persistAndSyncCheats]
  );

  const handleImportCheatsFile = useCallback(
    async (file: File) => {
      if (!emulator || !romLoaded || !currentRomId) return;
      try {
        const text = await file.text();
        const imported = parseCheatsFile(text);
        if (imported.length === 0) {
          showStatus('El archivo .cheats no contiene códigos válidos.', 3500);
          return;
        }
        const merged = [...imported, ...cheats];
        await persistAndSyncCheats(
          merged,
          `${imported.length} ${imported.length === 1 ? 'truco importado' : 'trucos importados'} y aplicados.`
        );
      } catch (err) {
        console.error('Error al importar .cheats:', err);
        showStatus('Error al leer el archivo .cheats.', 3500);
      }
    },
    [emulator, romLoaded, currentRomId, cheats, persistAndSyncCheats, showStatus]
  );

  const handleExportCheatsFile = useCallback(() => {
    if (!romLoaded || !currentRomId || cheats.length === 0) return;
    exportCheatsAsFile(currentRomId, cheats);
    showStatus(`Archivo ${currentRomId}.cheats exportado.`, 3000);
  }, [romLoaded, currentRomId, cheats, showStatus]);

  // Load user ROM file
  const processRomFile = useCallback(
    async (file: File) => {
      if (!isIsolated) return;

      let core = emulator;
      if (!core) {
        core = await initEmulator();
        if (!core) return;
      }

      showStatus(`Cargando ${file.name}...`);

      if (romLoaded) {
        await updateCurrentRomCover();
        try {
          core.quitGame();
        } catch (e) {
          console.warn('Aviso cerrando juego previo:', e);
        }
      }

      core.uploadRom(file, () => {
        try {
          if (!core) return;
          const paths = core.filePaths();
          const romPath = `${paths.gamePath}/${file.name}`;

          const success = core.loadGame(romPath);
          if (success) {
            currentFileNameRef.current = file.name;
            setCurrentRomPath(romPath);
            setRomLoaded(true);
            setIsRunning(true);
            setIsPaused(false);
            setRomName(file.name.replace(/\.[^.]+$/, ''));
            showStatus('');
            void applySavedCheatsForRom(core, romPath);

            // Guardar automáticamente en la biblioteca local IndexedDB
            void saveRomToLibrary(file).then((saved) => {
              if (saved) {
                currentLibraryIdRef.current = saved.id;
                void refreshRecentRoms();
              }
            });

            setTimeout(() => {
              onCanvasFocusRequested();
            }, 250);
          } else {
            showStatus(
              'No se pudo iniciar el juego. Usa un archivo .gba, .gbc, .gb o .zip válido.',
              5000
            );
          }
        } catch (err) {
          console.error('Error al cargar la ROM:', err);
          showStatus('Error al iniciar el juego: ' + String(err), 5000);
        }
      });
    },
    [
      isIsolated,
      emulator,
      initEmulator,
      romLoaded,
      applySavedCheatsForRom,
      refreshRecentRoms,
      updateCurrentRomCover,
      onCanvasFocusRequested,
      showStatus,
    ]
  );

  // Launch a game from IndexedDB Recent Library
  const launchRecentRom = useCallback(
    async (id: string) => {
      if (!isIsolated || isLoadingLibraryRom) return;
      try {
        setIsLoadingLibraryRom(true);
        const file = await getRecentRomFile(id);
        if (!file) {
          showStatus('No se encontró el archivo de este juego en la biblioteca.', 3500);
          await refreshRecentRoms();
          return;
        }
        currentLibraryIdRef.current = id;
        await processRomFile(file);
      } finally {
        setIsLoadingLibraryRom(false);
      }
    },
    [isIsolated, isLoadingLibraryRom, processRomFile, refreshRecentRoms, showStatus]
  );

  // Remove a game from IndexedDB Recent Library
  const removeRecentRom = useCallback(
    async (id: string) => {
      await deleteRecentRom(id);
      if (currentLibraryIdRef.current === id) {
        currentLibraryIdRef.current = null;
      }
      await refreshRecentRoms();
      showStatus('Juego eliminado de Recientes.', 2200);
    },
    [refreshRecentRoms, showStatus]
  );

  // Toggle Pause
  const togglePause = useCallback(() => {
    if (!emulator || !romLoaded) return;
    if (isPaused) {
      emulator.resumeGame();
      setIsPaused(false);
      showStatus('Juego reanudado.', 2000);
    } else {
      void updateCurrentRomCover();
      emulator.pauseGame();
      setIsPaused(true);
      showStatus('Emulación pausada.', 2000);
    }
  }, [emulator, romLoaded, isPaused, showStatus, updateCurrentRomCover]);

  // Cold Boot Reset
  const resetGame = useCallback(async () => {
    if (!emulator || !romLoaded) return;

    if (currentRomPath) {
      try {
        showStatus('Reiniciando consola...');
        emulator.quitGame();

        if (
          emulator.autoSaveStateName &&
          emulator.FS.analyzePath(emulator.autoSaveStateName).exists
        ) {
          try {
            emulator.FS.unlink(emulator.autoSaveStateName);
          } catch (e) {
            console.warn('Error eliminando autosave para cold reset:', e);
          }
        }

        await emulator.FSSync();

        const success = emulator.loadGame(currentRomPath);
        if (success) {
          setIsPaused(false);
          showStatus('Juego reiniciado desde el principio.', 3000);
          void applySavedCheatsForRom(emulator, currentRomPath);
        } else {
          emulator.quickReload();
          setIsPaused(false);
          showStatus('Consola reiniciada.', 2500);
        }
      } catch (err) {
        console.error('Error al reiniciar en frío:', err);
        emulator.quickReload();
        setIsPaused(false);
        showStatus('Consola reiniciada.', 2500);
      }
    } else {
      emulator.quickReload();
      setIsPaused(false);
      showStatus('Consola reiniciada.', 2500);
    }
  }, [emulator, romLoaded, currentRomPath, applySavedCheatsForRom, showStatus]);

  // Export native .sav battery file
  const downloadSaveFile = useCallback(() => {
    if (!emulator || !romLoaded) return;
    try {
      showStatus('Extrayendo archivo .sav...');
      const saveBytes = emulator.getSave();

      if (!saveBytes || saveBytes.length === 0) {
        showStatus('Sin datos guardados. Guarda dentro del juego primero.', 4500);
        return;
      }

      const blob = new Blob([saveBytes], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${romName || 'partida'}.sav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showStatus('Archivo .sav exportado con éxito.', 3000);
    } catch (err) {
      console.error('Error al descargar la partida:', err);
      showStatus('Error al exportar save: ' + String(err), 4000);
    }
  }, [emulator, romLoaded, romName, showStatus]);

  // Import external .sav battery file
  const importSavFile = useCallback(
    (file: File) => {
      if (!emulator || !romLoaded) {
        showStatus('Carga una ROM antes de importar un archivo .sav.', 3500);
        return;
      }

      showStatus('Cargando partida .sav...');
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          if (e.target?.result && emulator.saveName) {
            const rawData = new Uint8Array(e.target.result as ArrayBuffer);

            emulator.quitGame();
            emulator.FS.writeFile(emulator.saveName, rawData);

            if (
              emulator.autoSaveStateName &&
              emulator.FS.analyzePath(emulator.autoSaveStateName).exists
            ) {
              try {
                emulator.FS.unlink(emulator.autoSaveStateName);
              } catch (err) {
                console.warn('Error eliminando autosave durante inyección .sav:', err);
              }
            }

            await emulator.FSSync();

            if (currentRomPath) {
              const success = emulator.loadGame(currentRomPath);
              if (success) {
                setIsPaused(false);
                showStatus('Archivo .sav importado y cargado.', 4000);
                void applySavedCheatsForRom(emulator, currentRomPath);
              } else {
                emulator.quickReload();
                showStatus('Partida importada. Consola reiniciada.', 3500);
              }
            } else {
              emulator.quickReload();
              showStatus('Partida importada. Consola reiniciada.', 3500);
            }
          } else {
            showStatus('No se pudo procesar el archivo .sav.', 3500);
          }
        } catch (err) {
          console.error('Error al importar sav:', err);
          showStatus('Error al importar partida: ' + String(err), 4000);
        }
      };
      reader.readAsArrayBuffer(file);
    },
    [emulator, romLoaded, currentRomPath, applySavedCheatsForRom, showStatus]
  );

  // Upload IPS / BPS / UPS patch file
  const importPatchFile = useCallback(
    async (file: File) => {
      let core = emulator;
      if (!core) {
        core = await initEmulator();
        if (!core) return;
      }
      try {
        showStatus(`Cargando parche ${file.name}...`);
        core.uploadPatch(file, async () => {
          try {
            await core?.FSSync();
          } catch {
            // Non-blocking sync warning
          }
          showStatus(`Parche "${file.name}" listo. Reinicia o carga su ROM.`, 4000);
        });
      } catch (err) {
        console.error('Error al aplicar parche:', err);
        showStatus('Error al cargar el parche: ' + String(err), 4000);
      }
    },
    [emulator, initEmulator, showStatus]
  );

  // Save & Load State Slots
  const handleSaveState = useCallback(
    async (slot: number) => {
      if (!emulator || !romLoaded) return;
      try {
        showStatus(`Guardando estado en ranura ${slot}...`);
        const thumbnailPromise = captureEmulatorThumbnail(canvasRef.current, emulator, 160, 106);
        const success = emulator.saveState(slot);
        if (success) {
          await emulator.FSSync();
          const timeStr = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          localStorage.setItem(`mgba_slot_${romName}_${slot}`, timeStr);

          const thumbDataUrl = await thumbnailPromise;
          if (thumbDataUrl && currentRomId) {
            await saveStateThumbnail(currentRomId, slot, thumbDataUrl);
            setSlotThumbnails((prev) => ({ ...prev, [slot]: thumbDataUrl }));
            // Also refresh library cover only if the current scene passes brightness check
            void updateCurrentRomCover();
          }

          showStatus(`Ranura ${slot} guardada (${timeStr}).`, 2500);
          scanSaveSlots();
        } else {
          showStatus(`No se pudo guardar en la ranura ${slot}.`, 3000);
        }
      } catch (e) {
        console.error(e);
        showStatus(`Error al guardar estado: ${String(e)}`, 3500);
      }
    },
    [
      emulator,
      romLoaded,
      romName,
      currentRomId,
      canvasRef,
      scanSaveSlots,
      showStatus,
      updateCurrentRomCover,
    ]
  );

  const handleLoadState = useCallback(
    (slot: number) => {
      if (!emulator || !romLoaded) return;
      try {
        const success = emulator.loadState(slot);
        if (success) {
          setIsPaused(false);
          showStatus(`Estado cargado desde la ranura ${slot}.`, 2500);
        } else {
          showStatus(`La ranura ${slot} no tiene un guardado válido.`, 3000);
        }
      } catch (e) {
        console.error(e);
        showStatus(`Error al cargar estado: ${String(e)}`, 3500);
      }
    },
    [emulator, romLoaded, showStatus]
  );

  // Capture PNG screenshot from WASM core
  const captureScreenshot = useCallback(() => {
    if (!emulator || !romLoaded) return;
    try {
      const fileName = `screenshot_${Date.now()}.png`;
      const ok = emulator.screenshot(fileName);

      if (ok) {
        const paths = emulator.filePaths();
        const screenshotPath = `${paths.screenshotsPath}/${fileName}`;
        if (emulator.FS.analyzePath(screenshotPath).exists) {
          const rawBytes = emulator.FS.readFile(screenshotPath);
          const blob = new Blob([rawBytes], { type: 'image/png' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${romName || 'mgba'}_screenshot.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          showStatus('Captura descargada.', 2500);
          void updateCurrentRomCover();
        } else {
          showStatus('No se encontró la captura en el VFS.', 3000);
        }
      } else {
        showStatus('No se pudo tomar la captura.', 3000);
      }
    } catch (e) {
      console.error('Error al capturar pantalla:', e);
      showStatus('Error al capturar pantalla.', 3000);
    }
  }, [emulator, romLoaded, romName, showStatus, updateCurrentRomCover]);

  return {
    emulator,
    isolationState,
    isIsolated,
    emulatorReady,
    isInitializing,
    isRunning,
    isPaused,
    romLoaded,
    romName,
    currentRomPath,
    statusMessage,
    showStatus,
    availableSlots,
    slotMetadata,
    slotThumbnails,
    recentRoms,
    isLoadingLibraryRom,
    cheats,
    activeCheatsCount,
    initEmulator,
    processRomFile,
    launchRecentRom,
    removeRecentRom,
    togglePause,
    resetGame,
    downloadSaveFile,
    importSavFile,
    importPatchFile,
    handleSaveState,
    handleLoadState,
    captureScreenshot,
    captureCoverThumbnail: updateCurrentRomCover,
    handleAddCheat,
    handleUpdateCheat,
    handleToggleCheat,
    handleDeleteCheat,
    handleImportCheatsFile,
    handleExportCheatsFile,
  };
}
