// Minimal CDP driver for the StreamFlix WebView on emulator-5556 (forward: tcp:9226).
// Usage:
//   node test/cdp.js eval "<expr>"          -> Runtime.evaluate, print JSON value
//   node test/cdp.js reload "<expr>" [ms]    -> Page.reload, capture console+failed network
//                                               for ms (default 8000), then eval expr, print JSON
//   node test/cdp.js events <expr> [ms]      -> capture console+network events (no reload)
const http = require('http');

const PORT = 9226;

function getTarget() {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${PORT}/json`, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => {
        try {
          const targets = JSON.parse(d);
          const page = targets.find((t) => t.type === 'page');
          if (!page) return reject(new Error('no page target'));
          resolve(page.webSocketDebuggerUrl);
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.onopen = () => resolve(ws);
    ws.onerror = (e) => reject(new Error('ws error: ' + e.message));
  });
}

const mode = process.argv[2];
const expr = process.argv[3] || 'document.title';
const ms = parseInt(process.argv[4] || '8000', 10);

async function evaluate(ws, id, expression) {
  ws.send(JSON.stringify({
    id,
    method: 'Runtime.evaluate',
    params: { expression, returnByValue: true, awaitPromise: true },
  }));
}

(async () => {
  const url = await getTarget();
  const ws = await connect(url);
  const pending = new Map();
  const consoleMsgs = [];
  const failedReqs = [];

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.method === 'Runtime.consoleAPICalled') {
      const text = (msg.params.args || [])
        .map((a) => (a.value !== undefined ? a.value : a.description || ''))
        .join(' ');
      consoleMsgs.push(`[${msg.params.type}] ${text}`);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      consoleMsgs.push('[exception] ' + (msg.params.exceptionDetails.text || ''));
    } else if (msg.method === 'Network.loadingFailed') {
      failedReqs.push(msg.params.errorText + ' :: ' + (msg.params.canceled ? '(canceled)' : ''));
    } else if (msg.method === 'Network.responseReceived') {
      const r = msg.params.response;
      if (r.status >= 400) failedReqs.push(`HTTP ${r.status} :: ${r.url}`);
    } else if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };

  ws.send(JSON.stringify({ id: 0, method: 'Runtime.enable' }));
  ws.send(JSON.stringify({ id: 0, method: 'Network.enable' }));

  if (mode === 'reload') {
    ws.send(JSON.stringify({ id: 0, method: 'Page.enable' }));
    ws.send(JSON.stringify({ id: 0, method: 'Page.reload', params: { ignoreCache: true } }));
    await new Promise((r) => setTimeout(r, ms));
  } else if (mode === 'events') {
    await new Promise((r) => setTimeout(r, ms));
  }

  const result = await new Promise((resolve) => {
    pending.set(99, resolve);
    evaluate(ws, 99, expr);
  });
  const value = result && result.result && result.result.result ? result.result.result.value : null;

  console.log(JSON.stringify({ value, consoleMsgs, failedReqs }, null, 2));
  ws.close();
  process.exit(0);
})().catch((e) => {
  console.error('CDP ERROR:', e.message);
  process.exit(1);
});
