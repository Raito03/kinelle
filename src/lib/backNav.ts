/**
 * Back navigation that always lands somewhere sensible.
 *
 * Why not just history.back()? Embedded players redirect inside their iframe,
 * and those steps join the browser history, so a plain "back" can move the
 * iframe instead of the app. And when the player was opened directly (cold
 * start, Continue Watching), there is no app history and "back" leaves the app.
 */

const LAST_LIST_KEY = 'streamflix_last_list_path';

/** Remember the last non-player page (e.g. "/?q=ant-man") the user was on. */
export function rememberListPath(path: string): void {
  if (path.startsWith('/watch/')) return;
  try {
    sessionStorage.setItem(LAST_LIST_KEY, path);
  } catch {
    // storage disabled — fall back to "/"
  }
}

/** Where the player's Back should go: the page the user came from, else home. */
export function playerReturnPath(): string {
  try {
    return sessionStorage.getItem(LAST_LIST_KEY) || '/';
  } catch {
    return '/';
  }
}

/** An open MUI modal (dialog, drawer, select menu), if any. */
export function openModal(): HTMLElement | null {
  const modals = document.querySelectorAll<HTMLElement>('.MuiModal-root:not(.MuiModal-hidden)');
  return modals.length ? modals[modals.length - 1] : null;
}

/** Ask an open MUI modal to close itself (MUI listens for Escape on the modal root). */
export function closeModal(modal: HTMLElement): void {
  modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
}
