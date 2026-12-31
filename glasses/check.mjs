// Checks recipe.json before it goes live. Run: node glasses/check.mjs
// Or check another file: node glasses/check.mjs path/to/file.json
import { readFileSync, readdirSync } from 'node:fs';
const file = process.argv[2] || new URL('./recipe.json', import.meta.url);
const bad = [], warn = [];
let r;
try { r = JSON.parse(readFileSync(file, 'utf8')); }
catch (e) { console.log('STOP: not valid JSON. ' + e.message); process.exit(1); }
const str = x => typeof x === 'string' && x.trim() !== '';
if (!str(r.id)) bad.push('id is missing');
if (!str(r.name)) bad.push('name is missing');
else if (r.name.length > 32) warn.push('name is over 32 characters');
if (!r.source || !str(r.source.name) || !/^https:\/\//.test(r.source.url || '')) bad.push('source needs a name and an https url');
if (!Array.isArray(r.ingredients) || !r.ingredients.length) bad.push('ingredients is empty');
if (!Array.isArray(r.steps) || !r.steps.length) bad.push('steps is empty');
// "3 tbsp (54 g) tamari" is right. "3 tbsp tamari" gets a warning.
const noGrams = t => /\b(tbsp|tsp|cups?)\b(?!\s*\([\d.]+\s*g\))/i.test(t || '');
const said = (r.steps || []).map(s => `${s?.title} ${s?.amounts} ${s?.do}`).join(' ').toLowerCase();
for (const [n, i] of (r.ingredients || []).entries()) {
  if (!str(i?.item) || !str(i?.amount)) { bad.push(`ingredient ${n + 1} needs item and amount`); continue; }
  const words = i.item.toLowerCase().split(/[^a-zà-ÿ]+/).filter(w => w.length > 2 && !/^(fresh|dried|cooked|pitted|black|red|green|large|small|and|the)$/.test(w));
  if (words.length && !words.some(w => said.includes(w.replace(/s$/, '')))) bad.push(`no step names "${i.item}"`);
  if (noGrams(i.amount)) warn.push(`ingredient "${i.item}" has no grams beside its spoon or cup amount`);
  if (i.item.length + i.amount.length > 34) warn.push(`ingredient "${i.item}" is long; it will wrap or shrink`);
}
for (const [n, s] of (r.steps || []).entries()) {
  const at = `step ${n + 1}`;
  if (!str(s?.title) || !str(s?.do)) { bad.push(`${at} needs title and do`); continue; }
  if (s.amounts !== undefined && typeof s.amounts !== 'string') bad.push(`${at}: amounts must be text`);
  if (s.minutes !== undefined && !(typeof s.minutes === 'number' && s.minutes > 0)) bad.push(`${at}: minutes must be a number, such as 8`);
  if (s.minutes === undefined && /\b\d+\s*(min|minutes)\b/i.test(s.do)) warn.push(`${at} names minutes in its text but has no timer`);
  if (s.title.length > 24) warn.push(`${at}: title is over 24 characters`);
  if ((s.amounts || '').length > 95) warn.push(`${at}: amounts is over 95 characters`);
  if (noGrams(s.amounts)) warn.push(`${at}: a spoon or cup amount has no grams beside it`);
  if (s.do.length > 120) warn.push(`${at}: do is over 120 characters`);
}
if (/°\s*C\b|celsius/i.test(JSON.stringify(r))) bad.push('use Fahrenheit only');
// The next recipe replaces recipe.json, so the one in it needs a copy in recipes/.
if (!process.argv[2]) {
  const same = x => JSON.stringify({ ...x, id: '' }), dir = new URL('./recipes/', import.meta.url);
  let kept = false;
  try { kept = readdirSync(dir).filter(f => f.endsWith('.json')).some(f => same(JSON.parse(readFileSync(new URL(f, dir), 'utf8'))) === same(r)); }
  catch (e) { warn.push('a file in recipes/ could not be read. ' + e.message); }
  if (!kept) warn.push('recipes/ has no copy of this recipe as it is now. Save one after cooking: cp glasses/recipe.json glasses/recipes/<dish>.json');
}
for (const b of bad) console.log('STOP: ' + b);
for (const w of warn) console.log('Look: ' + w);
if (bad.length) process.exit(1);
console.log(`OK: ${r.name}, ${r.ingredients.length} ingredients, ${r.steps.length} steps, ${r.steps.filter(s => s.minutes).length} timers`);
