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
  const messageType = process.argv[2] || 'PLAYER_EVENT';
  if (!['PLAYER_EVENT', 'MEDIA_DATA'].includes(messageType)) {
    console.error('usage: inject-event.cjs PLAYER_EVENT|MEDIA_DATA');
    process.exit(1);
  }

  const pages = await fetchJson('/json/list');
  const page = pages.find((p) => p.type === 'page' && p.url && p.url.startsWith('http://localhost'));
  if (!page) { console.error('NO PAGE'); process.exit(1); }
  console.log('PAGE:', page.url);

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

  // Read current state
  const before = await send('Runtime.evaluate', {
    expression: `JSON.stringify({
      url: location.href,
      iframeSrc: document.querySelector('iframe')?.src,
    })`,
    returnByValue: true,
  });
  console.log('BEFORE:', before.result.value);

  // Snapshot localStorage BEFORE
  const storageBefore = await send('Runtime.evaluate', {
    expression: `localStorage.getItem('peachifyProgress')`,
    returnByValue: true,
  });
  console.log('STORAGE BEFORE:', storageBefore.result.value?.substring(0, 200) + '...');

  // Inject a postMessage as if it came from the iframe.
  // We dispatch on the window, mimicking what the iframe would post.
  // For PLAYER_EVENT: must include event field, plus duration/currentTime/mediaType/tmdbId.
  // For MEDIA_DATA: must include the entry shape.
  let payload;
  if (messageType === 'PLAYER_EVENT') {
    payload = {
      type: 'PLAYER_EVENT',
      data: {
        event: 'timeupdate',
        currentTime: 1234,
        duration: 3600,
        tmdbId: 1396,
        mediaType: 'tv',
        season: 1,
        episode: 1,
      },
    };
  } else {
    // MEDIA_DATA — Videasy-style. Videasy sends data as JSON-string keyed by "tv-1396".
    payload = {
      type: 'MEDIA_DATA',
      data: JSON.stringify({
        'tv-1396': {
          id: 1396,
          mediaType: 'tv',
          type: 'tv',
          title: 'Breaking Bad',
          poster: 'https://image.tmdb.org/t/p/w300/anFx9aTOOYqgS3v7x3R84Kz67ly.jpg',
          background: 'https://image.tmdb.org/t/p/original/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
          progress: { duration: 3600, watched: 1234 },
          last_season_watched: 1,
          last_episode_watched: 1,
          show_progress: {
            s1e1: {
              season: '1',
              episode: '1',
              last_updated: Date.now(),
              progress: { watched: 1234, duration: 3600 },
            },
          },
        },
      }),
    };
  }

  // Dispatch as MessageEvent from iframe's origin (player.videasy.to)
  const dispatch = await send('Runtime.evaluate', {
    expression: `
      (function() {
        const iframe = document.querySelector('iframe');
        if (!iframe) return 'NO_IFRAME';
        const event = new MessageEvent('message', {
          data: ${JSON.stringify(JSON.stringify(payload))},
          origin: 'https://player.videasy.to',
          source: iframe.contentWindow,
        });
        window.dispatchEvent(event);
        return 'DISPATCHED ' + ${JSON.stringify(messageType)};
      })()
    `,
    returnByValue: true,
  });
  console.log('DISPATCH:', dispatch.result.value);

  // Wait briefly for any async handling
  await new Promise((r) => setTimeout(r, 1000));

  // Snapshot localStorage AFTER
  const storageAfter = await send('Runtime.evaluate', {
    expression: `localStorage.getItem('peachifyProgress')`,
    returnByValue: true,
  });
  console.log('STORAGE AFTER:', storageAfter.result.value?.substring(0, 500) + '...');

  // Compare Breaking Bad entry's progress.duration
  const bbProgress = await send('Runtime.evaluate', {
    expression: `(() => {
      const data = JSON.parse(localStorage.getItem('peachifyProgress') || '{}');
      const bb = data['1396'];
      return JSON.stringify({
        rootDuration: bb?.progress?.duration,
        rootWatched: bb?.progress?.watched,
        s1e1Duration: bb?.show_progress?.s1e1?.progress?.duration,
        s1e1Watched: bb?.show_progress?.s1e1?.progress?.watched,
      });
    })()`,
    returnByValue: true,
  });
  console.log('BB PROGRESS:', bbProgress.result.value);

  ws.close();
})().catch((e) => { console.error(e); process.exit(1); });
