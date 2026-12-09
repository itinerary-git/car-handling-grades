// Build report/index.html (artifact page), public/index.html, public/autoview.html (owner-only Autoview input)
// and data/all_cars.csv from data/grades.json.
import fs from 'node:fs';
import { compareAutoview } from './autoview_compare.mjs';
import { expandVideos, LEVELS } from './autoview_lib.mjs';
import { loadQr, qrInputRows } from './qr_lib.mjs';
import { loadTv, tvInputRows } from './tv_lib.mjs';
import { amsWantedRows } from './ams_lib.mjs';

const root = new URL('../', import.meta.url);
const MIN_KMH = 78; // user rule: drop cars at or below 77 km/h
const src = JSON.parse(fs.readFileSync(new URL('data/grades.json', root), 'utf8'));
const { WB, GC } = src;
const grid = src.grid.map((row) => row.map((c) => c.filter((r) => r.moose_kmh >= MIN_KMH)));
const mentions = JSON.parse(fs.readFileSync(new URL('data/peer_mentions.json', root), 'utf8'));
const qrExpected = JSON.parse(fs.readFileSync(new URL('data/qr_expected.json', root), 'utf8'));
const av = compareAutoview(src.grid, MIN_KMH);
// Quattroruote stability-test speeds read from the video screens (owner-picked cars), placed by the car's own specs
const qrData = loadQr();
const qrMeasured = qrData.measured;
const qrMeasuredIds = new Set(qrMeasured.map((q) => q.id));
const QR_MIN = { dry: 102, wet: 78 }; // user rule 2026-11-22: shown if dry >= 102 OR wet >= 78
// Teknikens Värld moose-test speeds (highest pass without hitting a cone), placed by the car's own specs
const tvData = loadTv();
// auto motor und sport 18 m slalom / double lane change (with ESP), from articles the owner grabbed (data/raw/refs) -> data/ams_tests.json
const amsData = JSON.parse(fs.readFileSync(new URL('data/ams_tests.json', root), 'utf8'));
const TV_MIN_KMH = 74; // user rule 2026-11-22: show Teknikens Värld cars at 74 km/h or more only (was 73)
const wbBin = (w) => (w < 2600 ? 0 : w >= 3000 ? 5 : Math.floor((w - 2600) / 100) + 1);
const gcBin = (g) => (g < 150 ? 0 : g < 175 ? 1 : g < 200 ? 2 : 3);

const SHORT = [
  [/^Porsche 911 Turbo S Coupé \(2025/, 'Porsche 911 Turbo S (992.2)'],
  [/^Porsche 911 Turbo S Coupé \(2015/, 'Porsche 911 Turbo S (991.2)'],
  [/^Ford Puma ST/, 'Ford Puma ST 1.5 EcoBoost'],
  [/^Ford Puma/, 'Ford Puma 1.0 EcoBoost MHEV'],
  [/^Ford Fiesta Active/, 'Ford Fiesta Active 1.5 TDCi'],
  [/^KIA Niro 1.6 GDi HEV/, 'Kia Niro 1.6 HEV (2세대)'],
  [/^Citroën ë-C3/, 'Citroën ë-C3'],
  [/^Toyota Yaris Cross/, 'Toyota Yaris Cross Hybrid'],
  [/^Volkswagen T-Cross/, 'Volkswagen T-Cross 1.0 TSI'],
  [/^SEAT Arona 1.0/, 'SEAT Arona 1.0 TSI'],
  [/^Peugeot 308 5p GT Line/, 'Peugeot 308 GT Line (T9)'],
  [/^Toyota C-HR 180H/, 'Toyota C-HR 2.0 Hybrid'],
  [/^Toyota C-HR Hybrid Advance/, 'Toyota C-HR 1.8 Hybrid'],
  [/^Skoda Karoq Sportline/, 'Skoda Karoq 1.5 TSI Sportline'],
  [/^KIA Sportage GT-line 1.6 T-GDI MHEV/, 'Kia Sportage 1.6 T-GDI 4x4 (NQ5)'],
  [/^Skoda Karoq Style 2.0 TDI/, 'Skoda Karoq 2.0 TDI 4x4'],
  [/^Opel Grandland X/, 'Opel Grandland X 1.2 Turbo'],
  [/^Renault Kadjar/, 'Renault Kadjar TCe 140'],
  [/^Ford Focus Berlina ST-Line 1.0 EcoBoost 92 kW \(125 CV\) \(2018/, 'Ford Focus 1.0 EcoBoost (Mk4)'],
  [/^Nissan LEAF 40/, 'Nissan Leaf 40 kWh (ZE1)'],
  [/^Ebro s800/, 'Ebro s800 PHEV'],
  [/^Renault Rafale/, 'Renault Rafale E-Tech 200'],
  [/^Skoda Kodiaq Selection/, 'Skoda Kodiaq 1.5 TSI mHEV (2세대)'],
  [/^Nissan X-Trail dCi/, 'Nissan X-Trail dCi 130 (T32)'],
  [/^Tesla Model 3 Tracción integral/, 'Tesla Model 3 Long Range AWD'],
  [/^Aiways U5/, 'Aiways U5'],
  [/^Tesla Model Y Gran/, 'Tesla Model Y Long Range AWD'],
  [/^Audi Q6 e-tron/, 'Audi Q6 e-tron quattro'],
  [/^BMW X3 xDrive20d/, 'BMW X3 xDrive20d (G01)'],
  [/^Audi Q5 2.0 TDI 140/, 'Audi Q5 2.0 TDI quattro (FY)'],
  [/^KIA Stinger/, 'Kia Stinger GT 3.3T AWD'],
  [/^Tesla Model S Plaid/, 'Tesla Model S Plaid'],
  [/^Mercedes-Benz E 220 d 4MATIC All-Terrain/, 'Mercedes E 220 d All-Terrain (S213)'],
  [/^KIA EV6/, 'Kia EV6 RWD 77 kWh'],
  [/^Audi e-tron Sportback/, 'Audi e-tron Sportback 50'],
  [/^Audi Q8/, 'Audi Q8 50 TDI'],
  [/^Mercedes-Benz EQE 350/, 'Mercedes EQE 350'],
  [/^Volkswagen Multivan/, 'Volkswagen Multivan eHybrid (T7)'],
  [/^Hyundai IONIQ 5/, 'Hyundai IONIQ 5 RWD 73 kWh'],
  [/^KIA EV9/, 'Kia EV9 AWD'],
  [/^BMW XM/, 'BMW XM'],
];
const short = (n) => (SHORT.find(([re]) => re.test(n)) || [null, n.replace(/\s*\(\d{4}[^)]*\)\s*$/, '')])[1];

// same-speed order shared by KM77 / Quattroruote picks (user rule 2026-12-10, same as the Autoview pick):
// drivetrain RWD > FWD > AWD (unknown last), then the shorter wheelbase, then the lighter car
const DRV = { R: 0, F: 1, A: 2 };
const tieOrder = (x, y) => (DRV[x.drive] ?? 3) - (DRV[y.drive] ?? 3) || (x.wb ?? 1e9) - (y.wb ?? 1e9) || (x.kg ?? 1e9) - (y.kg ?? 1e9);
const qrOut = (q) => ({ ...q, est: q.gc_source === 'km77' ? '' : q.gc_source.startsWith('verified') ? 'v' : 'e', url: 'https://www.youtube.com/watch?v=' + q.id });
const cells = grid.map((row, i) =>
  row.map((c, j) => {
    const top = c[0]?.moose_kmh;
    return {
      n: c.length,
      mentions: mentions.filter((m) => m.cell === `W${i + 1}G${j + 1}`),
      // user rule 2026-11-15: a video with measured speeds shows only the measured values, not the expected (amber dashed) note
      qr: qrExpected.filter((q) => q.cell === `W${i + 1}G${j + 1}` && !qrMeasuredIds.has((q.url.match(/v=([\w-]{11})/) || [])[1])),
      av: av.cells[i][j],
      // stability view (user rule 2026-12-10): Quattroruote wet double lane change, 78 km/h or more, the cell's top car only (1 car, tieOrder)
      qm: qrMeasured
        .filter((q) => q.wet_kmh >= QR_MIN.wet && wbBin(q.wb) === i && gcBin(q.gc) === j)
        .sort((a, b) => b.wet_kmh - a.wet_kmh || tieOrder(a, b))
        .slice(0, 1)
        .map(qrOut),
      // user rule: only the fastest Teknikens Värld car(s) of the cell
      tv: (() => {
        const inCell = tvData.measured.filter((q) => q.kmh >= TV_MIN_KMH && wbBin(q.wb) === i && gcBin(q.gc) === j);
        const best = Math.max(0, ...inCell.map((q) => q.kmh));
        return inCell.filter((q) => q.kmh === best).map((q) => ({ ...q, est: q.gc_source === 'km77' ? '' : q.gc_source.startsWith('verified') ? 'v' : 'e', url: 'https://www.youtube.com/watch?v=' + q.id }));
      })(),
      // user rule 2026-11-29: auto motor und sport, no minimum speed, only the cell's top slalom car and top lane-change car (ties all);
      // a car tested twice keeps its faster test only
      am: (() => {
        const inCell = amsData.filter((q) => wbBin(q.wb) === i && gcBin(q.gc) === j);
        const sl = Math.max(0, ...inCell.map((q) => q.slalom_kmh || 0));
        const ln = Math.max(0, ...inCell.map((q) => q.lane_kmh || 0));
        const seen = new Set();
        return inCell
          .filter((q) => (q.slalom_kmh && q.slalom_kmh === sl) || (q.lane_kmh && q.lane_kmh === ln))
          .sort((a, b) => (b.slalom_kmh || 0) - (a.slalom_kmh || 0) || (b.lane_kmh || 0) - (a.lane_kmh || 0))
          .filter((q) => !seen.has(q.car.replace(/\s*\([^)]*\)$/, '')) && seen.add(q.car.replace(/\s*\([^)]*\)$/, '')))
          .map((q) => ({ ...q, est: q.gc_source === 'km77' ? '' : q.gc_source.startsWith('verified') ? 'v' : 'e' }));
      })(),
      // agility view (user rule 2026-11-29): auto motor und sport 18 m slalom (with ESP), the cell's fastest only (ties all, no minimum)
      as: (() => {
        const inCell = amsData.filter((q) => q.slalom_kmh && wbBin(q.wb) === i && gcBin(q.gc) === j);
        const best = Math.max(0, ...inCell.map((q) => q.slalom_kmh));
        const seen = new Set();
        return inCell
          .filter((q) => q.slalom_kmh === best)
          .filter((q) => !seen.has(q.car.replace(/\s*\([^)]*\)$/, '')) && seen.add(q.car.replace(/\s*\([^)]*\)$/, '')))
          .map((q) => ({ ...q, est: q.gc_source === 'km77' ? '' : q.gc_source.startsWith('verified') ? 'v' : 'e' }));
      })(),
      // agility view (user rule 2026-12-10): Quattroruote dry lane change in a curve, 102 km/h or more, the cell's top car only (1 car, tieOrder)
      qa: qrMeasured
        .filter((q) => q.dry_kmh >= QR_MIN.dry && wbBin(q.wb) === i && gcBin(q.gc) === j)
        .sort((a, b) => b.dry_kmh - a.dry_kmh || tieOrder(a, b))
        .slice(0, 1)
        .map(qrOut),
      // user rule 2026-12-10: the cell's top KM77 car only (same speed: grade.mjs byRank order)
      winners: c.length ? [short(c[0].name)] : [],
      top: top ?? null,
      list: c.slice(0, 6).map((r) => ({
        name: r.name,
        kmh: r.moose_kmh,
        wb: r.wheelbase_mm,
        gc: r.ground_clearance_mm,
        kg: r.weight_kg,
        tires: r.tires ? { size: r.tires.size, model: r.tires.model } : null,
        est: r.gc_source === 'km77' ? '' : r.gc_source.startsWith('verified') ? 'v' : 'e',
        url: r.km77,
      })),
    };
  })
);

// CSV of every car
const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
const csv = ['grade,wheelbase_bin,clearance_bin,rank,moose_kmh,car,wheelbase_mm,ground_clearance_mm,clearance_source,km77_url'];
grid.forEach((row, i) => row.forEach((c, j) => c.forEach((r, k) => csv.push([`W${i + 1}G${j + 1}`, WB[i], GC[j], k + 1, r.moose_kmh, esc(r.name), r.wheelbase_mm, r.ground_clearance_mm, esc(r.gc_source), r.km77].join(',')))));
fs.writeFileSync(new URL('data/all_cars.csv', root), '﻿' + csv.join('\n'));

const total = grid.flat(2).length;
const filled = cells.flat().filter((c) => c.n).length;
const rdj = (p, d) => (fs.existsSync(new URL(p, root)) ? JSON.parse(fs.readFileSync(new URL(p, root), 'utf8')) : d);
const updated = process.env.LAST_UPDATED || rdj('data/state.json', {}).lastUpdated || '';
const escH = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const changelog = rdj('data/changelog.json', []).slice(0, 12).map((e) => {
  if (e.initial) return `<li><span class="cl-date">${e.date}</span> 첫 공개 · 78km/h 이상 ${e.added.length}대, Quattroruote 예상 ${e.qrAdded.length}대, 비교 평가 ${e.peersAdded.length}건</li>`;
  const parts = [];
  if (e.added.length) parts.push(`추가 ${e.added.length}대: ${e.added.slice(0, 6).map(escH).join(', ')}${e.added.length > 6 ? ' 외' : ''}`);
  if (e.removed.length) parts.push(`제외 ${e.removed.length}대`);
  if (e.qrAdded.length) parts.push(`Quattroruote 예상 추가: ${e.qrAdded.map(escH).join(', ')}`);
  if (e.peersAdded.length) parts.push(`비교 평가 추가: ${e.peersAdded.map(escH).join(', ')}`);
  if (e.qmAdded?.length) parts.push(`Quattroruote 측정값 추가: ${e.qmAdded.map(escH).join(', ')}`);
  if (e.tmAdded?.length) parts.push(`Teknikens Värld 측정값 추가 ${e.tmAdded.length}대 (칸마다 가장 빠른 차만 표시)`);
  if (e.amAdded?.length) parts.push(`auto motor und sport 측정값 추가 ${e.amAdded.length}대 (칸마다 슬라럼 1위·차선 변경 1위만 표시)`);
  if (e.avAdded?.length) parts.push(`오토뷰 비교 추가: ${e.avAdded.map(escH).join(', ')}`);
  return `<li><span class="cl-date">${e.date}</span> ${parts.join(' · ') || '첫 공개'}</li>`;
}).join('');
const tpl = fs.readFileSync(new URL('report/template.html', root), 'utf8');
const body = tpl
  .replace('/*DATA*/null', JSON.stringify({ WB, GC, cells }))
  .replaceAll('{{TOTAL}}', total)
  .replaceAll('{{FILLED}}', filled)
  .replaceAll('{{CELLS}}', WB.length * GC.length) // number of grades (was a hard-coded 30)
  .replaceAll('{{UPDATED}}', updated)
  .replace('{{CHANGELOG}}', changelog || '<li>기록 없음</li>');
fs.writeFileSync(new URL('report/index.html', root), body);
// standalone page for Vercel (public/): the artifact host adds this skeleton itself
fs.mkdirSync(new URL('public/', root), { recursive: true });
const headTags = (body.match(/^(?:\s*<(?:title>[^<]*<\/title|link [^>]*)>)+/) || [''])[0];
const doc = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="휠베이스 × 지상고 24개 등급별 KM77 무스 테스트 1위 차량 표">
${headTags.trim()}
<style>body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
</head>
<body>
${body.slice(headTags.length).replace(/\s*<!--PRIVATE-->[\s\S]*?<!--\/PRIVATE-->/g, '')}
</body>
</html>
`;
fs.writeFileSync(new URL('public/index.html', root), doc);
fs.copyFileSync(new URL('data/all_cars.csv', root), new URL('public/all_cars.csv', root));

// owner-only Autoview input page: one row per car (titles with "&" give two rows)
const avMap = rdj('data/autoview_cars.json', {});
const entries = expandVideos(rdj('data/autoview_videos.json', [])).map((e) => ({
  ...e,
  split: e.key.includes('.') ? `한 영상 ${e.key.split('.')[1]}번째 차` : '',
  hint: avMap[e.car]?.hint || '',
}));
const avTpl = fs.readFileSync(new URL('report/autoview_template.html', root), 'utf8');
fs.writeFileSync(new URL('public/autoview.html', root), avTpl
  .replace('/*DATA*/[]', () => JSON.stringify(entries).replace(/</g, String.fromCharCode(92) + 'u003c')) // no '</script>' inside the inline JSON
  .replace('/*LEVELS*/[]', () => JSON.stringify(LEVELS)));

// owner-only Quattroruote / Teknikens Värld input pages (site store api/qr.js, api/tv.js; local store via serve.mjs)
const inline = (o) => JSON.stringify(o).replace(/</g, String.fromCharCode(92) + 'u003c'); // no '</script>' inside the inline JSON
for (const [tpl, out, rows] of [['report/qr_input_template.html', 'public/quattroruote.html', qrInputRows()], ['report/tv_input_template.html', 'public/teknikens.html', tvInputRows()], ['report/ams_input_template.html', 'public/ams.html', amsWantedRows()]]) {
  fs.writeFileSync(new URL(out, root), fs.readFileSync(new URL(tpl, root), 'utf8').replace('/*DATA*/[]', () => inline(rows)));
}

const blue = av.cells.flat(2).filter((x) => x.status === 'blue');
console.log('cars', total, 'filled cells', filled, '| autoview rated', av.rated, 'blue', blue.length, blue.length ? '(' + blue.map((x) => x.car).join(', ') + ')' : '');
if (av.unmapped.length) console.log('autoview: no specs in data/autoview_cars.json for', av.unmapped.join(', '));
console.log('quattroruote speeds shown', cells.flat().reduce((n, c) => n + c.qm.length, 0), 'of', qrMeasured.length);
console.log('teknikens speeds shown', cells.flat().reduce((n, c) => n + c.tv.length, 0), 'of', tvData.measured.length);
{ const w = amsWantedRows(); console.log('ams articles to grab', w.filter((r) => r.status === 'todo').length, 'retry', w.filter((r) => r.status === 'retry').length, 'got', w.filter((r) => r.status === 'got').length); }
console.log('ams speeds shown', cells.flat().reduce((n, c) => n + c.am.length, 0), 'of', amsData.length);
if (tvData.unmapped.length) console.log('teknikens: no specs in data/tv_cars.json for', tvData.unmapped.join(', '));
if (qrData.unmapped.length) console.log('quattroruote: no specs in data/qr_cars.json for', qrData.unmapped.join(', '));
