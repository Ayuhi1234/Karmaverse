import { Platform } from 'react-native';

// A tab opened before a deploy still runs the old bundle. When it opens a screen, the old
// screen file is gone from the server, so the import fails ("Requiring unknown module",
// a failed chunk load). Reloading once picks up the new version.
const KEY = 'staleBundleReloadAt';

export function isStaleBundleError(error: any): boolean {
  const msg = String(error?.message || error || '');
  return /Requiring unknown module|Loading module .* failed|Loading chunk|ChunkLoadError|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/i.test(msg);
}

// Reloads the page unless it already did so in the last minute (so a real error can't
// loop). Returns true when a reload has started.
export function reloadForNewVersion(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try {
    const last = Number(window.sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 60_000) return false;
    window.sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
