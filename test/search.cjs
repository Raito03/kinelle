// Phase 2: search flow test on emulator-5556 WebView.
// Navigates to /?q=<title>, captures console + network for N ms, then dumps DOM state.
const http = require('http');
const PORT = 9226;
const query = process.argv[2] || 'Interstellar';
const waitMs = parseInt(process.argv[3] || '10000', 10);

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

(async () => {
  const url = await getTarget();
  const ws = await connect(url);
  const pending = new Map();
  const consoleMsgs = [];
  const failedReqs = [];
  const media = [];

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
      if (r.status >= 400) failedReqs.push(`HTTP ${r.status} :: ${r.url}`);
      const u = r.url || '';
      if (u.includes('imdb.iamidiotareyoutoo.com') || u.includes('justwatch')) {
        media.push({ status: r.status, url: u.slice(0, 140) });
      }
    } else if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };

  ws.send(JSON.stringify({ id: 0, method: 'Runtime.enable' }));
  ws.send(JSON.stringify({ id: 0, method: 'Network.enable' }));

  // Navigate to search URL
  await new Promise((resolve) => {
    pending.set(1, resolve);
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `location.href = '/?q=${encodeURIComponent(query)}'` } }));
  });

  await new Promise((r) => setTimeout(r, waitMs));

  const expr = `JSON.stringify((() => {
    const cards = [...document.querySelectorAll('[class*=CardActionArea]')];
    const chipTexts = [...document.querySelectorAll('[class*=MuiChip-label]')].map(c => c.textContent);
    return {
      url: location.pathname + location.search,
      h1: document.querySelector('h1')?.textContent || null,
      heading: [...document.querySelectorAll('h6')].map(h => h.textContent).slice(0,3),
      cardCount: cards.length,
      firstCards: cards.slice(0,6).map(c => ({ text: c.innerText.replace(/\\n/g,' | ').slice(0,90) })),
      chips: chipTexts.slice(0,10),
      skeletons: document.querySelectorAll('[class*=MuiSkeleton]').length,
      loadingText: document.body.innerText.includes('Searching...'),
      noSignal: document.body.innerText.includes('No signal found'),
      bodyLen: document.body.innerText.length,
    };
  })())`;

  const result = await new Promise((resolve) => {
    pending.set(99, resolve);
    ws.send(JSON.stringify({ id: 99, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } }));
  });
  const value = result && result.result && result.result.result ? result.result.result.value : null;

  console.log(JSON.stringify({ value: value ? JSON.parse(value) : null, media, failedReqs, consoleMsgs }, null, 2));
  ws.close();
  process.exit(0);
})().catch((e) => {
  console.error('CDP ERROR:', e.message);
  process.exit(1);
});
