// Show rows of the owner-downloaded Teknikens Värld moose-test table (data/raw/refs/teknikensvarld.expressen.se/lists/*.csv,
// newest file) at 74 km/h or more that are not in data/tv_list.json yet, fastest first.
//   node scripts/tv_table.mjs [min km/h]
import fs from 'node:fs';
const root = new URL('../', import.meta.url);
const dir = new URL('data/raw/refs/teknikensvarld.expressen.se/lists/', root);
const min = Number(process.argv[2]) || 74;
const file = fs.readdirSync(dir).filter((f) => f.endsWith('.csv')).sort((a, b) => fs.statSync(new URL(a, dir)).mtimeMs - fs.statSync(new URL(b, dir)).mtimeMs).pop();
const cells = (l) => [...l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] ?? m[2]).replace(/""/g, '"'));
const rows = fs.readFileSync(new URL(file, dir), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map(cells);
const have = new Set(JSON.parse(fs.readFileSync(new URL('data/tv_list.json', root), 'utf8')).map((x) => x.row + '|' + x.year));
const todo = rows.filter(([car, year, , kmh]) => Number(kmh) >= min && !have.has(car + '|' + year)).sort((a, b) => b[3] - a[3]);
console.log(`${file}: ${rows.length} rows, ${todo.length} at ${min}+ km/h not in tv_list.json`);
for (const [car, year, damp, kmh] of todo) console.log(kmh, year, damp === 'Yes' ? '(damp) ' + car : car);
