import type React from 'react';

export type ColorFilter = 'none' | 'gb-green' | 'grayscale' | 'warm';

export type ControlPanelTab = 'emulation' | 'saves' | 'display';

export type IsolationState = 'isolated' | 'iframe-blocked' | 'browser-blocked';

export type RomPlatform = 'GBA' | 'GBC' | 'GB' | 'ZIP';

export interface RecentRomSummary {
  id: string;
  fileName: string;
  title: string;
  extension: string;
  platform: RomPlatform;
  sizeBytes: number;
  sizeFormatted: string;
  lastPlayedAt: number;
  thumbnail?: string;
}

export interface PointerButtonBindings {
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
  onPointerLeave: (e: React.PointerEvent) => void;
  onPointerCancel: (e: React.PointerEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
}
