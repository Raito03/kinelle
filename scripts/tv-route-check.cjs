// Check what http://localhost actually serves, then probe /continue fully.
const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    http.get('http://localhost' + path, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data.substring(0, 600) }));
    }).on('error', reject);
  });
}

(async () => {
  for (const p of ['/', '/continue', '/continue-watching', '/settings', '/index.html']) {
    try {
      const r = await get(p);
      console.log(p.padEnd(22), r.status, 'len=' + r.body.length, 'first200:', r.body.substring(0, 200).replace(/\n/g, ' '));
    } catch (e) {
      console.log(p.padEnd(22), 'ERR', e.message);
    }
  }
})();
