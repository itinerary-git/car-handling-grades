// Read the tyres KM77 used in each moose-tested version's own test page ("Neumáticos" row).
// Only pages not read yet are fetched, so update.mjs can call it every time.
// Output: data/km77_tires.json  { "<mediciones-propias path>": { size, model } | null }
import fs from 'node:fs';

const KM = 'https://www.km77.com';
const OUT = new URL('../data/km77_tires.json', import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (h) => h.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

// "245/35 R20 95Y NA0 XL / 305/30 R21 104Y NA0 XL Goodyear Eagle F1 Asymmetric 3"
// -> size = the tokens before the brand, model = from the brand on.
// Size/index/marking tokens (245/35, R20, 95Y, 95 W, ZR, (88Y), XL, NA0, MO, *, /, -) have no run of
// two lower-case letters; a brand word (Michelin, PIlot, BFGoodrich) does.
export function splitTires(s) {
  const toks = s.split(' ');
  const i = toks.findIndex((t) => /[a-z]{2}/.test(t));
  const clean = (x) => x.replace(/(\s*\/?\s*-)+$/, '');
  if (i < 0) return { size: clean(s), model: '' };
  return { size: clean(toks.slice(0, i).join(' ')), model: toks.slice(i).join(' ') };
}

// --resplit: re-split saved raw strings after changing splitTires, without fetching again
if (process.argv.includes('--resplit')) {
  const o = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  for (const v of Object.values(o)) if (v) Object.assign(v, splitTires(v.raw));
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1));
  process.exit(0);
}

let out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const cars = JSON.parse(fs.readFileSync(new URL('../data/km77_cars.json', import.meta.url), 'utf8'));
const todo = Object.entries(cars).filter(([k, v]) => v.moose_kmh && k.endsWith('/mediciones-propias') && !(k in out)).map(([k]) => k);
console.log('tires to read', todo.length);

let n = 0;
for (const p of todo) {
  let tires = null;
  try {
    const r = await fetch(KM + p, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) });
    if (r.ok) {
      const t = strip(await r.text());
      const raw = (t.match(/Neumáticos Medidas \(delanteros\/traseros\) Marca y modelo (.+?) (?:Cómo medimos|Otros datos|Errores|Prestaciones)/) || [])[1];
      if (raw) tires = { raw: raw.trim(), ...splitTires(raw.trim()) };
    }
  } catch {}
  out[p] = tires;
  if (++n % 50 === 0) { fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('tires', n); }
  await sleep(250 + Math.random() * 150);
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log('done tires', Object.values(out).filter(Boolean).length, '/', Object.keys(out).length);
