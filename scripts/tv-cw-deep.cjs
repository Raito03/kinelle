// Deep check: console errors, network failures, bundle loaded?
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
  const consoleMsgs = [];
  const netFails = [];
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.id != null && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
      const a = msg.params.args || [];
      consoleMsgs.push({ level: msg.params.type, text: a.map((x) => x.value || x.description || '').join(' ') });
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleMsgs.push({ level: 'exception', text: msg.params.exceptionDetails.text + ': ' + (msg.params.exceptionDetails.exception?.description || '') });
    }
    if (msg.method === 'Network.loadingFailed') {
      netFails.push({ reqId: msg.params.requestId, error: msg.params.errorText, type: msg.params.type });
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
  await send('Network.enable');
  await send('Log.enable');
  await send('Page.enable');

  // Hard reload — bypass cache
  await send('Page.reload', { ignoreCache: true });
  await new Promise((r) => setTimeout(r, 5000));

  const r = await send('Runtime.evaluate', {
    expression: `
      (() => {
        const scripts = Array.from(document.scripts).map(s => ({ src: s.src, inlineLen: (s.textContent || '').length }));
        const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(l => l.href);
        return JSON.stringify({
          url: location.href,
          rootChildren: document.getElementById('root') ? document.getElementById('root').children.length : -1,
          rootHTML: document.getElementById('root') ? document.getElementById('root').innerHTML.substring(0, 400) : null,
          scriptCount: scripts.length,
          scripts: scripts.slice(0, 20),
          stylesheets: links,
          reactReady: !!window.React,
          reactDOM: !!window.ReactDOM,
          bodyOuterStart: document.body.outerHTML.substring(0, 300),
        }, null, 2);
      })()
    `,
    returnByValue: true,
  });
  console.log('STATE:');
  console.log(r.result.result.value);
  console.log('\n--- CONSOLE (' + consoleMsgs.length + ') ---');
  for (const m of consoleMsgs) console.log('[' + m.level + ']', m.text.substring(0, 250));
  console.log('\n--- NET FAILS (' + netFails.length + ') ---');
  for (const f of netFails) console.log(JSON.stringify(f));
  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
