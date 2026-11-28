// Variant: dump full result + exception details.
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

  const r = await send('Runtime.evaluate', {
    expression: `
      (function() {
        const NOW = Date.now();
        const raw = localStorage.getItem('peachifyProgress');
        const data = raw ? JSON.parse(raw) : {};
        data['157336'] = {
          tmdb_id: '157336', media_type: 'movie', title: 'Interstellar', type: 'movie',
          poster_path: '/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg',
          backdrop_path: '/rAiYTfKGqDCRIIqo6s9BNVxSzP8.jpg',
          progress: { duration: 9000, watched: 5400, last_updated: NOW },
          last_updated: NOW,
        };
        data['1396'] = {
          tmdb_id: '1396', media_type: 'tv', title: 'Breaking Bad', type: 'tv',
          poster_path: '/ggFHVNu6YYI5L9pCfOacjizRGt.jpg',
          backdrop_path: '/tsRy63Mu8etL1XaOv9rVYEQypROD7P.jpg'.replace(/Mu8etL1/, 'Mu5cu8etL1'),
          progress: { duration: 2700, watched: 1620, last_updated: NOW },
          season: '1', episode: '1',
          last_season_watched: '1', last_episode_watched: '1',
          show_progress: {
            s1e1: { season: '1', episode: '1', last_updated: NOW,
                    progress: { watched: 1620, duration: 2700 } },
          },
          last_updated: NOW,
        };
        data['66732'] = {
          tmdb_id: '66732', media_type: 'tv', title: 'Stranger Things', type: 'tv',
          poster_path: '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
          backdrop_path: '/56v2KjBlU4XaOv9rVYEQypROD7P.jpg',
          progress: { duration: 3000, watched: 1200, last_updated: NOW },
          season: '1', episode: '1',
          last_season_watched: '1', last_episode_watched: '1',
          show_progress: {
            s1e1: { season: '1', episode: '1', last_updated: NOW,
                    progress: { watched: 1200, duration: 3000 } },
          },
          last_updated: NOW,
        };
        localStorage.setItem('peachifyProgress', JSON.stringify(data));
        return 'OK keys=' + Object.keys(data).join(',');
      })()
    `,
    returnByValue: true,
  });
  console.log('FULL:', JSON.stringify(r, null, 2));
  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
