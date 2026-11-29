/**
 * TV remote inside the player.
 *
 * Once the remote is inside the embedded player (a cross-origin iframe), its
 * key presses go to the player, not the app. When the player has nothing
 * further in that direction, the WebView's own spatial navigation moves focus
 * out to whatever app button it finds, often the server button, so a viewer
 * pressing Down or Left/Right to reach the player's seek bar lands in the
 * server menu instead. The key's keyup still arrives in the app, on the button
 * that just took focus (sometimes the keydown too), which tells us which way
 * the remote was pressed. Leaving shows up as the app window regaining focus
 * while the player is still the focused element.
 *
 * Up is the deliberate way out: the app's buttons sit along the top.
 */

/** A keyup this soon after focus left the player belongs to the press that moved it */
export const ESCAPE_WINDOW_MS = 600;

const STAY_IN_PLAYER = new Set(['ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function shouldReturnToPlayer(key: string, leftPlayerAt: number | null, now: number): boolean {
  if (leftPlayerAt === null || now - leftPlayerAt > ESCAPE_WINDOW_MS) return false;
  return STAY_IN_PLAYER.has(key);
}
