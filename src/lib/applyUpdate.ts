import { Capacitor, registerPlugin } from '@capacitor/core';
import { snooze, type UpdateInfo } from './update';
import { isDesktopApp } from './platform';

interface AppUpdatePlugin {
  /** Opens a GitHub link in the device's browser or downloader. */
  openDownload(options: { url: string }): Promise<void>;
}

const NativeUpdate = registerPlugin<AppUpdatePlugin>('AppUpdate');

/** Start the update. @returns a message to show if it couldn't be started. */
export async function applyUpdate(update: UpdateInfo): Promise<string | null> {
  if (isDesktopApp()) {
    // The release page has the installer for this system; the app can't replace itself yet
    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(update.pageUrl);
      return null;
    } catch {
      return `Couldn't open the browser. Visit ${update.pageUrl}`;
    }
  }
  if (!Capacitor.isNativePlatform()) {
    // The site may not be redeployed yet; don't ask again straight after reloading
    snooze(update.version);
    window.location.reload();
    return null;
  }
  try {
    await NativeUpdate.openDownload({ url: update.apkUrl ?? update.pageUrl });
    return null;
  } catch {
    // Many TVs have no browser
    return `This device couldn't open the download. On a computer or phone, visit ${update.pageUrl}`;
  }
}
