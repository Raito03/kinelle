import { connect, dump } from './cdp.mjs';

const steps = [];
const results = [];

async function bodyHas(cdp, text) {
  return cdp.eval(`document.body.innerText.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`);
}

async function typeQuery(cdp, q) {
  // Real typing path: CDP Input.insertText → genuine React onChange → debounce → search
  await cdp.typeIntoInput(q);
  await cdp.sleep(q.trim() ? 3500 : 2000);
}

const cdp = await connect();

// 1. hero
const hero = await bodyHas(cdp, 'What do you want to watch?');
results.push(['hero-visible', hero]);
steps.push({ name: 'home hero state', data: { hero, path: (await cdp.location()).path } });
await cdp.screenshot('G:/streaming/project/test/shots/search_1_hero.png');

// 2. movie search
await typeQuery(cdp, 'inception');
const movieState = await cdp.eval(`(() => {
  const cards = [...document.querySelectorAll('button')].filter(b => b.getAttribute('aria-label') || (b.parentElement && b.parentElement.querySelector('img')));
  // CardActionArea renders as <button>; card images are img inside
  const cardsWithImg = [...document.querySelectorAll('button')].filter(b => b.querySelector('img'));
  const chips = [...document.querySelectorAll('.MuiChip-label')].map(c => c.innerText);
  return { cards: cardsWithImg.length, chips: chips.slice(0, 8), resultsLabel: document.body.innerText.includes('Results for') };
})()`);
results.push(['movie-results', movieState.cards > 0]);
steps.push({ name: 'movie search "inception"', data: movieState, failures: cdp.networkFailures.slice() });
cdp.networkFailures = [];
await cdp.screenshot('G:/streaming/project/test/shots/search_2_inception.png');

// 3. gibberish → no signal
await typeQuery(cdp, 'zzzzzzzzq');
const noRes = await bodyHas(cdp, 'No signal found');
results.push(['no-results', noRes]);
steps.push({ name: 'gibberish query', data: { noSignal: noRes } });
cdp.networkFailures = [];
await cdp.screenshot('G:/streaming/project/test/shots/search_3_nosignal.png');

// 4. tv search
await typeQuery(cdp, 'breaking bad');
const tvState = await cdp.eval(`(() => {
  const cardsWithImg = [...document.querySelectorAll('button')].filter(b => b.querySelector('img'));
  const chips = [...document.querySelectorAll('.MuiChip-label')].map(c => c.innerText);
  return { cards: cardsWithImg.length, chips: chips.slice(0, 8) };
})()`);
results.push(['tv-results', tvState.cards > 0]);
steps.push({ name: 'tv search "breaking bad"', data: tvState, failures: cdp.networkFailures.slice() });
cdp.networkFailures = [];
await cdp.screenshot('G:/streaming/project/test/shots/search_4_breakingbad.png');

// 5. empty → hero back
await typeQuery(cdp, '');
const heroBack = await bodyHas(cdp, 'What do you want to watch?');
results.push(['clear->hero', heroBack]);
steps.push({ name: 'clear query returns to hero', data: { heroBack } });

cdp.close();
console.log(dump(steps));
console.log('\n\n=== CHECKLIST ===');
for (const [k, ok] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${k}`);
