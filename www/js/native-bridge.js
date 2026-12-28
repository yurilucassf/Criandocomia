/**
 * Bridge nativa para Capacitor (iOS / Android) com fallback seguro na Web/PWA.
 */

export function detectPlatform() {
  const ua = navigator.userAgent || '';
  const cap = window.Capacitor;
  if (cap?.getPlatform) {
    return cap.getPlatform();
  }
  if (/iPad|iPhone|iPod/.test(ua)) return 'ios-web';
  if (/Android/i.test(ua)) return 'android-web';
  return 'web';
}

export function isNativeApp() {
  return Boolean(window.Capacitor?.isNativePlatform?.());
}

export async function configureNativeShell() {
  const statusBar = window.Capacitor?.Plugins?.StatusBar;
  if (statusBar) {
    try {
      await statusBar.setStyle({ style: 'DARK' });
      await statusBar.setBackgroundColor({ color: '#0a1710' });
    } catch {
      // Ignore if plugin isn't active in current platform
    }
  }

  // Register Service Worker on HTTPS or localhost (skip inside native file/capacitor shell)
  if ('serviceWorker' in navigator && !isNativeApp()) {
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (location.protocol === 'https:' || isLocal) {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Non-blocking PWA registration failure
      });
    }
  }
}

export function hapticImpact(kind = 'light') {
  const haptics = window.Capacitor?.Plugins?.Haptics;
  if (haptics?.impact) {
    const style = kind === 'heavy' ? 'HEAVY' : kind === 'medium' ? 'MEDIUM' : 'LIGHT';
    haptics.impact({ style }).catch(() => {});
    return;
  }

  if (typeof navigator.vibrate === 'function') {
    const pattern = kind === 'heavy' ? [35, 30, 55] : kind === 'medium' ? 28 : 12;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration blocks
    }
  }
}

export function hapticGoal() {
  const haptics = window.Capacitor?.Plugins?.Haptics;
  if (haptics?.notification) {
    haptics.notification({ type: 'SUCCESS' }).catch(() => {});
    return;
  }
  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([30, 40, 60, 40, 110]);
    } catch {
      // Ignore
    }
  }
}
