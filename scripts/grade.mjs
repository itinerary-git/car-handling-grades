// Assign each km77 moose-tested car to a wheelbase x ground-clearance grade and rank within each grade.
// Output: data/grades.json
import fs from 'node:fs';

const rd = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const cars = rd('../data/km77_dedup.json');
const manual = rd('../data/gc_manual.json');
const tires = fs.existsSync(new URL('../data/km77_tires.json', import.meta.url)) ? rd('../data/km77_tires.json') : {};
const drive = fs.existsSync(new URL('../data/km77_drive.json', import.meta.url)) ? rd('../data/km77_drive.json') : {};
const extra = fs.existsSync(new URL('../data/extra_cars.json', import.meta.url)) ? rd('../data/extra_cars.json') : [];

export const WB = ['~2599', '2600~2699', '2700~2799', '2800~2899', '2900~2999', '3000~'];
export const GC = ['~149', '150~174', '175~199', '200~'];
const wbBin = (w) => (w < 2600 ? 0 : w >= 3000 ? 5 : Math.floor((w - 2600) / 100) + 1);
const gcBin = (g) => (g < 150 ? 0 : g < 175 ? 1 : g < 200 ? 2 : 3);

const rows = [];
for (const c of [...cars, ...extra]) {
  const m = manual[c.version] || {};
  const wb = c.wheelbase_mm || m.wheelbase_mm;
  // gc_manual "override": unladen (manufacturer spec) value replaces a KM77 value that is not unladen (user rule 2026-11-15)
  const useManual = m.override && m.ground_clearance_mm;
  const gc = useManual ? m.ground_clearance_mm : c.ground_clearance_mm || m.ground_clearance_mm;
  if (!wb || !gc) continue;
  rows.push({
    name: c.version.replace(/&amp;/g, '&'),
    moose_kmh: c.moose_kmh,
    wheelbase_mm: wb,
    ground_clearance_mm: gc,
    gc_source: useManual ? m.gc_source : c.gc_source || (c.ground_clearance_mm ? 'km77' : m.gc_source),
    weight_kg: c.weight_kg || m.weight_kg || null,
    drive: drive[c.version.replace(/&amp;/g, '&')] || drive[c.version] || null,
    tires: (c.k && tires[c.k]) || c.tires || null,
    km77: c.k ? 'https://www.km77.com' + c.k : c.source,
    wb: wbBin(wb),
    gc: gcBin(gc),
  });
}
// same speed (user rule 2026-12-10, same order as the Autoview pick): drivetrain RWD > FWD > AWD (data/km77_drive.json, unknown last),
// then the shorter wheelbase, then the lighter car (unknown weight last)
const DRV = { R: 0, F: 1, A: 2 };
const byRank = (a, b) => b.moose_kmh - a.moose_kmh || (DRV[a.drive] ?? 3) - (DRV[b.drive] ?? 3) || a.wheelbase_mm - b.wheelbase_mm || (a.weight_kg || Infinity) - (b.weight_kg || Infinity);
const grid = WB.map((_, i) => GC.map((_, j) => rows.filter((r) => r.wb === i && r.gc === j).sort(byRank)));
fs.writeFileSync(new URL('../data/grades.json', import.meta.url), JSON.stringify({ WB, GC, grid }, null, 1));

if (process.argv.includes("--print")) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
  const g = grid[i][j];
  const top = g.slice(0, 3).map((r) => `${r.moose_kmh} ${r.name.slice(0, 45)} [${r.wheelbase_mm}/${r.ground_clearance_mm}${r.gc_source === 'km77' ? '' : '*'}]`);
  console.log(`W${i + 1}G${j + 1} (${WB[i]} / ${GC[j]}) n=${g.length}\n   ${top.join('\n   ')}`);
}
