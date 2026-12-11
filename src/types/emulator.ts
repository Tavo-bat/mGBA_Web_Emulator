import type React from 'react';

export type ColorFilter = 'none' | 'gb-green' | 'grayscale' | 'warm';

export type ControlPanelTab = 'emulation' | 'saves' | 'display';

export type IsolationState = 'isolated' | 'iframe-blocked' | 'browser-blocked';

export interface PointerButtonBindings {
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
  onPointerLeave: (e: React.PointerEvent) => void;
  onPointerCancel: (e: React.PointerEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
}
