// CDP helper for StreamFlix WebView on emulator-5556 (tcp:9226).
// Usage:
//   node scripts/cdp.mjs eval "JS expression"          -> Runtime.evaluate, prints JSON result
//   node scripts/cdp.mjs network "seconds"             -> enable Network, collect requests, print list
import fs from 'node:fs';

const targets = await (await fetch('http://localhost:9226/json/list')).json();
const page = targets.find((t) => t.type === 'page');
if (!page) {
  console.error('no page target found');
  process.exit(1);
}

const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
}

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method) {
    listeners.forEach((fn) => fn(msg));
  }
};

const listeners = new Set();
function onEvent(fn) {
  listeners.add(fn);
}

await new Promise((r, j) => {
  ws.onopen = r;
  ws.onerror = j;
});

const cmd = process.argv[2];

if (cmd === 'eval') {
  const expr = process.argv[3];
  await send('Runtime.enable');
  const res = await send('Runtime.evaluate', {
    expression: expr,
    returnByValue: true,
    awaitPromise: true,
  });
  console.log(JSON.stringify(res.result?.value ?? res, null, 2));
} else if (cmd === 'network') {
  const seconds = parseInt(process.argv[3] || '10', 10);
  await send('Network.enable');
  const requests = [];
  onEvent((msg) => {
    if (msg.method === 'Network.requestWillBeSent') {
      requests.push({
        url: msg.params.request.url,
        type: msg.params.type,
        method: msg.params.request.method,
      });
    }
  });
  await new Promise((r) => setTimeout(r, seconds * 1000));
  console.log(JSON.stringify(requests, null, 2));
} else if (cmd === 'probe') {
  const seconds = parseInt(process.argv[3] || '20', 10);
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Page.enable');
  const msgs = [];
  const requests = [];
  onEvent((msg) => {
    if (msg.method === 'Runtime.consoleAPICalled') {
      msgs.push({ type: 'console', text: msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200) });
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      msgs.push({ type: 'exception', text: (msg.params.exceptionDetails?.exception?.description ?? msg.params.exceptionDetails?.text).slice(0, 300) });
    }
    if (msg.method === 'Network.requestWillBeSent') {
      requests.push({ url: msg.params.request.url.slice(0, 160), type: msg.params.type });
    }
  });
  // hook parent-side message events (postMessage from iframe -> app shell)
  await send('Runtime.evaluate', {
    expression: `window.__msgLog = []; window.addEventListener('message', (e) => { try { window.__msgLog.push({ origin: e.origin, data: typeof e.data === 'string' ? e.data.slice(0, 250) : JSON.stringify(e.data).slice(0, 350) }); } catch (err) { window.__msgLog.push({ parseErr: String(err) }); } }); 'hooked'`,
    returnByValue: true,
  });
  await new Promise((r) => setTimeout(r, seconds * 1000));
  const res = await send('Runtime.evaluate', {
    expression: `JSON.stringify({ msgLog: window.__msgLog || [], consoleMsgs: ${'[]'}, iframes: [...document.querySelectorAll('iframe')].map(f => f.src) })`,
    returnByValue: true,
  });
  const hooked = JSON.parse(res.result.value);
  console.log(JSON.stringify({ postMessages: hooked.msgLog, iframes: hooked.iframes, network: requests, console: msgs }, null, 2));
} else if (cmd === 'console') {
  const seconds = parseInt(process.argv[3] || '10', 10);
  await send('Runtime.enable');
  const msgs = [];
  onEvent((msg) => {
    if (msg.method === 'Runtime.consoleAPICalled') {
      msgs.push({
        type: msg.params.type,
        text: msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '),
      });
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      msgs.push({ type: 'exception', text: msg.params.exceptionDetails?.exception?.description ?? msg.params.exceptionDetails?.text });
    }
  });
  await new Promise((r) => setTimeout(r, seconds * 1000));
  console.log(JSON.stringify(msgs, null, 2));
} else {
  console.error('unknown cmd: ' + cmd);
  process.exit(1);
}
ws.close();
process.exit(0);
