import { Capacitor } from '@capacitor/core';

/**
 * Detects if the app is running on Android TV.
 * Uses multiple heuristics for reliability:
 * 1. Must be native Android (Capacitor platform)
 * 2. User agent must NOT contain "Mobile" (Android TV UAs omit it)
 * 3. User agent may contain "Android TV" or "SmartHub" or "FireTV"
 * 4. Fallback: no touch support (coarse pointer check)
 */
export function isAndroidTV(): boolean {
  if (Capacitor.getPlatform() !== 'android') return false;

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isMobile = /Mobile/i.test(ua);

  // Positive TV indicators — even if UA contains "Mobile" (some TV emulators do)
  if (/AOSP TV|Android TV|SmartTV|FireTV|Tizen|WebOS/i.test(ua)) return true;

  // Standard heuristic: Android without "Mobile" = TV
  if (isAndroid && !isMobile) return true;

  // Tertiary: no touch = TV D-pad (only when UA gives no clear signal)
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const coarsePointer = window.matchMedia('(pointer: coarse)');
    if (!coarsePointer.matches && isAndroid && !isMobile) return true;
  }

  return false;
}

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

/** The Tauri desktop app (Windows, macOS, Linux). */
export function isDesktopApp(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}
