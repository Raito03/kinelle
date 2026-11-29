/**
 * UI demo mode (`npm run build:demo`): fake catalog data, no network calls to
 * search, catalog, player or update services, and no playback. Only imported
 * when import.meta.env.MODE === 'demo', so it never ships in the real app.
 */

interface DemoTitle {
  imdb: string;
  tmdb: string;
  title: string;
  year: number;
  type: 'MOVIE' | 'SHOW';
  genres: string[];
  hue: number;
}

const TITLES: DemoTitle[] = [
  { imdb: 'tt9000001', tmdb: '900001', title: 'Neon Harbor', year: 2024, type: 'MOVIE', genres: ['Sci-Fi', 'Thriller'], hue: 190 },
  { imdb: 'tt9000002', tmdb: '900002', title: 'The Last Signal', year: 2023, type: 'SHOW', genres: ['Drama', 'Mystery'], hue: 30 },
  { imdb: 'tt9000003', tmdb: '900003', title: 'Midnight Static', year: 2022, type: 'MOVIE', genres: ['Horror'], hue: 350 },
  { imdb: 'tt9000004', tmdb: '900004', title: 'Paper Comets', year: 2021, type: 'MOVIE', genres: ['Comedy', 'Family'], hue: 50 },
  { imdb: 'tt9000005', tmdb: '900005', title: 'Cathedral of Rain', year: 2020, type: 'SHOW', genres: ['Fantasy', 'Drama'], hue: 270 },
  { imdb: 'tt9000006', tmdb: '900006', title: 'Velvet Engine', year: 2025, type: 'MOVIE', genres: ['Action', 'Adventure'], hue: 15 },
  { imdb: 'tt9000007', tmdb: '900007', title: 'Daybreak Radio', year: 2019, type: 'SHOW', genres: ['Romance', 'Drama'], hue: 205 },
  { imdb: 'tt9000008', tmdb: '900008', title: 'Ember Line', year: 2018, type: 'MOVIE', genres: ['Crime', 'Thriller'], hue: 25 },
  { imdb: 'tt9000009', tmdb: '900009', title: 'Glass Satellites', year: 2024, type: 'SHOW', genres: ['Sci-Fi'], hue: 165 },
  { imdb: 'tt9000010', tmdb: '900010', title: 'Quiet Voltage', year: 2023, type: 'MOVIE', genres: ['Documentary'], hue: 0 },
];

/** A poster drawn as SVG: gradient, title and a "DEMO" tag. */
function poster(t: DemoTitle, w = 300, h = 450): string {
  const words = t.title.toUpperCase().split(' ');
  const lines = words.map((word, i) => `<text x="24" y="${h - 90 + i * 34}" font-family="Montserrat,Arial" font-weight="800" font-size="30" fill="#fff">${word}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${t.hue},70%,30%)"/><stop offset="1" stop-color="hsl(${(t.hue + 60) % 360},60%,8%)"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/><circle cx="${w * 0.7}" cy="${h * 0.32}" r="${w * 0.28}" fill="hsl(${t.hue},90%,60%)" opacity=".35"/>
${lines}<text x="24" y="${h - 24}" font-family="monospace" font-size="16" fill="#fff" opacity=".7">${t.year} · DEMO</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function matches(query: string): DemoTitle[] {
  const q = query.trim().toLowerCase();
  const hits = TITLES.filter((t) => t.title.toLowerCase().includes(q) || t.genres.some((g) => g.toLowerCase().includes(q)));
  // Any other word still shows the full catalog, so every search demonstrates the grid
  return hits.length ? hits : q.startsWith('zz') ? [] : TITLES;
}

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

function justWatch(t: DemoTitle) {
  return {
    id: t.imdb, type: t.type, url: '', title: t.title, year: t.year,
    photo_url: [poster(t)], tmdbId: t.tmdb, imdbId: t.imdb, tomatoMeter: 60 + ((t.hue * 7) % 39),
  };
}

function meta(t: DemoTitle) {
  return {
    name: t.title,
    description: `A made-up ${t.genres[0].toLowerCase()} title for the StreamFlix UI demo. Real descriptions, cast and trailers come from the catalog in the app.`,
    genres: t.genres,
    cast: ['Avery Stone', 'Jordan Vale', 'Sam Okafor', 'Rin Takeda', 'Leah Moreno'],
    director: ['Demo Director'],
    runtime: t.type === 'SHOW' ? '48 min' : '1h 52m',
    imdbRating: (6 + ((t.hue % 30) / 10)).toFixed(1),
    releaseInfo: String(t.year),
    poster: poster(t),
    background: poster(t, 1280, 720),
    moviedb_id: t.tmdb,
    trailers: [],
  };
}

function fakeResponse(url: URL): Response {
  const byImdb = (id: string) => TITLES.find((t) => t.imdb === id);
  if (url.hostname === 'imdb.iamidiotareyoutoo.com') {
    if (url.pathname === '/justwatch') return json({ ok: true, description: matches(url.searchParams.get('q') ?? '').map(justWatch) });
    return json({ ok: false });
  }
  if (url.hostname === 'v3-cinemeta.strem.io') {
    const metaMatch = url.pathname.match(/\/meta\/\w+\/(tt\d+)\.json$/);
    if (metaMatch) {
      const t = byImdb(metaMatch[1]);
      return json(t ? { meta: meta(t) } : {});
    }
    return json({ metas: [] });
  }
  return new Response('Blocked in the UI demo', { status: 503 });
}

export function installDemo(): void {
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
    if (url.origin === location.origin) return realFetch(input, init);
    // Embed hosts are probed for reachability; pretend they're up so no fallback fires
    if (init?.mode === 'no-cors') return new Response(null, { status: 200 });
    return fakeResponse(url);
  };
  // Pretend this demo has already been seen continue-watching something
  try {
    if (!localStorage.getItem('peachifyProgress')) {
      const t = TITLES[1];
      localStorage.setItem('peachifyProgress', JSON.stringify({
        [t.tmdb]: { id: Number(t.tmdb), type: 'tv', title: t.title, poster_path: '', progress: { watched: 1300, duration: 2880 }, season: 1, episode: 3, last_updated: Date.now() },
      }));
    }
  } catch {
    // storage blocked: Continue Watching just starts empty
  }
}
