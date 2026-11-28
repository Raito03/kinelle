// Test all candidate paths to see which routes the app handles.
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
  await send('Runtime.enable');
  await send('Page.enable');

  const paths = ['/', '/home', '/continue-watching', '/continue', '/continueWatching', '/watchlist', '/favorites', '/settings', '/profile', '/search'];
  for (const p of paths) {
    await send('Page.navigate', { url: 'http://localhost' + p });
    await new Promise((r) => setTimeout(r, 2500));
    const r = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const root = document.getElementById('root');
          return JSON.stringify({
            url: location.href,
            children: root ? root.children.length : -1,
            h1: (document.querySelector('h1') || {}).textContent || null,
            h2: (document.querySelector('h2') || {}).textContent || null,
            firstHeading: (document.querySelector('h1,h2,h3') || {}).textContent || null,
          });
        })()
      `,
      returnByValue: true,
    });
    console.log(p.padEnd(22), '→', r.result.result.value);
  }
  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
