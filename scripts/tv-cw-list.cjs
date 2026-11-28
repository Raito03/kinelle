// List focusables on current page (continue-watching).
const http = require('http');
const WebSocket = require('ws');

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
  const pages = await fetchJson('/json/list');
  const page = pages.find((p) => p.type === 'page' && p.url && p.url.startsWith('http://localhost'));
  if (!page) { console.error('NO PAGE'); process.exit(1); }
  console.log('PAGE:', page.url);
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let msgId = 0;
  const pending = new Map();
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.id != null && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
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

  const r = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const sel = 'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [role="button"], [role="link"], [role="tab"]';
        const els = Array.from(document.querySelectorAll(sel));
        const cards = document.querySelectorAll('[class*="Card"], [class*="card"]').length;
        const heading = (document.querySelector('h1') || {}).textContent || null;
        return JSON.stringify({
          url: location.href,
          heading,
          cardLike: cards,
          focusableCount: els.length,
          items: els.map((e, i) => {
            const r = e.getBoundingClientRect();
            return {
              i,
              tag: e.tagName,
              text: (e.textContent || '').substring(0, 40).trim(),
              tabIndex: e.tabIndex,
              role: e.getAttribute('role'),
              cls: (e.className || '').toString().substring(0, 60),
              rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
              outline: getComputedStyle(e).outline,
            };
          }).filter(e => e.rect.w > 0 && e.rect.h > 0),
        }, null, 2);
      })()
    `,
    returnByValue: true,
  });
  console.log(r.result.result.value);
  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
