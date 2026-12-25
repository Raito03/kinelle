/**
 * The player bridge, as the Android and desktop apps run it: injected into
 * every frame (Playwright's init script does the same). The fake player has a
 * real 130-second media element and its own "native" controls layer.
 */
import { expect, test, type Frame, type Page } from '@playwright/test';
import path from 'node:path';

const fakePlayer = `<!doctype html><body style="margin:0;background:#000">
<div style="position:relative;width:100vw;height:100vh">
  <video id="v" playsinline style="width:100%;height:100%"></video>
  <div id="native-controls" style="position:absolute;left:0;right:0;bottom:0;height:60px;background:#333;color:#fff">native controls</div>
</div>
<script>
  // 130 s of silence as WAV: long enough to count as the film
  const rate = 8000, n = rate * 130, buf = new ArrayBuffer(44 + n), d = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); d.setUint32(16, 16, true);
  d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate, true);
  d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true);
  new Uint8Array(buf, 44).fill(128);
  document.getElementById('v').src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
</script></body>`;

const notFound = '<!doctype html><body style="background:#000;color:#fff"><h1>Media not found</h1></body>';

async function setup(page: Page, pages: Record<string, string>) {
  await page.addInitScript({ path: path.resolve('public/player-bridge.js') });
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
  // Connectivity probes (see useServerScout) must look online
  await page.route(/(gstatic\.com|cloudflare\.com|google\.com)\/(generate_204|cdn-cgi\/trace)/, (route) => route.fulfill({ status: 204, body: '' }));
  await page.route('https://api.github.com/**', (route) => route.fulfill({ status: 404, json: {} }));
  for (const [host, body] of Object.entries(pages)) {
    await page.route(`https://${host}/**`, (route) => route.fulfill({ contentType: 'text/html', body }));
  }
  await page.addInitScript(() => sessionStorage.setItem('kinelle_splash_seen', '1'));
}

const playerFrame = (page: Page, host: string): Frame => {
  const f = page.frames().find((fr) => fr.url().includes(host));
  if (!f) throw new Error(`no ${host} frame`);
  return f;
};

test('Kinelle controls drive the player: one set of controls, seek, speed, subtitles', async ({ page }) => {
  await setup(page, { 'videasy.xyz': fakePlayer, 'viduki.net': fakePlayer });
  await page.goto('/watch/movie/102899?title=Ant-Man&imdb=tt0478970&tmdb=102899');

  // The scan finds the film on the first server and stops there
  const dock = page.getByRole('group', { name: 'Player controls' });
  await expect(dock).toBeVisible({ timeout: 20000 });
  await expect(page.getByText('Playing on Videasy')).toBeVisible();
  await expect(page.locator('iframe')).toHaveAttribute('src', /videasy\.xyz/);
  await expect(dock).toContainText('2:10');

  // The player's own controls are hidden; a tap layer sits over the video
  await expect(page.frameLocator('iframe').locator('#native-controls')).toBeHidden();
  await expect(page.getByTestId('tap-layer')).toBeVisible();

  const frame = playerFrame(page, 'videasy');
  const time = () => frame.evaluate(() => (document.getElementById('v') as HTMLVideoElement).currentTime);
  const before = await time();
  await page.getByRole('button', { name: 'Forward 10 seconds' }).click();
  await expect.poll(time).toBeGreaterThan(before + 8);

  await page.getByRole('button', { name: /Playback speed/ }).click();
  await page.getByRole('tabpanel').getByRole('button', { name: '2x', exact: true }).click();
  await expect.poll(() => frame.evaluate(() => (document.getElementById('v') as HTMLVideoElement).playbackRate)).toBe(2);

  // A subtitle file is drawn over the video by the bridge
  await page.getByRole('tab', { name: 'Subtitles' }).click();
  await page.locator('input[type=file]').setInputFiles({
    name: 'film.en.vtt',
    mimeType: 'text/vtt',
    buffer: Buffer.from('WEBVTT\n\n00:00:00.000 --> 00:02:10.000\nHello from a file\n'),
  });
  await expect(page.frameLocator('iframe').locator('[data-kinelle-subs]')).toHaveText('Hello from a file');
  await page.getByRole('tabpanel').getByRole('button', { name: 'Off', exact: true }).click();
  await expect(page.frameLocator('iframe').locator('[data-kinelle-subs]')).toBeHidden();

  // Keys work like VLC: [ slows down
  await page.getByRole('button', { name: 'Close player settings' }).click();
  await expect(page.locator('.MuiPopover-root')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Playback speed 2x' })).toBeVisible();
  await page.keyboard.press('[');
  await expect.poll(() => frame.evaluate(() => (document.getElementById('v') as HTMLVideoElement).playbackRate)).toBe(1.75);
});

test('the scan skips a server that says it has no such title, and remembers the one that does', async ({ page }) => {
  await setup(page, { 'videasy.xyz': notFound, 'viduki.net': fakePlayer });
  await page.goto('/watch/movie/102899?title=Ant-Man&imdb=tt0478970&tmdb=102899');
  await expect(page.locator('iframe')).toHaveAttribute('src', 'https://viduki.net/1/movie/102899', { timeout: 15000 });
  await expect(page.getByText('Playing on Viduki (Multi Server)')).toBeVisible({ timeout: 20000 });
  const remembered = await page.evaluate(() => JSON.parse(localStorage.getItem('kinelle_title_servers') || '{}'));
  expect(remembered['movie:102899']?.id).toBe('viduki-1');

  // Next time the title opens straight on that server
  await page.goto('/watch/movie/102899?title=Ant-Man&imdb=tt0478970&tmdb=102899');
  await expect(page.locator('iframe')).toHaveAttribute('src', 'https://viduki.net/1/movie/102899');
});

test.describe('on a touch phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('a tap brings the controls back and they stay; another tap hides them', async ({ page }) => {
    await setup(page, { 'videasy.xyz': fakePlayer });
    await page.goto('/watch/movie/102899?title=Ant-Man&imdb=tt0478970&tmdb=102899');
    const dock = page.getByRole('group', { name: 'Player controls' });
    await expect(dock).toBeVisible({ timeout: 20000 });
    const shown = () => dock.evaluate((el) => Number(getComputedStyle(el.parentElement!).opacity));

    // Playing and left alone: the controls fade
    await expect.poll(shown, { timeout: 10000 }).toBe(0);
    await page.getByTestId('tap-layer').tap({ position: { x: 195, y: 420 } });
    await expect.poll(shown).toBe(1);
    await page.waitForTimeout(1500);
    expect(await shown()).toBe(1);

    // Pressing a control keeps them up while choosing
    await page.getByRole('button', { name: /Playback speed/ }).tap();
    await expect(page.getByRole('tab', { name: 'Speed' })).toBeVisible();
    await page.waitForTimeout(5000);
    await expect(page.getByRole('tab', { name: 'Speed' })).toBeVisible();
    await page.getByRole('button', { name: 'Close player settings' }).tap();
    await expect(page.locator('.MuiPopover-root')).toHaveCount(0);

    await page.waitForTimeout(400);
    await page.getByTestId('tap-layer').tap({ position: { x: 195, y: 420 } });
    await expect.poll(shown).toBe(0);
  });
});
