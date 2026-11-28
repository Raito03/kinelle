// CDP driver for the StreamFlix WebView on emulator-5554.
// Dep-free: node 22 global WebSocket + fetch.
import { writeFileSync } from 'node:fs';

const WS = 'ws://localhost:9222/devtools/page/';
const PAGE_PORT = 9222;

export async function getPageTarget() {
  const r = await fetch(`http://localhost:${PAGE_PORT}/json`);
  const targets = await r.json();
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target found');
  return page;
}

export class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', (e) => reject(new Error('ws error')));
    });
    this.networkFailures = [];
    this.consoleErrors = [];
    this.ws.addEventListener('message', (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (p) { this.pending.delete(msg.id); msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result); }
        return;
      }
      if (msg.method === 'Network.loadingFailed') {
        this.networkFailures.push({ errorText: msg.params.errorText, type: msg.params.type, requestId: msg.params.requestId });
      }
      if (msg.method === 'Network.responseReceived') {
        const res = msg.params.response;
        if (res && res.status >= 400) {
          this.networkFailures.push({ status: res.status, url: (res.url || '').slice(0, 120), type: msg.params.type });
        }
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        this.consoleErrors.push({ detail: (msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text || '').slice(0, 200) });
      }
      if (msg.method === 'Log.entryAdded') {
        if (msg.params.entry.level === 'error') {
          this.consoleErrors.push({ log: (msg.params.entry.text || '').slice(0, 200) });
        }
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); reject(new Error(`timeout: ${method}`)); }
      }, 20000);
    });
  }
  async enableAll() {
    await this.send('Runtime.enable');
    await this.send('Network.enable');
    await this.send('Page.enable');
    await this.send('Log.enable');
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) return { __error: (r.exceptionDetails.exception?.description || '').slice(0, 300) };
    return r.result?.value;
  }
  async location() {
    return this.eval('({ href: location.href, path: location.pathname, search: location.search })');
  }
  async iframeInfo() {
    return this.eval(`(() => {
      const f = document.querySelector('iframe');
      if (!f) return null;
      return { src: f.src, hasTitle: !!f.title, w: f.offsetWidth, h: f.offsetHeight };
    })()`);
  }
  async screenshot(file) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    if (r && r.data) writeFileSync(file, Buffer.from(r.data, 'base64'));
    return file;
  }
  async sleep(ms) { await new Promise((res) => setTimeout(res, ms)); }
  async typeIntoInput(q) {
    // Real typing path: focus the text input, then insert text through the input pipeline.
    await this.eval(`(() => {
      const input = document.querySelector('input');
      if (!input) throw new Error('no input');
      input.focus();
      // clear existing
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, '');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await this.sleep(200);
    if (q) await this.send('Input.insertText', { text: q });
    await this.sleep(300);
  }
  async waitFor(expr, timeout = 15000, label = '') {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const v = await this.eval(expr);
      if (v && v !== 'undefined') return v;
      await this.sleep(250);
    }
    throw new Error(`waitFor timeout: ${label} — expr=${expr}`);
  }
  async navigateTo(href) {
    await this.send('Page.navigate', { url: href });
    await this.sleep(1500);
  }
  close() { try { this.ws.close(); } catch {} }
}

export async function connect() {
  const target = await getPageTarget();
  const cdp = new Cdp(target.webSocketDebuggerUrl);
  await cdp.enableAll();
  return cdp;
}

export function dump(steps) {
  const out = [];
  for (const s of steps) {
    out.push(`\n### ${s.name}`);
    if (s.data !== undefined) out.push(JSON.stringify(s.data, null, 1));
    if (s.failures?.length) out.push(`NETWORK FAILURES (${s.failures.length}):\n` + s.failures.slice(0, 10).map((f) => '  ' + JSON.stringify(f)).join('\n'));
  }
  return out.join('\n');
}
