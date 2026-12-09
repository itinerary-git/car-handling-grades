// List auto motor und sport measurements found in the owner-grabbed articles (data/raw/refs/auto-motor-und-sport.de, GrabTxt),
// so Claude can add new cars to data/ams_tests.json (facts + source URL only, never the article text).
//   node scripts/ams_extract.mjs           rows whose article URL + car are not in data/ams_tests.json yet
//   node scripts/ams_extract.mjs --all     every row
// Reads the "technische-daten" tables (header line, then "- <car>: <value>" lines). Prose-only articles need a manual read.
import fs from 'fs';
const root = new URL("../", import.meta.url);
const dir = new URL("data/raw/refs/auto-motor-und-sport.de/", root);
const known = new Set(JSON.parse(fs.readFileSync(new URL("data/ams_tests.json", root), "utf8")).map((q) => q.url));
const all = process.argv.includes("--all");
const WANT = /^(Radstand|Bodenfreiheit|Leergewicht Testwagen|Slalom 18 m|Doppelter Spurwechsel|Spurwechsel|Reifen: vorn|Reifenmarke|Testdatum|Baujahr|Antriebsart|Antrieb)/;
const out = [];
for (const f of fs.readdirSync(dir)) {
  if (!/\.(txt|md)$/.test(f) || /^(index-)?2026/.test(f)) continue;
  const lines = fs.readFileSync(new URL(f, dir), 'utf8').split(/\r?\n/);
  const url = (lines.find(l => l.startsWith('url:')) || '').replace(/^url:\s*"?|"$/g, '');
  let header = null; const recs = {};
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) continue;
    const m = l.match(/^- (.+?): (.+)$/);
    const isHeaderish = !l.startsWith('- ') || (m && /^(mit|ohne|vollgetankt|Hersteller|vorn)/.test(m[2]));
    if (isHeaderish && !(m && recs.__cars?.has(m[1]))) { header = l.replace(/^- /, ''); continue; }
    if (m && header && WANT.test(header)) {
      (recs[m[1]] ||= {})[header] = m[2];
    }
    if (m && header && /^Grundpreis/.test(header)) (recs.__cars ||= new Set()).add(m[1]);
  }
  delete recs.__cars;
  if (!all && known.has(url)) continue;
  for (const [car, v] of Object.entries(recs)) if (Object.keys(v).some((k) => /Slalom|Spurwechsel/.test(k))) out.push({ file: f, url, car, ...v });
}
console.log(JSON.stringify(out, null, 1));
