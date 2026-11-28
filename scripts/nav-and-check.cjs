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
  const settle = parseInt(process.argv[3] || '5000', 10);
  if (!target) { console.error('usage: nav-and-check.cjs <url> [settleMs]'); process.exit(1); }

  const pages = await fetchJson('/json/list');
  const page = pages.find((p) => p.type === 'page' && p.url && p.url.startsWith('http://localhost'));
  if (!page) { console.error('NO PAGE'); process.exit(1); }
  console.log('BEFORE:', page.url);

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

  // Wait for load lifecycle on the navigate
  const loaded = new Promise((resolve) => {
    function onMsg(raw) {
      const msg = JSON.parse(raw.toString());
      if (msg.method === 'Page.loadEventFired') resolve();
    }
    ws.on('message', onMsg);
  });
  await send('Page.enable');
  const nav = await send('Page.navigate', { url: target });
  console.log('NAV result:', JSON.stringify(nav.result));
  await Promise.race([loaded, new Promise((r) => setTimeout(r, settle + 5000))]);
  await new Promise((r) => setTimeout(r, settle));

  const state = await send('Runtime.evaluate', {
    expression: `JSON.stringify({
      url: location.href,
      title: document.title,
      iframeCount: document.querySelectorAll('iframe').length,
      iframes: Array.from(document.querySelectorAll('iframe')).map(f => f.src),
    })`,
    returnByValue: true,
  });
  console.log('STATE FULL:', JSON.stringify(state, null, 2));

  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
