// Reload the continue-watching page, wait, then dump state.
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

  await send('Page.enable');
  // Listen for load — set up a one-shot
  await new Promise((resolve) => {
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.method === 'Page.loadEventFired') resolve();
    });
    send('Page.navigate', { url: 'http://localhost/continue-watching' }).catch(() => resolve());
  });

  // Wait extra for React render
  await new Promise((r) => setTimeout(r, 4000));

  const r = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const ls = localStorage.getItem('peachifyProgress');
        const data = ls ? JSON.parse(ls) : {};
        const root = document.getElementById('root');
        return JSON.stringify({
          url: location.href,
          storageKeys: Object.keys(data),
          rootChildCount: root ? root.children.length : 0,
          rootTextSnippet: root ? (root.innerText || '').substring(0, 600) : null,
          headings: Array.from(document.querySelectorAll('h1,h2,h3')).map(h => h.tagName + ': ' + h.textContent.substring(0, 80)),
          errorOverlay: !!document.querySelector('[class*="error"], [class*="Error"]'),
        }, null, 2);
      })()
    `,
    returnByValue: true,
  });
  console.log(r.result.result.value);
  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
