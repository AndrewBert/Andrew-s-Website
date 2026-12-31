// Works the page with key presses only, as the glasses do, for every recipe in recipes/.
// Run it after any change to index.html:
//   cd glasses && npm install jsdom && node test.mjs
// It can't see the screen. Look at the text fit yourself, in a 600 by 600 window.
import { readFileSync, readdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';
const at = f => new URL(f, import.meta.url), text = f => readFileSync(at(f), 'utf8');
const html = text('index.html'), wait = ms => new Promise(r => setTimeout(r, ms));
let failed = 0, passed = 0, file = '';
const ok = (yes, what) => { if (yes) passed++; else { failed++; console.log('FAILED: ' + what); } };

async function open(store = {}) {
  const errors = []; let skipped = 0;
  const { window: w } = new JSDOM(html, { runScripts: 'dangerously', url: 'https://page.test/glasses/', pretendToBeVisual: true, beforeParse(w) {
    w.matchMedia = () => ({ matches: true }); // a square view, so the page acts as on the glasses
    for (const k in store) w.localStorage.setItem(k, store[k]);
    const now = w.Date.now.bind(w.Date), every = w.setInterval.bind(w);
    w.Date.now = () => now() + skipped;
    w.setInterval = (f, ms) => every(f, ms >= 5000 ? 300 : 50);
    w.fetch = async u => /version/.test(u) ? { ok: true, text: async () => '0' }
      : /api\.github/.test(u) ? { ok: false, status: 403, headers: { get: () => '0' }, text: async () => '' }
      : { ok: true, text: async () => file };
    w.said = []; w.SpeechSynthesisUtterance = function (t) { this.t = t; };
    w.speechSynthesis = { cancel() {}, speak(u) { w.said.push(u.t); } };
    w.addEventListener('error', e => errors.push(e.message));
  } });
  const d = w.document; await wait(250); // the page ignores a press in its first moment
 
  const labels = () => [...d.querySelectorAll('.acts button')].filter(b => !b.hidden).map(b => b.textContent);
  return {
    w, d, errors, labels,
    top: () => d.querySelector('.top span').textContent,
    title: () => d.querySelector('.app h2')?.textContent,
    marked: () => d.querySelector('.acts .on').textContent,
    skip: async ms => { skipped += ms; await wait(850); },
    key: async k => {
      const a = d.activeElement, go = a.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
      if (go && k === 'Enter' && a.tagName === 'BUTTON') a.click();
      await wait(200);
    },
    store: () => Object.fromEntries(Object.entries(w.localStorage)),
  };
}

const names = readdirSync(at('recipes/')).filter(f => f.endsWith('.json')).map(f => 'recipes/' + f);
for (const name of ['recipe.json', ...names]) {
  file = text(name);
  const r = JSON.parse(file), n = r.steps.length, timed = r.steps.findIndex(s => s.minutes), p = await open();
  ok(p.title() === r.name, `${name}: the first screen shows the name`);

  // Ingredients: one move left, then every page of the list.
  await p.key('ArrowLeft'); ok(p.marked() === 'Ingredients', `${name}: one move left marks Ingredients`);
  const listed = [];
  for (let i = 0; i < 9; i++) { await p.key('Enter'); listed.push(...[...p.d.querySelectorAll('dt')].map(x => x.textContent)); if (p.marked() !== 'More') break; }
  ok(listed.join() === r.ingredients.map(i => i.item).join(), `${name}: the list shows every ingredient`);

  // Forward with Enter only. A timer step starts its timer, and Enter goes on.
  await p.key('Enter');
  for (let i = 0; i < n; i++) {
    const s = r.steps[i], where = `${name}, step ${i + 1}`;
    ok(p.top() === `Step ${i + 1} of ${n}` && p.title() === s.title, `${where}: it opens, with its title`);
    ok(p.d.querySelector('.amt').textContent.replace(/\s+/g, ' ') === (s.amounts || '').replace(/\s+/g, ' '), `${where}: its amounts show`);
    if (s.minutes) { ok(/^Start /.test(p.marked()), `${where}: Start is marked`); await p.key('Enter'); ok(p.d.getElementById('clock'), `${where}: the timer runs`); }
    ok(p.marked() === (i === n - 1 ? 'Done' : 'Next'), `${where}: Next is marked`);
    await p.key('Enter');
  }
  ok(p.top() === `All ${n} steps done`, `${name}: the last screen opens`);
  for (let i = n; i > 0; i--) { await p.key('ArrowLeft'); await p.key('Enter'); }
  ok(p.top() === `Step 1 of ${n}`, `${name}: Back goes all the way, one move and one press each`);

  if (timed >= 0) {
    while (p.top() !== `Step ${timed + 1} of ${n}`) await p.key('Enter');
    ok(p.labels().includes('Skip'), `${name}: Skip is there before the timer starts`);
    await p.key('Enter');
    await p.key('ArrowLeft'); await p.key('ArrowLeft'); ok(p.marked() === 'Reset', `${name}: two moves left mark Reset`);
    await p.key('Enter'); ok(!p.d.getElementById('clock') && /^Start /.test(p.marked()), `${name}: Reset stops the timer and brings Start back`);
    await p.key('Enter'); await p.skip(r.steps[timed].minutes * 60000 + 1000);
    ok(p.w.said.length === 1 && /^Time's up/.test(p.w.said[0]), `${name}: the timer speaks once at the end`);
    ok(timed === n - 1 || p.top() === `Step ${timed + 2} of ${n}`, `${name}: the next step opens when the timer ends`);
    // The page opened again keeps the step.
    const step = p.top().match(/\d+/)[0], q = await open(p.store());
    ok(q.marked() === `Step ${step}`, `${name}: opened again, the page offers the same step`); q.w.close();
  }
  ok(!p.errors.length, `${name}: no errors. ${p.errors}`); p.w.close();
}

// A correction changes the step on screen. A new recipe waits for the first screen.
file = text(names[0]);
const a = JSON.parse(file), p = await open();
await p.key('Enter'); await p.key('Enter');
a.steps[1].title = 'Corrected'; file = JSON.stringify(a); await wait(500);
ok(p.top().startsWith('Step 2') && p.title() === 'Corrected', 'a correction shows in place');
file = JSON.stringify({ ...a, id: 'another-dish', name: 'Another dish' }); await wait(500);
ok(p.title() === 'Corrected', 'a new recipe does not interrupt a step');
p.w.history.back(); await wait(200);
ok(p.title() === 'Another dish', 'the new recipe shows after the Back gesture'); p.w.close();

console.log(failed ? `${failed} checks failed, ${passed} passed` : `OK: all ${passed} checks passed, ${names.length} saved recipes`);
process.exit(failed ? 1 : 0);
