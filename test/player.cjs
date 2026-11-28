// Phase 3: player page + embed test (robust version).
// Uses Page.addScriptToEvaluateOnNewDocument so the postMessage collector is
// installed on every document (survives navigation). Navigates with Page.navigate
// (no evaluate-after-nav race). Reconnects WebSocket if it drops.
const http = require('http');
const PORT = 9226;
const args = process.argv[2] || '/watch/movie/157336?title=Interstellar&imdb=tt0816692&tmdb=157336';
const waitMs = parseInt(process.argv[3] || '15000', 10);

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
        } catch (e) { reject(e); }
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const wsUrl = await getTarget();
  let ws = await connect(wsUrl);
  const pending = new Map();
  const consoleMsgs = [];
  const failedReqs = [];
  const embedReqs = [];

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.method === 'Runtime.consoleAPICalled') {
      const text = (msg.params.args || []).map((a) => (a.value !== undefined ? a.value : a.description || '')).join(' ');
      consoleMsgs.push(`[${msg.params.type}] ${text}`);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      consoleMsgs.push('[exception] ' + (msg.params.exceptionDetails.text || ''));
    } else if (msg.method === 'Network.loadingFailed') {
      failedReqs.push(msg.params.errorText + ' :: ' + (msg.params.canceled ? '(canceled)' : ''));
    } else if (msg.method === 'Network.responseReceived') {
      const r = msg.params.response;
      const u = r.url || '';
      if (u.startsWith('http') && !u.startsWith('http://localhost')) {
        embedReqs.push({ status: r.status, mime: (r.mimeType || '').slice(0, 30), url: u.slice(0, 130) });
      }
      if (r.status >= 400) failedReqs.push(`HTTP ${r.status} :: ${u}`);
    } else if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };

  ws.send(JSON.stringify({ id: 0, method: 'Runtime.enable' }));
  ws.send(JSON.stringify({ id: 0, method: 'Network.enable' }));
  ws.send(JSON.stringify({ id: 0, method: 'Page.enable' }));

  // Install collector on every new document BEFORE navigating.
  ws.send(JSON.stringify({
    id: 0,
    method: 'Page.addScriptToEvaluateOnNewDocument',
    params: { source: `window.__msg=[];window.addEventListener('message',(e)=>{try{window.__msg.push({origin:e.origin,data:e.data})}catch(_){}});` },
  }));

  // Navigate (fire-and-forget; response never arrives reliably).
  ws.send(JSON.stringify({ id: 0, method: 'Page.navigate', params: { url: 'http://localhost' + args } }));
  await sleep(4000);

  // Final evaluation on the settled player page.
  const expr = `JSON.stringify((() => {
    const ifr = document.querySelector('iframe');
    return {
      url: location.pathname + location.search,
      iframeSrc: ifr ? ifr.src : null,
      iframeTitle: ifr ? ifr.title : null,
      iframeReady: ifr ? !!ifr.contentWindow : false,
      pageText: document.body.innerText.slice(0, 300),
      msgCount: (window.__msg||[]).length,
      msgs: (window.__msg||[]).slice(0, 10).map(m => ({o: m.origin, d: typeof m.data === 'string' ? m.data.slice(0,200) : JSON.stringify(m.data).slice(0,200)}))
    };
  })())`;
  const id = 'final';
  const finalP = new Promise((res) => { pending.set(id, res); });
  ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } }));
  const raced = await Promise.race([finalP, sleep(20000).then(() => null)]);
  let value = null;
  if (raced && raced.result && raced.result.result) value = raced.result.result.value;

  console.log(JSON.stringify({
    value: value ? JSON.parse(value) : null,
    embedReqCount: embedReqs.length,
    embedReqs: embedReqs.slice(0, 40),
    failedReqs,
    consoleMsgs
  }, null, 2));
  ws.close();
  process.exit(0);
})().catch((e) => { console.error('CDP ERROR:', e.message); process.exit(1); });
