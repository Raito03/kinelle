// Phase 5: TV DPAD navigation test via CDP WebSocket
import { WebSocket } from 'ws';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const WS_URL = 'ws://localhost:9445/devtools/page/2B8F22A26DEA408EF22B0E6D8F10E784';
const SCREENSHOT_DIR = join(process.cwd(), 'screenshots');

mkdirSync(SCREENSHOT_DIR, { recursive: true });

let msgId = 1;

function send(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = msgId++;
    const timeout = setTimeout(() => reject(new Error(`Timeout: ${method}`)), 10000);
    const handler = (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.id === id) {
        clearTimeout(timeout);
        ws.removeListener('message', handler);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    };
    ws.on('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function screenshot(ws, name) {
  const { data } = await send(ws, 'Page.captureScreenshot', { format: 'png' });
  const path = join(SCREENSHOT_DIR, `${name}.png`);
  writeFileSync(path, Buffer.from(data, 'base64'));
  console.log(`📸 ${path}`);
  return path;
}

// DPAD key codes for Android WebView
const KEYS = {
  DPAD_UP:    { key: 'ArrowUp',    code: 'ArrowUp',    windowsVirtualKeyCode: 19, androidKeycode: 19 },
  DPAD_DOWN:  { key: 'ArrowDown',  code: 'ArrowDown',  windowsVirtualKeyCode: 20, androidKeycode: 20 },
  DPAD_LEFT:  { key: 'ArrowLeft',  code: 'ArrowLeft',  windowsVirtualKeyCode: 21, androidKeycode: 21 },
  DPAD_RIGHT: { key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 22, androidKeycode: 22 },
  DPAD_CENTER:{ key: 'Enter',      code: 'Enter',      windowsVirtualKeyCode: 23, androidKeycode: 23 },
  BACK:       { key: 'Escape',     code: 'Escape',     windowsVirtualKeyCode: 4,  androidKeycode: 4 },
};

async function pressKey(ws, keyName) {
  const k = KEYS[keyName];
  if (!k) throw new Error(`Unknown key: ${keyName}`);

  // Use Input.dispatchKeyEvent with Android keycode
  await send(ws, 'Input.dispatchKeyEvent', {
    type: 'keyDown',
    key: k.key,
    code: k.code,
    windowsVirtualKeyCode: k.windowsVirtualKeyCode,
    nativeVirtualKeyCode: k.androidKeycode,
    commands: [`key${k.androidKeycode}`],
  });
  await send(ws, 'Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: k.key,
    code: k.code,
    windowsVirtualKeyCode: k.windowsVirtualKeyCode,
    nativeVirtualKeyCode: k.androidKeycode,
  });
  console.log(`  ⌨️  ${keyName}`);
}

async function getFocusedElement(ws) {
  const result = await send(ws, 'Runtime.evaluate', {
    expression: `JSON.stringify({
      tag: document.activeElement?.tagName,
      text: document.activeElement?.textContent?.trim().substring(0, 60),
      href: document.activeElement?.href || document.activeElement?.getAttribute('href'),
      className: document.activeElement?.className?.substring?.(0, 80),
      role: document.activeElement?.getAttribute('role'),
      ariaLabel: document.activeElement?.getAttribute('aria-label'),
      index: Array.from(document.querySelectorAll('*')).indexOf(document.activeElement),
      isTVMode: !!document.querySelector('[class*="tv-"]') || !!document.querySelector('.tv-layout'),
      bottomNav: !!document.querySelector('nav') || !!document.querySelector('[role="navigation"]'),
    })`,
    returnByValue: true,
  });
  return JSON.parse(result.result.value);
}

async function getPageState(ws) {
  const result = await send(ws, 'Runtime.evaluate', {
    expression: `JSON.stringify({
      url: location.href,
      title: document.title,
      focusableCount: document.querySelectorAll('[tabindex], button, a, input, [role="button"], [role="tab"], [role="menuitem"]').length,
      buttons: Array.from(document.querySelectorAll('button, [role="button"], [role="tab"]')).slice(0, 15).map(b => ({
        text: b.textContent?.trim().substring(0, 40),
        tag: b.tagName,
        role: b.getAttribute('role'),
        tabIndex: b.tabIndex,
        ariaLabel: b.getAttribute('aria-label'),
      })),
      inputs: Array.from(document.querySelectorAll('input')).map(i => ({
        placeholder: i.placeholder,
        type: i.type,
        value: i.value,
      })),
    })`,
    returnByValue: true,
  });
  return JSON.parse(result.result.value);
}

async function main() {
  console.log('🔗 Connecting to CDP WebSocket...');
  const ws = new WebSocket(WS_URL);
  await new Promise((resolve, reject) => {
    ws.on('open', resolve);
    ws.on('error', reject);
  });
  console.log('✅ Connected\n');

  // Enable domains
  await send(ws, 'Page.enable');
  await send(ws, 'Runtime.enable');
  await send(ws, 'DOM.enable');

  // --- Step 1: Initial state ---
  console.log('=== Step 1: Initial state ===');
  let state = await getPageState(ws);
  console.log(`  URL: ${state.url}`);
  console.log(`  Title: ${state.title}`);
  console.log(`  Focusable elements: ${state.focusableCount}`);
  console.log(`  Buttons: ${state.buttons.map(b => b.text || b.ariaLabel || b.role).join(', ')}`);
  console.log(`  Inputs: ${state.inputs.map(i => i.placeholder).join(', ')}`);

  let focus = await getFocusedElement(ws);
  console.log(`  Focused: <${focus.tag}> "${focus.text}" role=${focus.role}`);
  await screenshot(ws, 'phase5_initial');

  // --- Step 2: Navigate to Home first ---
  console.log('\n=== Step 2: Navigate to Home page ===');
  await send(ws, 'Runtime.evaluate', {
    expression: `window.location.href = '/'`,
  });
  await new Promise(r => setTimeout(r, 2000));
  state = await getPageState(ws);
  console.log(`  URL: ${state.url}`);
  focus = await getFocusedElement(ws);
  console.log(`  Focused: <${focus.tag}> "${focus.text}" role=${focus.role}`);
  await screenshot(ws, 'phase5_home');

  // --- Step 3: DPAD Down - should move focus to bottom nav ---
  console.log('\n=== Step 3: DPAD DOWN (hero → bottom nav) ===');
  for (let i = 0; i < 5; i++) {
    await pressKey(ws, 'DPAD_DOWN');
    await new Promise(r => setTimeout(r, 300));
  }
  focus = await getFocusedElement(ws);
  console.log(`  Focused: <${focus.tag}> "${focus.text}" role=${focus.role} ariaLabel=${focus.ariaLabel}`);
  await screenshot(ws, 'phase5_after_down');

  // --- Step 4: DPAD Left/Right - navigate bottom nav tabs ---
  console.log('\n=== Step 4: DPAD LEFT/RIGHT (bottom nav tabs) ===');
  await pressKey(ws, 'DPAD_LEFT');
  await new Promise(r => setTimeout(r, 300));
  focus = await getFocusedElement(ws);
  console.log(`  After LEFT: <${focus.tag}> "${focus.text}" role=${focus.role}`);

  await pressKey(ws, 'DPAD_LEFT');
  await new Promise(r => setTimeout(r, 300));
  focus = await getFocusedElement(ws);
  console.log(`  After LEFT: <${focus.tag}> "${focus.text}" role=${focus.role}`);

  await pressKey(ws, 'DPAD_RIGHT');
  await new Promise(r => setTimeout(r, 300));
  focus = await getFocusedElement(ws);
  console.log(`  After RIGHT: <${focus.tag}> "${focus.text}" role=${focus.role}`);

  await pressKey(ws, 'DPAD_RIGHT');
  await new Promise(r => setTimeout(r, 300));
  focus = await getFocusedElement(ws);
  console.log(`  After RIGHT: <${focus.tag}> "${focus.text}" role=${focus.role}`);
  await screenshot(ws, 'phase5_nav_right');

  // --- Step 5: DPAD Center - activate a nav tab ---
  console.log('\n=== Step 5: DPAD CENTER (activate tab) ===');
  // Navigate to Watching tab
  await pressKey(ws, 'DPAD_LEFT');
  await new Promise(r => setTimeout(r, 300));
  focus = await getFocusedElement(ws);
  console.log(`  Target: <${focus.tag}> "${focus.text}" role=${focus.role}`);

  await pressKey(ws, 'DPAD_CENTER');
  await new Promise(r => setTimeout(r, 1000));
  state = await getPageState(ws);
  console.log(`  After CENTER: URL=${state.url}`);
  focus = await getFocusedElement(ws);
  console.log(`  Focused: <${focus.tag}> "${focus.text}" role=${focus.role}`);
  await screenshot(ws, 'phase5_watching_tab');

  // --- Step 6: Navigate to Search tab ---
  console.log('\n=== Step 6: Navigate to Search tab ===');
  await pressKey(ws, 'DPAD_LEFT');
  await new Promise(r => setTimeout(r, 300));
  await pressKey(ws, 'DPAD_LEFT');
  await new Promise(r => setTimeout(r, 300));
  await pressKey(ws, 'DPAD_CENTER');
  await new Promise(r => setTimeout(r, 1000));
  state = await getPageState(ws);
  console.log(`  After CENTER: URL=${state.url}`);
  focus = await getFocusedElement(ws);
  console.log(`  Focused: <${focus.tag}> "${focus.text}" role=${focus.role}`);
  await screenshot(ws, 'phase5_search_tab');

  // --- Step 7: DPAD Up - should focus search input ---
  console.log('\n=== Step 7: DPAD UP (search input focus) ===');
  await pressKey(ws, 'DPAD_UP');
  await new Promise(r => setTimeout(r, 300));
  focus = await getFocusedElement(ws);
  console.log(`  Focused: <${focus.tag}> "${focus.text}" placeholder=${focus.ariaLabel}`);
  await screenshot(ws, 'phase5_search_input');

  // --- Step 8: Search a movie via DPAD ---
  console.log('\n=== Step 8: Type "Batman" via DPAD (simulated input) ===');
  // On TV, search only triggers on Enter (no auto-search).
  // Navigate directly to search URL to simulate a completed search.
  await send(ws, 'Runtime.evaluate', {
    expression: `window.location.href = '/?q=Batman'`,
  });
  await new Promise(r => setTimeout(r, 3000));
  state = await getPageState(ws);
  console.log(`  URL: ${state.url}`);
  console.log(`  Buttons after search: ${state.buttons.map(b => b.text || b.ariaLabel).join(', ')}`);
  await screenshot(ws, 'phase5_batman_results');

  // --- Step 9: DPAD navigation through search results ---
  console.log('\n=== Step 9: DPAD navigation through search results ===');
  await pressKey(ws, 'DPAD_DOWN');
  await new Promise(r => setTimeout(r, 300));
  await pressKey(ws, 'DPAD_DOWN');
  await new Promise(r => setTimeout(r, 300));
  focus = await getFocusedElement(ws);
  console.log(`  Focused: <${focus.tag}> "${focus.text}" role=${focus.role}`);
  await screenshot(ws, 'phase5_results_focus');

  // Navigate right through cards
  await pressKey(ws, 'DPAD_RIGHT');
  await new Promise(r => setTimeout(r, 300));
  focus = await getFocusedElement(ws);
  console.log(`  After RIGHT: <${focus.tag}> "${focus.text}" role=${focus.role}`);

  await pressKey(ws, 'DPAD_RIGHT');
  await new Promise(r => setTimeout(r, 300));
  focus = await getFocusedElement(ws);
  console.log(`  After RIGHT: <${focus.tag}> "${focus.text}" role=${focus.role}`);
  await screenshot(ws, 'phase5_card_grid');

  // --- Step 10: Enter a card (DPAD_CENTER) ---
  console.log('\n=== Step 10: DPAD CENTER on card ===');
  // Go back to first card
  await pressKey(ws, 'DPAD_LEFT');
  await new Promise(r => setTimeout(r, 300));
  await pressKey(ws, 'DPAD_LEFT');
  await new Promise(r => setTimeout(r, 300));

  await pressKey(ws, 'DPAD_CENTER');
  await new Promise(r => setTimeout(r, 2000));
  state = await getPageState(ws);
  console.log(`  After CENTER: URL=${state.url}`);
  focus = await getFocusedElement(ws);
  console.log(`  Focused: <${focus.tag}> "${focus.text}" role=${focus.role}`);
  await screenshot(ws, 'phase5_player_page');

  // --- Step 11: BACK button ---
  console.log('\n=== Step 11: BACK button ===');
  await pressKey(ws, 'BACK');
  await new Promise(r => setTimeout(r, 1000));
  state = await getPageState(ws);
  console.log(`  After BACK: URL=${state.url}`);
  await screenshot(ws, 'phase5_after_back');

  // --- Summary ---
  console.log('\n=== Phase 5 DPAD Test Complete ===');
  console.log('Screenshots saved to screenshots/phase5_*.png');

  ws.close();
}

main().catch(e => { console.error('❌', e.message); process.exit(1); });
