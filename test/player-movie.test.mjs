import { connect, dump } from './cdp.mjs';

const cdp = await connect();
const steps = [];

// Reset server pref to 0 first so toggle test starts deterministic
await cdp.eval(`localStorage.setItem('streamflix_server_preference', '0')`);

// Navigate to Inception player
await cdp.navigateTo('http://localhost/watch/movie/27205?title=Inception&imdb=tt1375666&tmdb=27205');
await cdp.sleep(4000);

// Read server labels from the running app
const serverLabels = await cdp.eval(`(() => {
  const btn = [...document.querySelectorAll('button')].find(b => b.innerText.includes('Videasy') || b.innerText.includes('Server'));
  return btn ? btn.innerText : null;
})()`);
console.log('SERVER BTN:', JSON.stringify(serverLabels));

// Get the server button position (top-right area, DnsIcon)
const btnInfo = await cdp.eval(`(() => {
  const btns = [...document.querySelectorAll('button')];
  const b = btns.find(x => x.innerText.trim().length > 0 && x.innerText !== '');
  return null;
})()`);

// ServerToggle button: has non-empty text (current server label) + Dns icon, near top area
const KNOWN = ['Videasy','Peachify','VidLink','111Movies','VidSrc','2Embed','VidSrc 2','Viduki','Server'];
const findToggle = () => cdp.eval(`(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.innerText.trim() && x.innerText.trim().length < 40 && x.getBoundingClientRect().top < 100);
  if (!b) return null;
  const r = b.getBoundingClientRect();
  return { cx: Math.round(r.x+r.width/2), cy: Math.round(r.y+r.height/2), label: b.innerText };
})()`);
const toggle = await findToggle();
console.log('TOGGLE:', JSON.stringify(toggle));

if (toggle) {
  // Current iframe src (server 0)
  const iframe0 = await cdp.iframeInfo();
  steps.push({ name: 'server 0 Videasy', data: iframe0, failures: cdp.networkFailures.slice() });
  cdp.networkFailures = [];

  // Open menu
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: toggle.cx, y: toggle.cy, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: toggle.cx, y: toggle.cy, button: 'left', clickCount: 1 });
  await cdp.sleep(1200);

  // Read menu items
  const menuItems = await cdp.eval(`(() => {
    const items = [...document.querySelectorAll('.MuiMenuItem-root')];
    return items.map((m, i) => {
      const r = m.getBoundingClientRect();
      return { i, text: m.innerText.trim(), cx: Math.round(r.x+r.width/2), cy: Math.round(r.y+r.height/2) };
    });
  })()`);
  console.log('MENU ITEMS:', JSON.stringify(menuItems.map(m=>({i:m.i,text:m.text})), null, 1));

  if (menuItems.length > 0) {
    for (const item of menuItems) {
      // click server i
      await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: item.cx, y: item.cy, button: 'left', clickCount: 1 });
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: item.cx, y: item.cy, button: 'left', clickCount: 1 });
      await cdp.sleep(3500);
      const iframe = await cdp.iframeInfo();
      steps.push({ name: `server ${item.i} ${item.text}`, data: iframe, failures: cdp.networkFailures.slice() });
      cdp.networkFailures = [];
    }
  }
  // After menu done, also read final iframe state
}

console.log(dump(steps));
cdp.close();
