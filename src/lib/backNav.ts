/**
 * Back navigation that always lands somewhere sensible.
 *
 * Why not just history.back()? Embedded players redirect inside their iframe,
 * and those steps join the browser history, so a plain "back" can move the
 * iframe instead of the app. And when the player was opened directly (cold
 * start, Continue Watching), there is no app history and "back" leaves the app.
 */

const LAST_LIST_KEY = 'streamflix_last_list_path';
const LAST_PAGE_KEY = 'streamflix_last_page_path';

/** Remember where the user was, for the player's and the detail screen's Back. */
export function rememberListPath(path: string): void {
  if (path.startsWith('/watch/')) return;
  try {
    sessionStorage.setItem(LAST_PAGE_KEY, path);
    if (!path.startsWith('/detail/')) sessionStorage.setItem(LAST_LIST_KEY, path);
  } catch {
    // storage disabled — fall back to "/"
  }
}

function recall(key: string): string {
  try {
    return sessionStorage.getItem(key) || '/';
  } catch {
    return '/';
  }
}

/** Where the player's Back goes: the page it was opened from, else home. */
export const playerReturnPath = (): string => recall(LAST_PAGE_KEY);

/** Where the detail screen's Back goes: the last search or list page, else home. */
export const detailReturnPath = (): string => recall(LAST_LIST_KEY);

/** An open MUI modal (dialog, drawer, select menu), if any. */
export function openModal(): HTMLElement | null {
  const modals = document.querySelectorAll<HTMLElement>('.MuiModal-root:not(.MuiModal-hidden)');
  return modals.length ? modals[modals.length - 1] : null;
}

/** Ask an open MUI modal to close itself (MUI listens for Escape on the modal root). */
export function closeModal(modal: HTMLElement): void {
  modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
}
