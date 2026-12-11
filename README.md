# mGBA Web Emulator

Emulador web instalable (PWA) de alto rendimiento para **Game Boy (GB)**, **Game Boy Color (GBC)** y **Game Boy Advance (GBA)** impulsado por **WebAssembly** (`@thenick775/mgba-wasm`), con arquitectura modular, soporte multihilo, biblioteca local de juegos recientes en IndexedDB, miniaturas en Save States, gestión de cheats en caliente, modo consola portátil horizontal para móviles y soporte completo para mandos físicos.

---

## Características Principales

### Emulación, Biblioteca Local y Cheats
- **Núcleo mGBA en WebAssembly**: Emulación precisa con audio y video sincronizados mediante hilos de ejecución (`SharedArrayBuffer`) y detección inteligente de aislamiento de origen cruzado (distinguiendo `iframe` frente a navegadores integrados).
- **Formatos soportados**: Archivos `.gba`, `.gbc`, `.gb`, comprimidos `.zip` / `.7z`, partidas `.sav`, parches `.ips` / `.bps` / `.ups` y trucos `.cheats`.
- **Biblioteca de Juegos Recientes (`IndexedDB`)**: Guarda automáticamente hasta **8 ROMs recientes** en una base de datos independiente (`mgba-rom-library`, sin interferir con el `IDBFS` interno de mGBA), con portada de última sesión, etiqueta de plataforma (`GBA` / `GBC` / `GB`), tamaño, relanzamiento en un toque y eliminación individual.
- **Gestor de Cheats en caliente**: Añade, edita, activa/desactiva, importa y exporta archivos `.cheats` vinculados por juego (soporta códigos de una o varias líneas para GameShark, Action Replay, CodeBreaker y GameGenie), accesible incluso desde pantalla completa.
- **Arrastrar y soltar (Drag & Drop)**: Arrastra ROMs, `.sav`, parches o `.cheats` directamente sobre la consola.

### Guardado y Persistencia
- **Save States con miniaturas visuales**: 3 ranuras independientes que capturan automáticamente una miniatura ligera (`160×106 px`) junto a la hora exacta de guardado, con atajos rápidos (`1`–`3` para guardar, `F1`–`F3` para cargar).
- **Auto-sincronización SRAM (`.sav`)**: Sincroniza automáticamente los guardados de batería al cambiar de pestaña o salir de la app (`visibilitychange` / `pagehide`), además de permitir exportar e importar archivos `.sav` compatibles con emuladores de escritorio.
- **Capturas de pantalla**: Descarga capturas nativas en `.png` directamente desde el núcleo WASM.

### Experiencia Móvil, PWA y Controles
- **PWA instalable**: Manifiesto web, íconos adaptativos y Service Worker *Network-First* que preserva las cabeceras `COOP` y `COEP` necesarias para `SharedArrayBuffer`.
- **Modo Consola Portátil Horizontal (Landscape)**: Al girar el teléfono en horizontal con un juego activo, el encabezado se oculta para aprovechar el `100dvh` con pantalla 3:2 centrada, píldora superior ultracompacta y capas táctiles laterales semitransparentes con opacidad configurable (`30%`–`100%`).
- **Joystick táctil o Cruceta deslizable + Vibración háptica**: Control direccional estilo joystick flotante o cruceta continua sin levantar el dedo, botones `A`, `B`, `Turbo A/B`, `L`, `R`, `Start`, `Select`, `Rebobinar`, `Acelerar` y vibración háptica opcional (`navigator.vibrate`).
- **Opciones y Cheats sobre Pantalla Completa**: El cajón de **Opciones** y el gestor de **Cheats** se renderizan sobre la vista en pantalla completa sin sacar al usuario del modo fullscreen.
- **Mandos físicos (Gamepad API)**: Detección automática de mandos Bluetooth y USB (Xbox, PlayStation, GameSir, 8BitDo, Switch Pro, etc.), insignia de estado en la barra superior, ocultación automática opcional de los controles táctiles cuando hay un mando conectado y pestaña de mapeo en el modal de `Atajos`.

### Pantalla y Audio
- **Control en tiempo real**: Pausa, reinicio en frío (*Cold Boot*), selector de velocidad (`0.5x` a `3x`), rebobinado y aceleración temporal al mantener pulsado.
- **Filtros visuales retro**: **Scanlines CRT**, **Rejilla LCD** y paletas de color (*Color original*, *Game Boy verde*, *Monocromo* y *Tono cálido*).
- **Audio y FPS**: Control de volumen de `0%` a `150%`, silencio rápido (`M`) y contador de FPS nativo del núcleo.

---

## Arquitectura Modular (`src/`)

- `src/hooks/useMgbaCore.ts`: Ciclo de vida del núcleo WASM, carga de ROMs, save states con miniaturas, auto-sync SRAM, parches y cheats.
- `src/hooks/useDisplayAudio.ts`: Volumen, velocidades, filtros CRT/LCD, opacidad táctil, háptica y preferencias persistidas.
- `src/hooks/useGamepad.ts`: Detección y polling `requestAnimationFrame` de la Gamepad API.
- `src/hooks/useKeyboardControls.ts`: Atajos globales y aislamiento del foco/entrada SDL2 cuando hay modales activos.
- `src/hooks/usePWAInstall.ts`: Gestión de instalación PWA (`beforeinstallprompt` e instrucciones iOS).
- `src/services/romLibrary.ts`: Persistencia independiente en `IndexedDB` (`mgba-rom-library`) para ROMs recientes y miniaturas.
- `src/utils/cheats.ts`: Motor de parseo, validación y sincronización en caliente de archivos `.cheats`.
- `src/components/`: `Header`, `ConsoleViewport`, `ControlPanel`, `MobileControls`, `TouchDirectionPad`, `RecentGamesList`, `CheatsModal`, `ShortcutsModal` y `PWAInstallButton`.

---

## Controles y Atajos de Teclado

### Controles de Consola
| Botón GBA / GB | Tecla | Mando (Xbox / PlayStation) |
| :--- | :--- | :--- |
| **Movimiento** | Flechas `↑` `↓` `←` `→` | Cruceta / Stick Izquierdo |
| **Botón A (Acción)** | `X` | `B` / `Y` (`○` / `△`) |
| **Botón B (Atrás)** | `Z` | `A` / `X` (`✕` / `□`) |
| **Gatillo L** | `A` | `LB` (`L1`) |
| **Gatillo R** | `S` | `RB` (`R1`) |
| **Start** | `Enter` | `Menu` (`Options`) |
| **Select** | `Backspace` | `View` (`Share`) |

### Atajos del Emulador
| Acción | Tecla |
| :--- | :--- |
| **Rebobinar** | Mantener `R` |
| **Turbo rápido** | Mantener `Espacio` |
| **Pausar / Reanudar** | `P` |
| **Pantalla Completa** | `F` |
| **Silenciar / Activar Audio** | `M` |
| **Guardar Ranura 1–3** | `1`, `2`, `3` |
| **Cargar Ranura 1–3** | `F1`, `F2`, `F3` |

---

## Stack Tecnológico

- **Frontend**: React 19 + TypeScript + Vite 6
- **Estilos e Iconografía**: Tailwind CSS v4 + Lucide React
- **Núcleo de Emulación**: [`@thenick775/mgba-wasm`](https://www.npmjs.com/package/@thenick775/mgba-wasm)

---

## Requisitos de Entorno y Despliegue

El núcleo multihilo de mGBA requiere **Aislamiento de Origen Cruzado (Cross-Origin Isolation)** para habilitar `SharedArrayBuffer`. El proyecto incluye estas cabeceras tanto en desarrollo (`vite.config.ts`) como en producción en **Vercel** (`vercel.json`):

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

---

## Desarrollo Local

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo (puerto 3000)
npm run dev

# Verificar tipos de TypeScript
npm run lint

# Compilar para producción
npm run build
```

---

## Aviso Legal

Este proyecto no incluye ni distribuye archivos ROM comerciales con derechos de autor. Utiliza únicamente copias de seguridad legales de tus propios juegos.
