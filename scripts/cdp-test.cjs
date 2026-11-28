// Minimal CDP client: connect to WebView via WebSocket, run a few commands.
const http = require('http');

function fetchJson(path) {
  return new Promise((resolve, reject) => {
    http.get('http://localhost:9226' + path, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

(async () => {
  const pages = await fetchJson('/json/list');
  const page = pages.find((p) => p.type === 'page' && p.url && p.url.startsWith('http://localhost')) || pages.find((p) => p.type === 'page');
  if (!page) { console.error('NO PAGE', JSON.stringify(pages, null, 2)); process.exit(1); }
  console.log('PAGE:', page.url, page.title);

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
    return new Promise((resolve) => {
      const id = ++msgId;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  await new Promise((r) => ws.once('open', r));

  const result = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const raw = localStorage.getItem('peachifyProgress');
        return raw ? JSON.parse(raw) : null;
      })()
    `,
    returnByValue: true,
  });
  console.log('PEACHIFY:', JSON.stringify(result.result, null, 2));

  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
