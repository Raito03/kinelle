// Eval-only pass on the settled player page (no navigation).
// Injects postMessage collector, waits, reads back iframe + protocol state.
const http = require('http');
const PORT = 9226;
const waitMs = parseInt(process.argv[2] || '12000', 10);

function getTarget() {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${PORT}/json`, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => {
        try {
          const t = JSON.parse(d).find((x) => x.type === 'page');
          t ? resolve(t.webSocketDebuggerUrl) : reject(new Error('no page'));
        } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const ws = await (async () => {
    const url = await getTarget();
    return new Promise((resolve, reject) => {
      const w = new WebSocket(url);
      w.onopen = () => resolve(w);
      w.onerror = () => reject(new Error('ws'));
    });
  })();
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const evalOnce = (id, expression) => new Promise((res) => {
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
  });

  // Inject collector now on the settled document.
  await evalOnce(1, `window.__msg=[];window.addEventListener('message',(e)=>{try{window.__msg.push({origin:e.origin,data:e.data})}catch(_){}});'ok'`);
  await sleep(waitMs);

  const expr = `JSON.stringify((() => {
    const ifr = document.querySelector('iframe');
    return {
      url: location.pathname + location.search,
      iframeSrc: ifr ? ifr.src : null,
      pageText: document.body.innerText.slice(0, 200),
      msgCount: (window.__msg||[]).length,
      msgs: (window.__msg||[]).map(m => ({o: m.origin, d: typeof m.data === 'string' ? m.data.slice(0,220) : JSON.stringify(m.data).slice(0,220)})).slice(0,12)
    };
  })())`;
  const out = await evalOnce(2, expr);
  const value = out.result && out.result.result ? out.result.result.value : null;
  console.log(JSON.stringify(value ? JSON.parse(value) : null, null, 2));
  ws.close();
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
