// TV DPAD navigation test: read current focused element, send DPAD keys, report focus changes.
const http = require('http');

function fetchJson(path) {
  return new Promise((resolve, reject) => {
    http.get('http://localhost:9226' + path, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}

(async () => {
  const action = process.argv[2] || 'snapshot';
  const pages = await fetchJson('/json/list');
  const page = pages.find((p) => p.type === 'page' && p.url && p.url.startsWith('http://localhost'));
  if (!page) { console.error('NO PAGE'); process.exit(1); }
  console.log('PAGE:', page.url);

  const WebSocket = require('ws');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let msgId = 0;
  const pending = new Map();
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.id != null && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  });
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++msgId;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error('timeout ' + method)); } }, 30000);
    });
  }
  await new Promise((r) => ws.once('open', r));

  async function evalJs(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    if (r.result?.exceptionDetails) {
      console.error('EX:', r.result.exceptionDetails.text, r.result.exceptionDetails.exception?.description);
      return null;
    }
    return r.result?.result?.value;
  }

  async function snapshot(label) {
    const snap = await evalJs(`(() => {
      const a = document.activeElement;
      if (!a) return { focused: null };
      const r = a.getBoundingClientRect ? a.getBoundingClientRect() : null;
      return {
        focused: {
          tag: a.tagName,
          id: a.id || null,
          cls: a.className?.toString().substring(0, 80) || null,
          text: (a.textContent || '').substring(0, 50).trim(),
          href: a.href || null,
          type: a.type || null,
          role: a.getAttribute('role') || null,
          ariaLabel: a.getAttribute('aria-label') || null,
          rect: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null,
        },
        url: location.href,
        bodyOverflow: getComputedStyle(document.body).overflow,
        focusedOutline: a ? getComputedStyle(a).outline : null,
      };
    })()`);
    console.log('---', label, '---');
    console.log(JSON.stringify(snap, null, 2));
    return snap;
  }

  async function dpad(key) {
    // Synthesize a real keyboard event for DPAD keys — Chrome WebView routes to JS.
    // Also dispatch native via Input.dispatchKeyEvent for completeness.
    const codeMap = {
      ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight',
      Enter: 'Enter', Back: 'Escape', Escape: 'Escape', Tab: 'Tab',
    };
    const code = codeMap[key] || key;
    // CDP Input.dispatchKeyEvent — keys on Android WebView
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Tab','Escape'].includes(code)) {
      await send('Input.dispatchKeyEvent', {
        type: 'rawKeyDown',
        key: code,
        code,
        windowsVirtualKeyCode: code === 'ArrowUp' ? 38 : code === 'ArrowDown' ? 40 : code === 'ArrowLeft' ? 37 : code === 'ArrowRight' ? 39 : code === 'Enter' ? 13 : code === 'Tab' ? 9 : 27,
        nativeVirtualKeyCode: code === 'ArrowUp' ? 38 : code === 'ArrowDown' ? 40 : code === 'ArrowLeft' ? 37 : code === 'ArrowRight' ? 39 : code === 'Enter' ? 13 : code === 'Tab' ? 9 : 27,
      });
      await send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: code,
        code,
        windowsVirtualKeyCode: code === 'ArrowUp' ? 38 : code === 'ArrowDown' ? 40 : code === 'ArrowLeft' ? 37 : code === 'ArrowRight' ? 39 : code === 'Enter' ? 13 : code === 'Tab' ? 9 : 27,
        nativeVirtualKeyCode: code === 'ArrowUp' ? 38 : code === 'ArrowDown' ? 40 : code === 'ArrowLeft' ? 37 : code === 'ArrowRight' ? 39 : code === 'Enter' ? 13 : code === 'Tab' ? 9 : 27,
      });
    }
    // Also dispatch via window for React
    await evalJs(`(() => {
      const ev = new KeyboardEvent('keydown', { key: ${JSON.stringify(code)}, code: ${JSON.stringify(code)}, bubbles: true });
      window.dispatchEvent(ev);
      document.dispatchEvent(ev);
      if (document.activeElement) document.activeElement.dispatchEvent(ev);
      return true;
    })()`);
    await new Promise((r) => setTimeout(r, 200));
  }

  if (action === 'snapshot') {
    await snapshot('initial');
  } else if (action === 'dpad') {
    const keys = process.argv.slice(3);
    if (!keys.length) { console.error('usage: tv-nav-test.cjs dpad ArrowUp ArrowDown ...'); process.exit(1); }
    for (const k of keys) {
      await dpad(k);
      await snapshot('after ' + k);
    }
  } else if (action === 'list-focusables') {
    const list = await evalJs(`(() => {
      const sel = 'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [role="button"], [role="link"], [role="tab"]';
      const els = Array.from(document.querySelectorAll(sel));
      return els.map((e, i) => {
        const r = e.getBoundingClientRect();
        return {
          i,
          tag: e.tagName,
          text: (e.textContent || '').substring(0, 40).trim(),
          tabIndex: e.tabIndex,
          rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        };
      }).filter(e => e.rect.w > 0 && e.rect.h > 0);
    })()`);
    console.log(JSON.stringify(list, null, 2));
  } else if (action === 'go') {
    const url = process.argv[3];
    if (!url) { console.error('usage: tv-nav-test.cjs go <url>'); process.exit(1); }
    await send('Page.enable');
    await send('Page.navigate', { url });
    await new Promise((r) => setTimeout(r, 2500));
    await snapshot('after nav');
  }

  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
