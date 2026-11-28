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
  const target = process.argv[2];
  if (!target) { console.error('usage: navigate.cjs <url>'); process.exit(1); }

  const pages = await fetchJson('/json/list');
  const page = pages.find((p) => p.type === 'page' && p.url && p.url.startsWith('http://localhost'));
  if (!page) { console.error('NO PAGE'); process.exit(1); }
  console.log('PAGE before:', page.url);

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

  const nav = await send('Page.navigate', { url: target });
  console.log('Navigate:', JSON.stringify(nav.result));

  // Wait for load
  await new Promise((r) => setTimeout(r, 5000));

  const title = await send('Runtime.evaluate', { expression: 'document.title + " | " + location.href', returnByValue: true });
  console.log('After:', title.result.value);

  // Check iframes present
  const iframes = await send('Runtime.evaluate', {
    expression: `Array.from(document.querySelectorAll('iframe')).map(f => f.src)`,
    returnByValue: true,
  });
  console.log('Iframes:', JSON.stringify(iframes.result.value));

  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
