// Debug what's on continue-watching.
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
        const ls = localStorage.getItem('peachifyProgress');
        const data = ls ? JSON.parse(ls) : {};
        return JSON.stringify({
          url: location.href,
          storageKeys: Object.keys(data),
          bodyHtmlSnippet: document.body.innerHTML.substring(0, 800),
          h1: document.querySelector('h1') ? document.querySelector('h1').textContent : null,
          h2: document.querySelector('h2') ? document.querySelector('h2').textContent : null,
          rootText: document.body.innerText.substring(0, 500),
        }, null, 2);
      })()
    `,
    returnByValue: true,
  });
  console.log(r.result.result.value);
  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
